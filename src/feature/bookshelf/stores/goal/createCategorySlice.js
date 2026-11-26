import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { db, auth } from "../../../../lib/firebase";
import { usePomodoroStore } from "../usePomodoroStore";
import { DEFAULT_CATEGORIES } from "./goalConstants";

export const createCategorySlice = (set, get) => ({
  categories: [],
  isCategoriesLoading: true,
  unsubscribeCategories: null,
  hasSeededCategories: false,

  initializeCategories: () => {
    const user = auth.currentUser;
    if (!user) return;

    const existingUnsub = get().unsubscribeCategories;
    if (existingUnsub) existingUnsub();

    const q = query(
      collection(db, "goalCategories"),
      where("userId", "==", user.uid)
    );
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const catData = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));

      // Seed defaults if empty and haven't seeded yet
      if (snapshot.empty && !get().hasSeededCategories) {
        set({ hasSeededCategories: true });
        try {
          const batch = writeBatch(db);
          DEFAULT_CATEGORIES.forEach((cat) => {
            const catRef = doc(db, "goalCategories", `${user.uid}_${cat.key}`);
            batch.set(catRef, {
              name: cat.name,
              color: cat.color,
              userId: user.uid,
              createdAt: serverTimestamp(),
            });
          });
          await batch.commit();
        } catch (error) {
          console.error("Error seeding categories:", error);
          set({ hasSeededCategories: false });
        }
        return;
      }

      set({ categories: catData, isCategoriesLoading: false });
    });

    set({ unsubscribeCategories: unsubscribe });
  },

  addCategory: async (category) => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      await addDoc(collection(db, "goalCategories"), {
        ...category,
        userId: user.uid,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error adding category:", error);
    }
  },

  updateCategory: async (id, updatedCategory) => {
    const oldCat = get().categories.find((c) => c.id === id);
    const oldName = oldCat?.name;
    const newName = updatedCategory?.name;

    try {
      const catRef = doc(db, "goalCategories", id);
      await updateDoc(catRef, updatedCategory);

      if (oldName && newName && oldName !== newName) {
        const affectedGoals = get().goals.filter(
          (g) => g.category === oldName
        );
        if (affectedGoals.length > 0) {
          set((state) => ({
            goals: state.goals.map((g) =>
              g.category === oldName ? { ...g, category: newName } : g
            ),
          }));
          const batch = writeBatch(db);
          affectedGoals.forEach((g) => {
            batch.update(doc(db, "goals", g.id), { category: newName });
          });
          await batch.commit();
        }
        usePomodoroStore.getState().syncCategoryWithSessions(oldName, newName);
      }
    } catch (error) {
      console.error("Error updating category:", error);
    }
  },

  deleteCategory: async (id) => {
    try {
      const catRef = doc(db, "goalCategories", id);
      await deleteDoc(catRef);
    } catch (error) {
      console.error("Error deleting category:", error);
    }
  },
});

