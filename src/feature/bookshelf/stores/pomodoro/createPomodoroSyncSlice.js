import { doc, writeBatch } from "firebase/firestore";
import { db } from "../../../../lib/firebase";

export const createPomodoroSyncSlice = (set, get) => ({
  syncGoalWithSessions: async (goalId, updatedGoal) => {
    if (!goalId) return;
    const { activeGoal, sessions } = get();

    // Update activeGoal in timer widget if it matches
    if (activeGoal && activeGoal.id === goalId) {
      set({
        activeGoal: {
          ...activeGoal,
          ...updatedGoal,
        },
      });
    }

    // Sync goalTitle & goalCategory across existing sessions for this goalId
    const matchingSessions = sessions.filter((s) => s.goalId === goalId);
    if (matchingSessions.length === 0) return;

    const nextTitle = updatedGoal.title;
    const nextCategory = updatedGoal.category;
    const needsSync = matchingSessions.some(
      (s) =>
        (nextTitle && s.goalTitle !== nextTitle) ||
        (nextCategory && s.goalCategory !== nextCategory)
    );
    if (!needsSync) return;

    set((prev) => ({
      sessions: prev.sessions.map((s) =>
        s.goalId === goalId
          ? {
              ...s,
              ...(nextTitle ? { goalTitle: nextTitle } : {}),
              ...(nextCategory ? { goalCategory: nextCategory } : {}),
            }
          : s
      ),
    }));

    try {
      const batch = writeBatch(db);
      matchingSessions.forEach((s) => {
        const updates = {};
        if (nextTitle) updates.goalTitle = nextTitle;
        if (nextCategory) updates.goalCategory = nextCategory;
        if (Object.keys(updates).length > 0) {
          batch.update(doc(db, "pomodoroSessions", s.id), updates);
        }
      });
      await batch.commit();
    } catch (e) {
      console.error("Error syncing goal changes to pomodoro sessions:", e);
    }
  },

  syncCategoryWithSessions: async (oldCategoryName, newCategoryName) => {
    if (!oldCategoryName || !newCategoryName || oldCategoryName === newCategoryName) {
      return;
    }
    const { activeGoal, sessions } = get();

    if (activeGoal && activeGoal.category === oldCategoryName) {
      set({ activeGoal: { ...activeGoal, category: newCategoryName } });
    }

    const matchingSessions = sessions.filter(
      (s) => s.goalCategory === oldCategoryName
    );
    if (matchingSessions.length === 0) return;

    set((prev) => ({
      sessions: prev.sessions.map((s) =>
        s.goalCategory === oldCategoryName
          ? { ...s, goalCategory: newCategoryName }
          : s
      ),
    }));

    try {
      const batch = writeBatch(db);
      matchingSessions.forEach((s) => {
        batch.update(doc(db, "pomodoroSessions", s.id), {
          goalCategory: newCategoryName,
        });
      });
      await batch.commit();
    } catch (e) {
      console.error("Error syncing category changes to pomodoro sessions:", e);
    }
  },
});

