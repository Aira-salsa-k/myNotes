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
  getDocs,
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

      // Kategori yang menjadi kosong setelah pernah terisi berarti sengaja dihapus
      // (misalnya akunnya dihapus dari tab lain), jadi jangan dibuat ulang
      set({ categories: catData, isCategoriesLoading: false, hasSeededCategories: true });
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
        const renameIn = (list) =>
          list.map((g) =>
            g.category === oldName ? { ...g, category: newName } : g
          );
        set((state) => ({
          goals: renameIn(state.goals),
          archivedGoals: renameIn(state.archivedGoals),
          completedChainGoals: renameIn(state.completedChainGoals),
        }));

        // Query the server so completed/archived goals that are not loaded
        // locally are renamed too (chunked under the 500-write batch limit).
        const user = auth.currentUser;
        const snapshot = await getDocs(
          query(
            collection(db, "goals"),
            where("userId", "==", user.uid),
            where("category", "==", oldName)
          )
        );
        for (let i = 0; i < snapshot.docs.length; i += 450) {
          const batch = writeBatch(db);
          snapshot.docs.slice(i, i + 450).forEach((d) => {
            batch.update(d.ref, { category: newName });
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

