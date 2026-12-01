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
} from "firebase/firestore";
import { db, auth } from "../../../../lib/firebase";
import { usePomodoroStore } from "../usePomodoroStore";
import { useRoutineStore } from "../useRoutineStore";
import { UNASSIGNED_PERIOD, TIMEFRAME_PERIODS } from "./goalConstants";

export const createGoalCrudSlice = (set, get) => ({
  goals: [],
  isGoalsLoading: true,
  unsubscribeGoals: null,

  initializeGoals: () => {
    const user = auth.currentUser;
    if (!user) return;

    const existingUnsub = get().unsubscribeGoals;
    if (existingUnsub) existingUnsub();

    const q = query(collection(db, "goals"), where("userId", "==", user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const goalsData = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      goalsData.sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
      set({ goals: goalsData, isGoalsLoading: false });

      const currentActiveGoal = usePomodoroStore.getState().activeGoal;
      if (
        currentActiveGoal &&
        !goalsData.some((goal) => goal.id === currentActiveGoal.id)
      ) {
        usePomodoroStore.getState().clearActiveGoal();
      }
    });

    set({ unsubscribeGoals: unsubscribe });
  },

  clearGoals: () => {
    const { unsubscribeGoals, unsubscribeCategories } = get();
    if (unsubscribeGoals) unsubscribeGoals();
    if (unsubscribeCategories) unsubscribeCategories();
    set({
      goals: [],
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
    const currentGoal = get().goals.find((g) => g.id === id);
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

    // Optimistic UI
    const isRootYearlyRename =
      currentGoal?.level === "yearly" &&
      currentGoal?.chainId &&
      finalUpdatedGoal.title &&
      finalUpdatedGoal.title !== currentGoal.title;

    set((state) => ({
      goals: state.goals.map((goal) => {
        if (goal.id === id) return { ...goal, ...finalUpdatedGoal };
        if (isRootYearlyRename && goal.chainId === currentGoal.chainId) {
          return { ...goal, rootGoalTitle: finalUpdatedGoal.title };
        }
        return goal;
      }),
    }));

    // Sync with active Pomodoro timer and existing Pomodoro sessions
    usePomodoroStore.getState().syncGoalWithSessions(id, finalUpdatedGoal);

    try {
      const batch = writeBatch(db);
      const goalRef = doc(db, "goals", id);
      batch.update(goalRef, finalUpdatedGoal);

      if (isRootYearlyRename) {
        const siblingGoals = get().goals.filter(
          (g) => g.chainId === currentGoal.chainId && g.id !== id
        );
        siblingGoals.forEach((sibling) => {
          batch.update(doc(db, "goals", sibling.id), {
            rootGoalTitle: finalUpdatedGoal.title,
          });
        });

        const linkedRoutines = (useRoutineStore.getState().routines || []).filter(
          (r) => r.chainId === currentGoal.chainId
        );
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
    set((state) => ({
      goals: state.goals.filter((goal) => goal.id !== id),
    }));

    if (usePomodoroStore.getState().activeGoal?.id === id) {
      usePomodoroStore.getState().clearActiveGoal();
    }

    try {
      const goalRef = doc(db, "goals", id);
      await deleteDoc(goalRef);
    } catch (error) {
      console.error("Error deleting goal:", error);
    }
  },

  toggleGoalStatus: async (id) => {
    const goal = get().goals.find((g) => g.id === id);
    if (!goal) return;

    const newStatus = !goal.isComplete;

    set((state) => ({
      goals: state.goals.map((g) =>
        g.id === id ? { ...g, isComplete: newStatus } : g
      ),
    }));

    try {
      const goalRef = doc(db, "goals", id);
      await updateDoc(goalRef, { isComplete: newStatus });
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

