import {
  collection,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  where,
  writeBatch,
  getDocs,
  getDoc,
  getCountFromServer,
  limit,
  orderBy,
  startAfter,
} from "firebase/firestore";
import { db, auth } from "../../../../lib/firebase";
import { usePomodoroStore } from "../usePomodoroStore";
import { useRoutineStore } from "../useRoutineStore";
import { UNASSIGNED_PERIOD, TIMEFRAME_PERIODS } from "./goalConstants";

export const ARCHIVED_PAGE_SIZE = 10;

/**
 * Merges several goal lists into one, de-duplicated by id
 * (earlier lists win, so pass the freshest source first).
 */
export const mergeGoalLists = (...lists) => {
  const byId = new Map();
  lists.forEach((list) =>
    (list || []).forEach((g) => {
      if (g?.id && !byId.has(g.id)) byId.set(g.id, g);
    })
  );
  return [...byId.values()];
};

const sortNewestFirst = (list) =>
  [...list].sort((a, b) => {
    const aTime = new Date(a.completedAt || a.createdAt || 0).getTime();
    const bTime = new Date(b.completedAt || b.createdAt || 0).getTime();
    return bTime - aTime;
  });

export const createGoalCrudSlice = (set, get) => ({
  goals: [],
  archivedGoals: [],
  archivedTotalCount: 0,
  lastArchivedDoc: null,
  hasMoreArchived: false,
  isArchivedLoading: false,
  isArchivedLoaded: false,
  // Completed goals that belong to a connected chain. Kept in a small
  // dedicated real-time listener so chain logic (progress, edit, delete,
  // rename) always sees every chain member, not just the archive page.
  completedChainGoals: [],
  unsubscribeCompletedChain: null,
  // Server-side counts of completed goals per "timeframe|year" key
  completedCounts: {},
  // Ids of goals known to be deleted this session. Pomodoro only drops its
  // active goal when the goal is deleted — completing a goal keeps it.
  deletedGoalIds: new Set(),
  isGoalsLoading: true,
  unsubscribeGoals: null,

  /** Every known goal (active + completed chain members + loaded archive). */
  getAllKnownGoals: () => {
    const { goals, completedChainGoals, archivedGoals } = get();
    return mergeGoalLists(goals, completedChainGoals, archivedGoals);
  },

  isGoalDeleted: (id) => get().deletedGoalIds.has(id),

  /** Finds a goal locally (any list) or, failing that, reads it from Firestore. */
  findGoalById: async (id) => {
    const local = get()
      .getAllKnownGoals()
      .find((g) => g.id === id);
    if (local) return local;
    try {
      const snap = await getDoc(doc(db, "goals", id));
      return snap.exists() ? { id: snap.id, ...snap.data() } : null;
    } catch (error) {
      console.error("Error loading goal:", error);
      return null;
    }
  },

  markGoalsDeleted: (ids = []) => {
    if (ids.length === 0) return;
    set((state) => {
      const next = new Set(state.deletedGoalIds);
      ids.forEach((id) => next.add(id));
      return { deletedGoalIds: next };
    });
    const activeGoal = usePomodoroStore.getState().activeGoal;
    if (activeGoal && ids.includes(activeGoal.id)) {
      usePomodoroStore.getState().clearActiveGoal();
    }
  },

  /**
   * The Pomodoro goal is no longer in the active list: it may simply have
   * been completed, so only clear it when the document is really gone.
   */
  verifyActiveGoalExists: async () => {
    const activeGoal = usePomodoroStore.getState().activeGoal;
    if (!activeGoal) return;
    if (get().goals.some((g) => g.id === activeGoal.id)) return;
    if (get().isGoalDeleted(activeGoal.id)) {
      usePomodoroStore.getState().clearActiveGoal();
      return;
    }
    try {
      const snap = await getDoc(doc(db, "goals", activeGoal.id));
      if (!snap.exists()) get().markGoalsDeleted([activeGoal.id]);
    } catch (error) {
      console.error("Error verifying pomodoro goal:", error);
    }
  },

  /** All members of a connected chain, including completed ones. */
  getChainGoals: (chainId) => {
    if (!chainId) return [];
    return get()
      .getAllKnownGoals()
      .filter((g) => g.chainId === chainId);
  },

  /** Authoritative chain members straight from Firestore (falls back to local). */
  fetchChainGoalsFromServer: async (chainId) => {
    const user = auth.currentUser;
    if (!user || !chainId) return get().getChainGoals(chainId);
    try {
      const snapshot = await getDocs(
        query(
          collection(db, "goals"),
          where("userId", "==", user.uid),
          where("chainId", "==", chainId)
        )
      );
      return mergeGoalLists(
        snapshot.docs.map((d) => ({ id: d.id, ...d.data() })),
        get().getChainGoals(chainId)
      );
    } catch (error) {
      console.error("Error fetching chain goals:", error);
      return get().getChainGoals(chainId);
    }
  },

  /** Re-count completed goals for the current view (and a goal's own scope). */
  refreshCompletedCounts: (goal) => {
    const { selectedTimeframe, selectedYear } = get();
    get().fetchCompletedCount(selectedTimeframe, selectedYear);
    if (
      goal?.timeframe &&
      (goal.timeframe !== selectedTimeframe || goal.targetYear !== selectedYear)
    ) {
      get().fetchCompletedCount(goal.timeframe, goal.targetYear);
    }
  },

  /**
   * Counts completed (archived) goals on the server for a timeframe/year,
   * so stats are correct even when only one archive page is loaded.
   */
  fetchCompletedCount: async (timeframe, year) => {
    const user = auth.currentUser;
    if (!user || !timeframe) return;
    const scopedByYear = timeframe === "Yearly" || timeframe === "Monthly";
    const key = `${timeframe}|${scopedByYear ? year : "all"}`;
    try {
      const snapshot = await getCountFromServer(
        query(
          collection(db, "goals"),
          where("userId", "==", user.uid),
          where("isComplete", "==", true),
          where("timeframe", "==", timeframe),
          ...(scopedByYear ? [where("targetYear", "==", year)] : [])
        )
      );
      set((state) => ({
        completedCounts: {
          ...state.completedCounts,
          [key]: snapshot.data().count || 0,
        },
      }));
    } catch (error) {
      console.error("Error counting completed goals:", error);
    }
  },

  initializeGoals: () => {
    const user = auth.currentUser;
    if (!user) return;

    const existingUnsub = get().unsubscribeGoals;
    if (existingUnsub) existingUnsub();

    // Real-time listener only for active goals (isComplete == false)
    const activeQuery = query(
      collection(db, "goals"),
      where("userId", "==", user.uid),
      where("isComplete", "==", false)
    );
    const unsubscribe = onSnapshot(activeQuery, (snapshot) => {
      const goalsData = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      goalsData.sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
      set({ goals: goalsData, isGoalsLoading: false });
      get().verifyActiveGoalExists();
    });

    set({ unsubscribeGoals: unsubscribe });

    const existingChainUnsub = get().unsubscribeCompletedChain;
    if (existingChainUnsub) existingChainUnsub();
    const completedChainQuery = query(
      collection(db, "goals"),
      where("userId", "==", user.uid),
      where("mode", "==", "connected"),
      where("isComplete", "==", true)
    );
    const unsubscribeCompletedChain = onSnapshot(
      completedChainQuery,
      (snapshot) => {
        set({
          completedChainGoals: snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
          })),
        });
      },
      (error) => console.error("Error listening completed chain goals:", error)
    );
    set({ unsubscribeCompletedChain });

    // Lightweight server count query + default first 10 newest completed goals.
    // Archive pages are ordered by completedAt, so older completed goals that
    // predate that field get it back-filled first (one time per account).
    get().fetchArchivedCount();
    get()
      .ensureCompletedAtBackfill()
      .finally(() => get().fetchArchivedGoals(true));
  },

  /**
   * Older completed goals have no `completedAt`, and Firestore leaves docs
   * without the ordered field out of an orderBy query. Copy createdAt into
   * completedAt once per account so they stay visible in the archive.
   */
  ensureCompletedAtBackfill: async () => {
    const user = auth.currentUser;
    if (!user) return;
    const flagKey = `completedAtBackfill:${user.uid}`;
    try {
      if (localStorage.getItem(flagKey) === "1") return;
    } catch {
      // no localStorage: just run the (idempotent) backfill
    }
    try {
      const snapshot = await getDocs(
        query(
          collection(db, "goals"),
          where("userId", "==", user.uid),
          where("isComplete", "==", true)
        )
      );
      const missing = snapshot.docs.filter((d) => !d.data().completedAt);
      for (let i = 0; i < missing.length; i += 450) {
        const batch = writeBatch(db);
        missing.slice(i, i + 450).forEach((d) => {
          const { createdAt } = d.data();
          batch.update(d.ref, {
            completedAt:
              typeof createdAt === "string"
                ? createdAt
                : new Date(0).toISOString(),
          });
        });
        await batch.commit();
      }
      try {
        localStorage.setItem(flagKey, "1");
      } catch {
        // ignore
      }
    } catch (error) {
      console.error("Error back-filling completedAt:", error);
    }
  },

  fetchArchivedCount: async () => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      const countQuery = query(
        collection(db, "goals"),
        where("userId", "==", user.uid),
        where("isComplete", "==", true)
      );
      const snapshot = await getCountFromServer(countQuery);
      set({ archivedTotalCount: snapshot.data().count || 0 });
    } catch (error) {
      console.error("Error fetching archived goals count:", error);
    }
  },

  fetchArchivedGoals: async (reset = false) => {
    const user = auth.currentUser;
    if (!user || get().isArchivedLoading) return;

    const cursor = reset ? null : get().lastArchivedDoc;
    if (!reset && get().isArchivedLoaded && !get().hasMoreArchived) return;

    set({ isArchivedLoading: true });
    try {
      let snapshot;
      try {
        const orderedQuery = query(
          collection(db, "goals"),
          where("userId", "==", user.uid),
          where("isComplete", "==", true),
          orderBy("completedAt", "desc"),
          ...(cursor ? [startAfter(cursor)] : []),
          limit(ARCHIVED_PAGE_SIZE)
        );
        snapshot = await getDocs(orderedQuery);
      } catch (indexErr) {
        // Fallback when composite index (userId + isComplete + completedAt)
        // is not deployed yet (see firestore.indexes.json)
        if (indexErr?.code !== "failed-precondition") throw indexErr;
        const fallbackQuery = query(
          collection(db, "goals"),
          where("userId", "==", user.uid),
          where("isComplete", "==", true),
          ...(cursor ? [startAfter(cursor)] : []),
          limit(ARCHIVED_PAGE_SIZE)
        );
        snapshot = await getDocs(fallbackQuery);
      }

      const fetchedDocs = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      const nextCursor =
        snapshot.docs.length > 0
          ? snapshot.docs[snapshot.docs.length - 1]
          : null;
      const hasMore = snapshot.docs.length === ARCHIVED_PAGE_SIZE;

      set((state) => {
        const base = reset ? [] : state.archivedGoals;
        const existingIds = new Set(base.map((g) => g.id));
        const merged = sortNewestFirst([
          ...base,
          ...fetchedDocs.filter((g) => !existingIds.has(g.id)),
        ]);
        return {
          archivedGoals: merged,
          lastArchivedDoc: nextCursor,
          hasMoreArchived: hasMore,
          isArchivedLoaded: true,
          isArchivedLoading: false,
        };
      });
    } catch (error) {
      console.error("Error fetching archived goals:", error);
      set({ isArchivedLoading: false });
    }
  },

  clearGoals: () => {
    const { unsubscribeGoals, unsubscribeCategories, unsubscribeCompletedChain } =
      get();
    if (unsubscribeGoals) unsubscribeGoals();
    if (unsubscribeCategories) unsubscribeCategories();
    if (unsubscribeCompletedChain) unsubscribeCompletedChain();
    set({
      goals: [],
      deletedGoalIds: new Set(),
      lastCompleted: null,
      completedChainGoals: [],
      unsubscribeCompletedChain: null,
      completedCounts: {},
      archivedGoals: [],
      archivedTotalCount: 0,
      lastArchivedDoc: null,
      hasMoreArchived: false,
      isArchivedLoading: false,
      isArchivedLoaded: false,
      categories: [],
      unsubscribeGoals: null,
      unsubscribeCategories: null,
      isGoalsLoading: true,
      isCategoriesLoading: true,
      hasSeededCategories: false,
    });
  },

  addGoal: async (goal) => {
    const user = auth.currentUser;
    if (!user) return;

    const newGoalRef = doc(collection(db, "goals"));
    const newGoal = {
      ...goal,
      isComplete: Boolean(goal.isComplete),
      userId: user.uid,
      period: goal.period || UNASSIGNED_PERIOD,
      targetYear: goal.targetYear || get().selectedYear,
      createdAt: new Date().toISOString(),
      orderIndex: get().goals.length,
    };

    // Optimistic UI using the real Firestore document ID
    set((state) => ({
      goals: state.goals.some((g) => g.id === newGoalRef.id)
        ? state.goals
        : [...state.goals, { id: newGoalRef.id, ...newGoal }],
    }));

    try {
      await setDoc(newGoalRef, newGoal);
    } catch (error) {
      console.error("Error adding goal:", error);
    }
  },

  updateGoal: async (id, updatedGoal) => {
    const currentGoal = get()
      .getAllKnownGoals()
      .find((g) => g.id === id);
    const finalUpdatedGoal = { ...updatedGoal };

    if (
      currentGoal &&
      updatedGoal.timeframe &&
      updatedGoal.timeframe !== currentGoal.timeframe
    ) {
      const allowedPeriods = TIMEFRAME_PERIODS[updatedGoal.timeframe] || [];
      const currentPeriod = updatedGoal.period || currentGoal.period;
      if (
        currentPeriod !== UNASSIGNED_PERIOD &&
        !allowedPeriods.includes(currentPeriod)
      ) {
        finalUpdatedGoal.period = UNASSIGNED_PERIOD;
      }
    }

    const isRootYearlyRename =
      currentGoal?.level === "yearly" &&
      currentGoal?.chainId &&
      finalUpdatedGoal.title &&
      finalUpdatedGoal.title !== currentGoal.title;

    const applyPatch = (goal) => {
      if (goal.id === id) return { ...goal, ...finalUpdatedGoal };
      if (isRootYearlyRename && goal.chainId === currentGoal.chainId) {
        return { ...goal, rootGoalTitle: finalUpdatedGoal.title };
      }
      return goal;
    };

    set((state) => ({
      goals: state.goals.map(applyPatch),
      archivedGoals: state.archivedGoals.map(applyPatch),
      completedChainGoals: state.completedChainGoals.map(applyPatch),
    }));

    usePomodoroStore.getState().syncGoalWithSessions(id, finalUpdatedGoal, currentGoal);

    try {
      const batch = writeBatch(db);
      const goalRef = doc(db, "goals", id);
      batch.update(goalRef, finalUpdatedGoal);

      if (isRootYearlyRename) {
        const siblingGoals = (
          await get().fetchChainGoalsFromServer(currentGoal.chainId)
        ).filter((g) => g.id !== id);
        siblingGoals.forEach((sibling) => {
          batch.update(doc(db, "goals", sibling.id), {
            rootGoalTitle: finalUpdatedGoal.title,
          });
        });

        const linkedRoutines = (
          useRoutineStore.getState().routines || []
        ).filter((r) => r.chainId === currentGoal.chainId);
        linkedRoutines.forEach((r) => {
          batch.update(doc(db, "routines", r.id), {
            linkedGoalTitle: finalUpdatedGoal.title,
          });
        });
      }

      await batch.commit();
    } catch (error) {
      console.error("Error updating goal:", error);
    }
  },

  updateGoalPeriod: async (id, newPeriod) => {
    set((state) => ({
      goals: state.goals.map((goal) =>
        goal.id === id ? { ...goal, period: newPeriod } : goal
      ),
    }));

    try {
      const goalRef = doc(db, "goals", id);
      await updateDoc(goalRef, { period: newPeriod });
    } catch (error) {
      console.error("Error updating goal period:", error);
    }
  },

  deleteGoal: async (id) => {
    const deletedGoal = get()
      .getAllKnownGoals()
      .find((g) => g.id === id);
    // Any completed goal counts toward the archive total, loaded or not
    const wasArchived = Boolean(deletedGoal?.isComplete);

    set((state) => ({
      goals: state.goals.filter((goal) => goal.id !== id),
      archivedGoals: state.archivedGoals.filter((goal) => goal.id !== id),
      completedChainGoals: state.completedChainGoals.filter(
        (goal) => goal.id !== id
      ),
      archivedTotalCount: wasArchived
        ? Math.max(0, state.archivedTotalCount - 1)
        : state.archivedTotalCount,
    }));

    get().markGoalsDeleted([id]);

    try {
      const goalRef = doc(db, "goals", id);
      await deleteDoc(goalRef);
      if (wasArchived) get().refreshCompletedCounts(deletedGoal);
    } catch (error) {
      console.error("Error deleting goal:", error);
    }
  },

  toggleGoalStatus: async (id) => {
    const goal = await get().findGoalById(id);
    if (!goal) return;

    const newStatus = !goal.isComplete;
    const completedAt = newStatus ? new Date().toISOString() : null;
    const updatedGoal = { ...goal, isComplete: newStatus, completedAt };

    const isChainMember = goal.mode === "connected" && Boolean(goal.chainId);

    set((state) => {
      const withoutThis = state.completedChainGoals.filter((g) => g.id !== id);
      const completedChainGoals =
        newStatus && isChainMember ? [...withoutThis, updatedGoal] : withoutThis;

      if (newStatus) {
        return {
          completedChainGoals,
          goals: state.goals.filter((g) => g.id !== id),
          archivedGoals: state.isArchivedLoaded
            ? sortNewestFirst([
                updatedGoal,
                ...state.archivedGoals.filter((g) => g.id !== id),
              ])
            : state.archivedGoals,
          archivedTotalCount: state.archivedTotalCount + 1,
        };
      }

      return {
        completedChainGoals,
        goals: state.goals.some((g) => g.id === id)
          ? state.goals.map((g) => (g.id === id ? updatedGoal : g))
          : [...state.goals, updatedGoal],
        archivedGoals: state.archivedGoals.filter((g) => g.id !== id),
        archivedTotalCount: Math.max(0, state.archivedTotalCount - 1),
      };
    });

    try {
      const goalRef = doc(db, "goals", id);
      await updateDoc(goalRef, { isComplete: newStatus, completedAt });
      get().refreshCompletedCounts(goal);
    } catch (error) {
      console.error("Error toggling goal status:", error);
    }
  },

  setGoals: async (newGoals) => {
    set({ goals: newGoals });

    try {
      const batch = writeBatch(db);
      newGoals.forEach((goal, index) => {
        if (!goal.id.includes(Date.now().toString().slice(0, 5))) {
          const goalRef = doc(db, "goals", goal.id);
          batch.update(goalRef, { orderIndex: index });
        }
      });
      await batch.commit();
    } catch (error) {
      console.error("Error reordering goals:", error);
    }
  },
});
