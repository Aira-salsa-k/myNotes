import {
  collection,
  doc,
  updateDoc,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import { db, auth } from "../../../../lib/firebase";
import { usePomodoroStore } from "../usePomodoroStore";
import { useRoutineStore } from "../useRoutineStore";
import { UNASSIGNED_PERIOD } from "./goalConstants";
import { connectedGoalSchema } from "../../schemas/goalSchema";
import {
  getIsoWeekInfo,
  resolveMonthsByScope,
} from "../../utils/goalPeriodUtils";

export const createConnectedGoalSlice = (set, get) => ({
  addConnectedGoalChain: async (rawPayload, options = {}) => {
    const user = auth.currentUser;
    if (!user) return { success: false, error: "Unauthorized" };

    const parsed = connectedGoalSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data tidak valid",
        issues: parsed.error.issues,
      };
    }

    const data = parsed.data;
    const convertFromGoalId = options.convertFromGoalId || null;
    const existingStandalone = convertFromGoalId
      ? get()
          .getAllKnownGoals()
          .find((g) => g.id === convertFromGoalId)
      : null;

    const nowIso = new Date().toISOString();
    const baseOrder = get().goals.length;
    let orderCursor = baseOrder;

    const batch = writeBatch(db);
    const createdGoals = [];

    // Reuse standalone goal ref as root Yearly ref if converting an existing standalone goal
    const yearlyRef = existingStandalone
      ? doc(db, "goals", existingStandalone.id)
      : doc(collection(db, "goals"));
    const chainId = `chain_${yearlyRef.id}`;
    const routineRef = data.routine.enabled
      ? doc(collection(db, "routines"))
      : null;

    // 1. Root Yearly Goal
    const yearlyGoal = {
      userId: user.uid,
      mode: "connected",
      chainId,
      rootGoalId: yearlyRef.id,
      parentGoalId: null,
      rootGoalTitle: data.yearlyTitle,
      level: "yearly",
      recurrence: "none",
      title: data.yearlyTitle,
      description: data.description || "",
      category: data.category,
      timeframe: "Yearly",
      period: "Assigned",
      targetYear: data.targetYear,
      isComplete: existingStandalone?.timeframe === "Yearly"
        ? Boolean(existingStandalone.isComplete)
        : false,
      completedPeriods: [],
      linkedRoutineId: routineRef ? routineRef.id : null,
      ...(data.reminder ? { reminder: data.reminder } : {}),
      createdAt: existingStandalone?.createdAt || nowIso,
      orderIndex: existingStandalone?.orderIndex ?? orderCursor++,
    };
    batch.set(yearlyRef, yearlyGoal);
    createdGoals.push({ id: yearlyRef.id, ...yearlyGoal });

    // 2. Monthly Goals (1 per selected month in targetYear)
    if (data.monthly.enabled) {
      const targetMonths = resolveMonthsByScope(
        data.monthly.scope,
        data.monthly.months,
        data.targetYear
      );
      targetMonths.forEach((monthKey) => {
        const monthRef = doc(collection(db, "goals"));
        const monthGoal = {
          userId: user.uid,
          mode: "connected",
          chainId,
          rootGoalId: yearlyRef.id,
          parentGoalId: yearlyRef.id,
          rootGoalTitle: data.yearlyTitle,
          level: "monthly",
          recurrence: "none",
          title: data.monthly.title.trim(),
          description: "",
          category: data.category,
          timeframe: "Monthly",
          period: monthKey,
          targetYear: data.targetYear,
          isComplete: false,
          completedPeriods: [],
          linkedRoutineId: routineRef ? routineRef.id : null,
          createdAt: nowIso,
          orderIndex: orderCursor++,
        };
        batch.set(monthRef, monthGoal);
        createdGoals.push({ id: monthRef.id, ...monthGoal });
      });
    }

    // 3. Weekly Goal (recurring across every week of targetYear)
    if (data.weekly.enabled) {
      const weeklyRef = doc(collection(db, "goals"));
      const weeklyGoal = {
        userId: user.uid,
        mode: "connected",
        chainId,
        rootGoalId: yearlyRef.id,
        parentGoalId: yearlyRef.id,
        rootGoalTitle: data.yearlyTitle,
        level: "weekly",
        recurrence: "weekly",
        title: data.weekly.title.trim(),
        description: "",
        category: data.category,
        timeframe: "Weekly",
        period: data.weekly.period || UNASSIGNED_PERIOD,
        targetYear: data.targetYear,
        isComplete: false,
        completedPeriods: [],
        linkedRoutineId: routineRef ? routineRef.id : null,
        createdAt: nowIso,
        orderIndex: orderCursor++,
      };
      batch.set(weeklyRef, weeklyGoal);
      createdGoals.push({ id: weeklyRef.id, ...weeklyGoal });
    }

    // 4. Optional Daily Planner Goal (recurring across every day of targetYear)
    if (data.daily.enabled) {
      const dailyRef = doc(collection(db, "goals"));
      const dailyGoal = {
        userId: user.uid,
        mode: "connected",
        chainId,
        rootGoalId: yearlyRef.id,
        parentGoalId: yearlyRef.id,
        rootGoalTitle: data.yearlyTitle,
        level: "daily",
        recurrence: "daily",
        title: data.daily.title.trim(),
        description: "",
        category: data.category,
        timeframe: "Daily",
        period: data.daily.period || "Malam",
        targetYear: data.targetYear,
        isComplete: false,
        completedPeriods: [],
        linkedRoutineId: routineRef ? routineRef.id : null,
        createdAt: nowIso,
        orderIndex: orderCursor++,
      };
      batch.set(dailyRef, dailyGoal);
      createdGoals.push({ id: dailyRef.id, ...dailyGoal });
    }

    // 5. Optional Linked Daily Routine in `routines` collection
    if (routineRef && data.routine.enabled) {
      const currentRoutines = useRoutineStore.getState().routines || [];
      const routineData = {
        userId: user.uid,
        title: data.routine.title.trim(),
        createdAt: serverTimestamp(),
        orderIndex: currentRoutines.length,
        chainId,
        linkedGoalId: yearlyRef.id,
        linkedGoalTitle: data.yearlyTitle,
        category: data.category,
      };
      batch.set(routineRef, routineData);
    }

    // Optimistic UI update for goals
    set((state) => {
      const filteredBase = convertFromGoalId
        ? state.goals.filter((g) => g.id !== convertFromGoalId)
        : state.goals;
      const existingIds = new Set(filteredBase.map((g) => g.id));
      const uniqueNew = createdGoals.filter((g) => !existingIds.has(g.id));
      const wasArchived =
        convertFromGoalId &&
        state.archivedGoals.some((g) => g.id === convertFromGoalId);
      return {
        goals: [...filteredBase, ...uniqueNew],
        // A converted (possibly completed) standalone goal becomes the new
        // root, so drop its stale copy from the archive lists.
        archivedGoals: convertFromGoalId
          ? state.archivedGoals.filter((g) => g.id !== convertFromGoalId)
          : state.archivedGoals,
        archivedTotalCount: wasArchived
          ? Math.max(0, state.archivedTotalCount - 1)
          : state.archivedTotalCount,
        selectedYear: data.targetYear,
      };
    });

    try {
      await batch.commit();
      return { success: true, chainId, rootGoalId: yearlyRef.id };
    } catch (error) {
      console.error("Error creating connected goal chain:", error);
      return { success: false, error: error.message };
    }
  },

  updateConnectedGoalChain: async (chainId, rawPayload, meta = {}) => {
    const user = auth.currentUser;
    if (!user || !chainId) return { success: false, error: "Unauthorized" };

    const parsed = connectedGoalSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data tidak valid",
        issues: parsed.error.issues,
      };
    }

    const data = parsed.data;
    const initialMonthlyTemplate = (meta.initialMonthlyTemplateTitle || "").trim();
    const nowIso = new Date().toISOString();

    const allGoals = get().goals;
    // Read every chain member from the server (incl. completed ones that are
    // not in the active list) so completed goals are updated in place instead
    // of being overwritten or duplicated.
    const chainGoals = await get().fetchChainGoalsFromServer(chainId);
    const existingYearly = chainGoals.find((g) => g.level === "yearly") || null;
    const existingMonthly = chainGoals.filter((g) => g.level === "monthly");
    const existingWeekly = chainGoals.find((g) => g.level === "weekly") || null;
    const existingDaily = chainGoals.find((g) => g.level === "daily") || null;

    const allRoutines = useRoutineStore.getState().routines || [];
    const existingRoutine =
      allRoutines.find((r) => r.chainId === chainId) ||
      (existingYearly?.linkedRoutineId
        ? allRoutines.find((r) => r.id === existingYearly.linkedRoutineId)
        : null) ||
      null;

    const batch = writeBatch(db);
    let orderCursor = allGoals.length;

    // Changing the target year starts the chain fresh: completion from the
    // previous year must not carry over into the new one.
    const previousYear =
      existingYearly?.targetYear ?? chainGoals[0]?.targetYear ?? null;
    const didYearChange =
      previousYear !== null && Number(previousYear) !== Number(data.targetYear);
    const progressReset = didYearChange
      ? { isComplete: false, completedPeriods: [] }
      : {};
    let removedRoutineId = null;

    const updatedById = new Map();
    const createdGoals = [];
    const deletedGoalIds = new Set();

    // Determine Routine ID upfront so all goals in chain reference it accurately
    let resolvedRoutineId = null;
    let newRoutineRef = null;
    if (data.routine.enabled) {
      if (existingRoutine) {
        resolvedRoutineId = existingRoutine.id;
      } else {
        newRoutineRef = doc(collection(db, "routines"));
        resolvedRoutineId = newRoutineRef.id;
      }
    }

    // 1. Yearly Goal (update existing or recreate if missing)
    const rootGoalId =
      existingYearly?.id ||
      chainGoals[0]?.rootGoalId ||
      doc(collection(db, "goals")).id;
    const yearlyRef = doc(db, "goals", rootGoalId);

    if (existingYearly) {
      const yearlyPatch = {
        title: data.yearlyTitle,
        rootGoalTitle: data.yearlyTitle,
        description: data.description || "",
        category: data.category,
        targetYear: data.targetYear,
        linkedRoutineId: resolvedRoutineId,
        ...(data.reminder !== undefined ? { reminder: data.reminder } : {}),
        ...progressReset,
      };
      batch.update(yearlyRef, yearlyPatch);
      updatedById.set(existingYearly.id, yearlyPatch);
      usePomodoroStore.getState().syncGoalWithSessions(
        existingYearly.id,
        { title: data.yearlyTitle, category: data.category },
        existingYearly
      );
    } else {
      const freshYearly = {
        userId: user.uid,
        mode: "connected",
        chainId,
        rootGoalId,
        parentGoalId: null,
        rootGoalTitle: data.yearlyTitle,
        level: "yearly",
        recurrence: "none",
        title: data.yearlyTitle,
        description: data.description || "",
        category: data.category,
        timeframe: "Yearly",
        period: "Assigned",
        targetYear: data.targetYear,
        isComplete: false,
        completedPeriods: [],
        linkedRoutineId: resolvedRoutineId,
        ...(data.reminder ? { reminder: data.reminder } : {}),
        createdAt: nowIso,
        orderIndex: orderCursor++,
      };
      batch.set(yearlyRef, freshYearly);
      createdGoals.push({ id: rootGoalId, ...freshYearly });
    }

    // 2. Monthly Goals diff (preserve isComplete & custom titles when template unchanged)
    const nextMonthlyTitle = data.monthly.title.trim();
    const didTemplateTitleChange =
      Boolean(nextMonthlyTitle) && nextMonthlyTitle !== initialMonthlyTemplate;

    if (data.monthly.enabled) {
      const targetMonths = resolveMonthsByScope(
        data.monthly.scope,
        data.monthly.months,
        data.targetYear
      );
      const targetMonthSet = new Set(targetMonths);
      const existingByMonth = new Map();
      existingMonthly.forEach((g) => {
        if (!existingByMonth.has(g.period)) {
          existingByMonth.set(g.period, g);
        } else {
          // Clean up accidental duplicate month in same chain if any
          deletedGoalIds.add(g.id);
          batch.delete(doc(db, "goals", g.id));
        }
      });

      // Remove deselected months
      existingMonthly.forEach((g) => {
        if (!targetMonthSet.has(g.period) && !deletedGoalIds.has(g.id)) {
          deletedGoalIds.add(g.id);
          batch.delete(doc(db, "goals", g.id));
        }
      });

      // Update kept months or create newly selected months
      targetMonths.forEach((monthKey) => {
        const existingMonthGoal = existingByMonth.get(monthKey);
        if (existingMonthGoal) {
          const shouldUpdateMonthTitle =
            didTemplateTitleChange ||
            !existingMonthGoal.title ||
            existingMonthGoal.title.trim() === initialMonthlyTemplate;

          const monthPatch = {
            ...(shouldUpdateMonthTitle ? { title: nextMonthlyTitle } : {}),
            category: data.category,
            targetYear: data.targetYear,
            rootGoalTitle: data.yearlyTitle,
            linkedRoutineId: resolvedRoutineId,
            ...progressReset,
          };
          batch.update(doc(db, "goals", existingMonthGoal.id), monthPatch);
          updatedById.set(existingMonthGoal.id, monthPatch);
        } else {
          const monthRef = doc(collection(db, "goals"));
          const newMonthGoal = {
            userId: user.uid,
            mode: "connected",
            chainId,
            rootGoalId,
            parentGoalId: rootGoalId,
            rootGoalTitle: data.yearlyTitle,
            level: "monthly",
            recurrence: "none",
            title: nextMonthlyTitle,
            description: "",
            category: data.category,
            timeframe: "Monthly",
            period: monthKey,
            targetYear: data.targetYear,
            isComplete: false,
            completedPeriods: [],
            linkedRoutineId: resolvedRoutineId,
            createdAt: nowIso,
            orderIndex: orderCursor++,
          };
          batch.set(monthRef, newMonthGoal);
          createdGoals.push({ id: monthRef.id, ...newMonthGoal });
        }
      });
    } else {
      existingMonthly.forEach((g) => {
        deletedGoalIds.add(g.id);
        batch.delete(doc(db, "goals", g.id));
      });
    }

    // 3. Weekly Goal diff (preserve completedPeriods)
    if (data.weekly.enabled) {
      const nextWeeklyTitle = data.weekly.title.trim();
      const nextWeeklyPeriod = data.weekly.period || UNASSIGNED_PERIOD;
      if (existingWeekly) {
        const weeklyPatch = {
          title: nextWeeklyTitle,
          period: nextWeeklyPeriod,
          category: data.category,
          targetYear: data.targetYear,
          rootGoalTitle: data.yearlyTitle,
          linkedRoutineId: resolvedRoutineId,
          ...progressReset,
        };
        batch.update(doc(db, "goals", existingWeekly.id), weeklyPatch);
        updatedById.set(existingWeekly.id, weeklyPatch);
      } else {
        const weeklyRef = doc(collection(db, "goals"));
        const newWeeklyGoal = {
          userId: user.uid,
          mode: "connected",
          chainId,
          rootGoalId,
          parentGoalId: rootGoalId,
          rootGoalTitle: data.yearlyTitle,
          level: "weekly",
          recurrence: "weekly",
          title: nextWeeklyTitle,
          description: "",
          category: data.category,
          timeframe: "Weekly",
          period: nextWeeklyPeriod,
          targetYear: data.targetYear,
          isComplete: false,
          completedPeriods: [],
          linkedRoutineId: resolvedRoutineId,
          createdAt: nowIso,
          orderIndex: orderCursor++,
        };
        batch.set(weeklyRef, newWeeklyGoal);
        createdGoals.push({ id: weeklyRef.id, ...newWeeklyGoal });
      }
    } else if (existingWeekly) {
      deletedGoalIds.add(existingWeekly.id);
      batch.delete(doc(db, "goals", existingWeekly.id));
    }

    // 4. Daily Goal diff (preserve completedPeriods)
    if (data.daily.enabled) {
      const nextDailyTitle = data.daily.title.trim();
      const nextDailyPeriod = data.daily.period || "Malam";
      if (existingDaily) {
        const dailyPatch = {
          title: nextDailyTitle,
          period: nextDailyPeriod,
          category: data.category,
          targetYear: data.targetYear,
          rootGoalTitle: data.yearlyTitle,
          linkedRoutineId: resolvedRoutineId,
          ...progressReset,
        };
        batch.update(doc(db, "goals", existingDaily.id), dailyPatch);
        updatedById.set(existingDaily.id, dailyPatch);
      } else {
        const dailyRef = doc(collection(db, "goals"));
        const newDailyGoal = {
          userId: user.uid,
          mode: "connected",
          chainId,
          rootGoalId,
          parentGoalId: rootGoalId,
          rootGoalTitle: data.yearlyTitle,
          level: "daily",
          recurrence: "daily",
          title: nextDailyTitle,
          description: "",
          category: data.category,
          timeframe: "Daily",
          period: nextDailyPeriod,
          targetYear: data.targetYear,
          isComplete: false,
          completedPeriods: [],
          linkedRoutineId: resolvedRoutineId,
          createdAt: nowIso,
          orderIndex: orderCursor++,
        };
        batch.set(dailyRef, newDailyGoal);
        createdGoals.push({ id: dailyRef.id, ...newDailyGoal });
      }
    } else if (existingDaily) {
      deletedGoalIds.add(existingDaily.id);
      batch.delete(doc(db, "goals", existingDaily.id));
    }

    // 5. Daily Routine diff (preserve existingRoutine.id so routineLogs stay linked!)
    if (data.routine.enabled) {
      const nextRoutineTitle = data.routine.title.trim();
      if (existingRoutine) {
        batch.update(doc(db, "routines", existingRoutine.id), {
          title: nextRoutineTitle,
          chainId,
          linkedGoalId: rootGoalId,
          linkedGoalTitle: data.yearlyTitle,
          category: data.category,
        });
      } else if (newRoutineRef) {
        batch.set(newRoutineRef, {
          userId: user.uid,
          title: nextRoutineTitle,
          createdAt: serverTimestamp(),
          orderIndex: allRoutines.length,
          chainId,
          linkedGoalId: rootGoalId,
          linkedGoalTitle: data.yearlyTitle,
          category: data.category,
        });
      }
    } else if (existingRoutine) {
      batch.delete(doc(db, "routines", existingRoutine.id));
      removedRoutineId = existingRoutine.id;
    }

    // Remember removed goals (also clears the Pomodoro if it pointed at one)
    get().markGoalsDeleted([...deletedGoalIds]);

    // Optimistic state update
    const patchList = (list) =>
      list
        .filter((g) => !deletedGoalIds.has(g.id))
        .map((g) =>
          updatedById.has(g.id) ? { ...g, ...updatedById.get(g.id) } : g
        );

    set((state) => {
      const keptAndUpdated = patchList(state.goals);
      const existingIds = new Set(keptAndUpdated.map((g) => g.id));
      const uniqueCreated = createdGoals.filter((g) => !existingIds.has(g.id));
      return {
        goals: [...keptAndUpdated, ...uniqueCreated],
        completedChainGoals: patchList(state.completedChainGoals),
        archivedGoals: patchList(state.archivedGoals),
        selectedYear: data.targetYear,
      };
    });

    try {
      await batch.commit();
      if (removedRoutineId) {
        await useRoutineStore.getState().deleteLogsForRoutines([removedRoutineId]);
      }
      // Completed members may have been removed or reset: resync the count
      get().fetchArchivedCount();
      get().refreshCompletedCounts();
      return { success: true, chainId, rootGoalId };
    } catch (error) {
      console.error("Error updating connected goal chain:", error);
      return { success: false, error: error.message };
    }
  },

  // Goal yang baru saja dicentang, untuk tombol "Urungkan": { id, title, periodKey }
  lastCompleted: null,
  dismissLastCompleted: () => set({ lastCompleted: null }),

  undoLastCompleted: async () => {
    const last = get().lastCompleted;
    if (!last) return;
    set({ lastCompleted: null });
    const goal = await get().findGoalById(last.id);
    // Mungkin sudah dibatalkan dari perangkat lain; jangan sampai tercentang lagi
    const isStillDone = last.periodKey
      ? goal?.completedPeriods?.includes(last.periodKey)
      : goal?.isComplete;
    if (isStillDone) await get().toggleGoalCompletionForContext(last.id, last.periodKey);
  },

  toggleGoalCompletionForContext: async (id, explicitPeriodKey) => {
    // Completed goals are no longer in the active `goals` list (they live in
    // the archive / completed-chain lists), so look in every known list —
    // otherwise un-checking a completed goal silently does nothing.
    const goal = await get().findGoalById(id);
    if (!goal) return;

    if (goal.recurrence === "weekly" || goal.recurrence === "daily") {
      const activeKey =
        explicitPeriodKey ||
        (goal.recurrence === "weekly"
          ? getIsoWeekInfo(get().selectedWeekStart).key
          : get().selectedDailyDate);

      const currentPeriods = Array.isArray(goal.completedPeriods)
        ? goal.completedPeriods
        : [];
      const isAlreadyDone = currentPeriods.includes(activeKey);
      const nextPeriods = isAlreadyDone
        ? currentPeriods.filter((k) => k !== activeKey)
        : [...currentPeriods, activeKey];

      set((state) => ({
        goals: state.goals.map((g) =>
          g.id === id ? { ...g, completedPeriods: nextPeriods } : g
        ),
        lastCompleted: isAlreadyDone
          ? null
          : { id, title: goal.title, periodKey: activeKey },
      }));

      try {
        await updateDoc(doc(db, "goals", id), {
          completedPeriods: nextPeriods,
        });
      } catch (error) {
        console.error("Error toggling recurring goal period:", error);
      }
      return;
    }

    set({
      lastCompleted: goal.isComplete ? null : { id, title: goal.title, periodKey: null },
    });
    await get().toggleGoalStatus(id);
  },

  deleteGoalChain: async (chainId) => {
    if (!chainId) return;

    // Server read so completed members outside the loaded archive page are
    // deleted too (no orphaned chain goals left behind).
    const chainGoals = await get().fetchChainGoalsFromServer(chainId);
    const completedCount = chainGoals.filter((g) => g.isComplete).length;
    const chainGoalIds = new Set(chainGoals.map((g) => g.id));
    const linkedRoutines = (useRoutineStore.getState().routines || []).filter(
      (r) => r.chainId === chainId
    );

    get().markGoalsDeleted([...chainGoalIds]);

    set((state) => ({
      goals: state.goals.filter((g) => g.chainId !== chainId),
      archivedGoals: state.archivedGoals.filter((g) => g.chainId !== chainId),
      completedChainGoals: state.completedChainGoals.filter(
        (g) => g.chainId !== chainId
      ),
      archivedTotalCount: Math.max(0, state.archivedTotalCount - completedCount),
    }));

    try {
      const batch = writeBatch(db);
      chainGoals.forEach((g) => {
        batch.delete(doc(db, "goals", g.id));
      });
      linkedRoutines.forEach((r) => {
        batch.delete(doc(db, "routines", r.id));
      });
      await batch.commit();
      await useRoutineStore
        .getState()
        .deleteLogsForRoutines(linkedRoutines.map((r) => r.id));
      get().fetchArchivedCount();
      get().refreshCompletedCounts();
    } catch (error) {
      console.error("Error deleting connected goal chain:", error);
    }
  },
});
