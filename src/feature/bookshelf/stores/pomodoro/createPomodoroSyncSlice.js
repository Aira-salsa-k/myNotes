import { collection, getDocs, query, where } from "firebase/firestore";
import { db, auth } from "../../../../lib/firebase";
import { writeInBatches } from "../../utils/dateHistory";

// Dari server, karena sesi bulan lama mungkin belum dimuat
const findSessions = async (field, value) => {
  const user = auth.currentUser;
  if (!user) return [];
  const snapshot = await getDocs(
    query(
      collection(db, "pomodoroSessions"),
      where("userId", "==", user.uid),
      where(field, "==", value)
    )
  );
  return snapshot.docs;
};

export const createPomodoroSyncSlice = (set, get) => ({
  syncGoalWithSessions: async (goalId, updatedGoal, previousGoal) => {
    if (!goalId) return;
    const { activeGoal } = get();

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
    const nextTitle = updatedGoal.title;
    const nextCategory = updatedGoal.category;
    const isChanged =
      (nextTitle && nextTitle !== previousGoal?.title) ||
      (nextCategory && nextCategory !== previousGoal?.category);
    if (!isChanged) return;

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
      await writeInBatches(await findSessions("goalId", goalId), (batch, docSnap) =>
        batch.update(docSnap.ref, {
          ...(nextTitle ? { goalTitle: nextTitle } : {}),
          ...(nextCategory ? { goalCategory: nextCategory } : {}),
        })
      );
    } catch (e) {
      console.error("Error syncing goal changes to pomodoro sessions:", e);
    }
  },

  syncCategoryWithSessions: async (oldCategoryName, newCategoryName) => {
    if (!oldCategoryName || !newCategoryName || oldCategoryName === newCategoryName) {
      return;
    }
    const { activeGoal } = get();

    if (activeGoal && activeGoal.category === oldCategoryName) {
      set({ activeGoal: { ...activeGoal, category: newCategoryName } });
    }

    set((prev) => ({
      sessions: prev.sessions.map((s) =>
        s.goalCategory === oldCategoryName
          ? { ...s, goalCategory: newCategoryName }
          : s
      ),
    }));

    try {
      await writeInBatches(
        await findSessions("goalCategory", oldCategoryName),
        (batch, docSnap) => batch.update(docSnap.ref, { goalCategory: newCategoryName })
      );
    } catch (e) {
      console.error("Error syncing category changes to pomodoro sessions:", e);
    }
  },
});

