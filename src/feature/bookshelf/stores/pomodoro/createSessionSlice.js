import {
  collection,
  doc,
  setDoc,
  updateDoc,
  getDocs,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import { db, auth } from "../../../../lib/firebase";
import { useGoalStore } from "../useGoalStore";
import { createDateHistory } from "../../utils/dateHistory";
import { buildIsoDateForTarget, buildSessionPayload } from "./pomodoroUtils";

const mapSession = (docSnap) => {
  const data = docSnap.data();
  const duration = Number(data.duration);
  return {
    id: docSnap.id,
    ...data,
    duration: Number.isFinite(duration) ? duration : 0,
  };
};

export const createSessionSlice = (set, get) => {
  const sessionHistory = createDateHistory({
    name: "pomodoroSessions",
    // Tanggal sesi disimpan sebagai waktu ISO (UTC), jadi batasnya tengah malam lokal
    toBound: (dateKey) => {
      const [y, m, d] = dateKey.split("-").map(Number);
      return new Date(y, m - 1, d).toISOString();
    },
    mapDoc: mapSession,
    update: (updater) =>
      set((state) => ({ sessions: updater(state.sessions) })),
    onLoading: (isSessionsLoading) => set({ isSessionsLoading }),
  });
  const goalLoads = new Map();

  return {
  sessions: [],
  isSessionsLoading: true,

  initializeSessions: () => {
    const user = auth.currentUser;
    if (!user) return;

    goalLoads.clear();
    sessionHistory.start(user.uid);
  },

  // Memuat sesi sejak bulan dari tanggal ini
  ensureSessions: (dateKey) => sessionHistory.ensure(dateKey),

  // Total waktu sebuah tugas butuh semua sesinya, termasuk dari bulan lama
  loadGoalSessions: (goalId) => {
    const user = auth.currentUser;
    if (!user || !goalId) return Promise.resolve();
    if (!goalLoads.has(goalId)) {
      const load = getDocs(
        query(
          collection(db, "pomodoroSessions"),
          where("userId", "==", user.uid),
          where("goalId", "==", goalId)
        )
      ).then((snapshot) => {
        // Sesi di rentang yang sudah punya listener tidak perlu ditambahkan
        const older = snapshot.docs
          .map(mapSession)
          .filter((s) => !sessionHistory.isCovered(s.date));
        const olderIds = new Set(older.map((s) => s.id));
        set((state) => ({
          sessions: [...state.sessions.filter((s) => !olderIds.has(s.id)), ...older],
        }));
      });
      goalLoads.set(goalId, load);
      load.catch(() => goalLoads.delete(goalId));
    }
    return goalLoads.get(goalId);
  },

  clearSessions: () => {
    const { timerInterval, workDuration } = get();
    sessionHistory.stop();
    goalLoads.clear();
    if (timerInterval) clearInterval(timerInterval);
    set({
      sessions: [],
      isSessionsLoading: true,
      timerInterval: null,
      isRunning: false,
      activeGoal: null,
      timeLeft: workDuration,
      currentSessionDuration: workDuration,
      isBreakTime: false,
    });
  },

  addManualSession: async ({
    goalId,
    goalTitle,
    goalCategory,
    durationSeconds,
    date,
  }) => {
    const user = auth.currentUser;
    if (!user) return;

    const validDuration = Math.max(0, Math.round(Number(durationSeconds) || 0));
    if (validDuration <= 0) return;

    const allGoals = useGoalStore.getState().goals;
    const matchedGoal = goalId ? allGoals.find((g) => g.id === goalId) : null;

    const resolvedTitle = (
      matchedGoal?.title ||
      goalTitle ||
      "Tugas Pomodoro"
    ).trim();
    const resolvedCategory =
      matchedGoal?.category || goalCategory || "Uncategorized";
    const resolvedGoalId = matchedGoal?.id || goalId || `manual_${resolvedTitle}`;
    const resolvedDate = buildIsoDateForTarget(date);

    const { ref: newSessionRef, data: sessionData } = buildSessionPayload({
      userId: user.uid,
      goalId: resolvedGoalId,
      goalTitle: resolvedTitle,
      goalCategory: resolvedCategory,
      duration: validDuration,
      date: resolvedDate,
      type: "manual",
    });

    set((state) => ({
      sessions: state.sessions.some((s) => s.id === newSessionRef.id)
        ? state.sessions
        : [...state.sessions, { id: newSessionRef.id, ...sessionData }],
    }));

    try {
      await setDoc(newSessionRef, sessionData);
    } catch (e) {
      console.error("Error adding manual pomodoro session:", e);
    }
  },

  adjustTotalTime: async (paramsOrGoalId, newTotalSecondsArg, targetDateArg) => {
    const user = auth.currentUser;
    if (!user) return;

    // Support both object parameter and legacy positional parameters
    const isObjectParam =
      typeof paramsOrGoalId === "object" && paramsOrGoalId !== null;
    const goalId = isObjectParam ? paramsOrGoalId.goalId : paramsOrGoalId;
    const goalTitle = isObjectParam ? paramsOrGoalId.goalTitle : undefined;
    const goalCategory = isObjectParam ? paramsOrGoalId.goalCategory : undefined;
    const rawNewTotal = isObjectParam
      ? paramsOrGoalId.newTotalSeconds
      : newTotalSecondsArg;
    const targetDate = isObjectParam ? paramsOrGoalId.targetDate : targetDateArg;
    const sessionIds = isObjectParam ? paramsOrGoalId.sessionIds : undefined;

    const newTotalSeconds = Math.max(0, Math.round(Number(rawNewTotal) || 0));

    // Tanpa daftar sesi, totalnya dihitung dari seluruh riwayat tugas ini
    if (goalId && !sessionIds?.length) {
      try {
        await get().loadGoalSessions(goalId);
      } catch (e) {
        console.error("Error loading sessions before adjusting:", e);
        return;
      }
    }
    const state = get();

    // Resolve target sessions to adjust
    let targetSessions = [];
    if (Array.isArray(sessionIds) && sessionIds.length > 0) {
      const idSet = new Set(sessionIds);
      targetSessions = state.sessions.filter((s) => idSet.has(s.id));
    } else if (goalId) {
      targetSessions = state.sessions.filter((s) => s.goalId === goalId);
    } else if (goalTitle) {
      targetSessions = state.sessions.filter(
        (s) =>
          s.goalTitle === goalTitle &&
          (s.goalCategory || "Uncategorized") ===
            (goalCategory || "Uncategorized")
      );
    }

    const allGoals = useGoalStore.getState().goals;
    const goalFromStore =
      (goalId && allGoals.find((g) => g.id === goalId)) ||
      (goalTitle && allGoals.find((g) => g.title === goalTitle)) ||
      (state.activeGoal?.id === goalId ? state.activeGoal : null);

    const referenceSession = targetSessions[0];
    const resolvedTitle =
      goalTitle ||
      goalFromStore?.title ||
      referenceSession?.goalTitle ||
      state.activeGoal?.title ||
      "Tugas Pomodoro";
    const resolvedCategory =
      goalCategory ||
      goalFromStore?.category ||
      referenceSession?.goalCategory ||
      state.activeGoal?.category ||
      "Uncategorized";
    const resolvedGoalId =
      goalId ||
      goalFromStore?.id ||
      referenceSession?.goalId ||
      state.activeGoal?.id ||
      `manual_${resolvedTitle}`;
    const resolvedDate = buildIsoDateForTarget(
      targetDate || referenceSession?.date
    );

    // If user sets total time to 0, delete the target sessions cleanly
    if (newTotalSeconds === 0) {
      if (targetSessions.length === 0) return;
      const targetIdSet = new Set(targetSessions.map((s) => s.id));
      set((prev) => ({
        sessions: prev.sessions.filter((s) => !targetIdSet.has(s.id)),
      }));
      try {
        const batch = writeBatch(db);
        targetSessions.forEach((s) => {
          batch.delete(doc(db, "pomodoroSessions", s.id));
        });
        await batch.commit();
      } catch (e) {
        console.error("Error clearing pomodoro sessions:", e);
      }
      return;
    }

    // If no existing sessions in target scope, create a new session
    if (targetSessions.length === 0) {
      const { ref: newSessionRef, data: sessionData } = buildSessionPayload({
        userId: user.uid,
        goalId: resolvedGoalId,
        goalTitle: resolvedTitle,
        goalCategory: resolvedCategory,
        duration: newTotalSeconds,
        date: resolvedDate,
        type: "manual",
      });
      set((prev) => ({
        sessions: [...prev.sessions, { id: newSessionRef.id, ...sessionData }],
      }));
      try {
        await setDoc(newSessionRef, sessionData);
      } catch (e) {
        console.error("Error creating adjusted pomodoro session:", e);
      }
      return;
    }

    // If there is exactly 1 session in target scope, update its duration directly
    if (targetSessions.length === 1) {
      const singleSession = targetSessions[0];
      const updatedFields = {
        duration: newTotalSeconds,
        goalId: resolvedGoalId,
        goalTitle: resolvedTitle,
        goalCategory: resolvedCategory,
      };
      set((prev) => ({
        sessions: prev.sessions.map((s) =>
          s.id === singleSession.id ? { ...s, ...updatedFields } : s
        ),
      }));
      try {
        await updateDoc(
          doc(db, "pomodoroSessions", singleSession.id),
          updatedFields
        );
      } catch (e) {
        console.error("Error updating single pomodoro session:", e);
      }
      return;
    }

    // Multiple sessions exist in target scope:
    // Separate regular sessions from adjustment/corrupted sessions
    const regularSessions = targetSessions.filter(
      (s) =>
        s.type !== "adjustment" &&
        Number.isFinite(Number(s.duration)) &&
        Number(s.duration) > 0
    );
    const adjustmentSessions = targetSessions.filter(
      (s) => !regularSessions.includes(s)
    );

    // If all sessions were adjustments, collapse into a single clean session
    if (regularSessions.length === 0) {
      const primary = targetSessions[0];
      const rest = targetSessions.slice(1);
      const restIds = new Set(rest.map((s) => s.id));
      const updatedPrimary = {
        duration: newTotalSeconds,
        goalId: resolvedGoalId,
        goalTitle: resolvedTitle,
        goalCategory: resolvedCategory,
        type: "manual",
      };

      set((prev) => ({
        sessions: prev.sessions
          .filter((s) => !restIds.has(s.id))
          .map((s) => (s.id === primary.id ? { ...s, ...updatedPrimary } : s)),
      }));

      try {
        const batch = writeBatch(db);
        batch.update(doc(db, "pomodoroSessions", primary.id), updatedPrimary);
        rest.forEach((s) => batch.delete(doc(db, "pomodoroSessions", s.id)));
        await batch.commit();
      } catch (e) {
        console.error("Error consolidating adjustment sessions:", e);
      }
      return;
    }

    const regularTotal = regularSessions.reduce(
      (sum, s) => sum + (Number(s.duration) || 0),
      0
    );
    const difference = newTotalSeconds - regularTotal;

    try {
      const batch = writeBatch(db);

      if (difference === 0) {
        // No adjustment needed; remove any existing adjustment sessions
        const adjIds = new Set(adjustmentSessions.map((s) => s.id));
        set((prev) => ({
          sessions: prev.sessions.filter((s) => !adjIds.has(s.id)),
        }));
        adjustmentSessions.forEach((s) => {
          batch.delete(doc(db, "pomodoroSessions", s.id));
        });
        await batch.commit();
      } else if (adjustmentSessions.length > 0) {
        // Reuse the first adjustment session and remove any redundant ones
        const primaryAdj = adjustmentSessions[0];
        const extraAdjs = adjustmentSessions.slice(1);
        const extraIds = new Set(extraAdjs.map((s) => s.id));
        const updatedAdj = {
          duration: difference,
          goalId: resolvedGoalId,
          goalTitle: resolvedTitle,
          goalCategory: resolvedCategory,
          type: "adjustment",
        };

        set((prev) => ({
          sessions: prev.sessions
            .filter((s) => !extraIds.has(s.id))
            .map((s) =>
              s.id === primaryAdj.id ? { ...s, ...updatedAdj } : s
            ),
        }));

        batch.update(doc(db, "pomodoroSessions", primaryAdj.id), updatedAdj);
        extraAdjs.forEach((s) =>
          batch.delete(doc(db, "pomodoroSessions", s.id))
        );
        await batch.commit();
      } else {
        // Create a single adjustment session with exact task metadata
        const { ref: newAdjRef, data: adjData } = buildSessionPayload({
          userId: user.uid,
          goalId: resolvedGoalId,
          goalTitle: resolvedTitle,
          goalCategory: resolvedCategory,
          duration: difference,
          date: resolvedDate,
          type: "adjustment",
        });

        set((prev) => ({
          sessions: [...prev.sessions, { id: newAdjRef.id, ...adjData }],
        }));

        await setDoc(newAdjRef, adjData);
      }
    } catch (e) {
      console.error("Error adjusting pomodoro time:", e);
    }
  },

  deleteTaskSessions: async (sessionIds) => {
    if (!Array.isArray(sessionIds) || sessionIds.length === 0) return;
    const idSet = new Set(sessionIds);
    set((prev) => ({
      sessions: prev.sessions.filter((s) => !idSet.has(s.id)),
    }));

    try {
      const batch = writeBatch(db);
      sessionIds.forEach((id) => {
        batch.delete(doc(db, "pomodoroSessions", id));
      });
      await batch.commit();
    } catch (e) {
      console.error("Error deleting task sessions:", e);
    }
  },
};
};
