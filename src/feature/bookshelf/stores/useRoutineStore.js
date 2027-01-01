import { create } from "zustand";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { db, auth } from "../../../lib/firebase";
import { createDateHistory, writeInBatches } from "../utils/dateHistory";

const logHistory = createDateHistory({
  name: "routineLogs",
  mapDoc: (docSnap) => ({ id: docSnap.id, ...docSnap.data() }),
  update: (updater) => {
    useRoutineStore.setState((state) => ({
      routineLogs: updater(state.routineLogs),
    }));
    useRoutineStore.getState().checkLoading();
  },
  onLoading: (isHistoryLoading) => useRoutineStore.setState({ isHistoryLoading }),
});

export const useRoutineStore = create((set, get) => ({
  routines: [],
  routineLogs: [],
  isLoading: true,
  isHistoryLoading: false,
  unsubscribeRoutines: null,

  initializeRoutines: () => {
    const user = auth.currentUser;
    if (!user) return;

    const { unsubscribeRoutines } = get();
    if (unsubscribeRoutines) unsubscribeRoutines();

    // Fetch Routines
    const qRoutines = query(collection(db, "routines"), where("userId", "==", user.uid));
    const unsubRoutines = onSnapshot(qRoutines, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      data.sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
      set({ routines: data });
      get().checkLoading();
    });

    // Hanya bulan ini dan bulan lalu; bulan lama menyusul lewat ensureLogs
    logHistory.start(user.uid);

    set({ unsubscribeRoutines: unsubRoutines });
  },

  // Memuat catatan rutinitas sejak bulan dari tanggal ini
  ensureLogs: (dateKey) => logHistory.ensure(dateKey),

  checkLoading: () => {
    set({ isLoading: false });
  },

  clearRoutines: () => {
    const { unsubscribeRoutines } = get();
    if (unsubscribeRoutines) unsubscribeRoutines();
    logHistory.stop();
    set({
      routines: [],
      routineLogs: [],
      unsubscribeRoutines: null,
      isLoading: true,
      isHistoryLoading: false,
    });
  },

  addRoutine: async (title, metadata = {}) => {
    const user = auth.currentUser;
    if (!user || !title.trim()) return;

    const newRoutine = {
      userId: user.uid,
      title: title.trim(),
      createdAt: serverTimestamp(),
      orderIndex: get().routines.length,
      ...(metadata.frequency ? { frequency: metadata.frequency } : {}),
      ...(metadata.chainId ? { chainId: metadata.chainId } : {}),
      ...(metadata.linkedGoalId ? { linkedGoalId: metadata.linkedGoalId } : {}),
      ...(metadata.linkedGoalTitle ? { linkedGoalTitle: metadata.linkedGoalTitle } : {}),
      ...(metadata.category ? { category: metadata.category } : {}),
    };

    try {
      await addDoc(collection(db, "routines"), newRoutine);
    } catch (error) {
      console.error("Error adding routine:", error);
    }
  },

  updateRoutine: async (id, title) => {
    try {
      const routineRef = doc(db, "routines", id);
      await updateDoc(routineRef, { title: title.trim() });
    } catch (error) {
      console.error("Error updating routine:", error);
    }
  },

  deleteRoutine: async (id) => {
    try {
      await deleteDoc(doc(db, "routines", id));
      await get().deleteLogsForRoutines([id]);
    } catch (error) {
      console.error("Error deleting routine:", error);
    }
  },

  // Removes every completion log belonging to the given routines
  // (chunked to stay under Firestore's 500-writes-per-batch limit).
  deleteLogsForRoutines: async (routineIds = []) => {
    const idSet = new Set(routineIds);
    if (idSet.size === 0) return;
    const user = auth.currentUser;
    if (!user) return;

    set((state) => ({
      routineLogs: state.routineLogs.filter((log) => !idSet.has(log.routineId)),
    }));

    try {
      // Dari server, karena catatan bulan lama mungkin belum dimuat
      const snapshots = await Promise.all(
        [...idSet].map((routineId) =>
          getDocs(
            query(
              collection(db, "routineLogs"),
              where("userId", "==", user.uid),
              where("routineId", "==", routineId)
            )
          )
        )
      );
      await writeInBatches(
        snapshots.flatMap((snapshot) => snapshot.docs),
        (batch, docSnap) => batch.delete(docSnap.ref)
      );
    } catch (error) {
      console.error("Error deleting routine logs:", error);
    }
  },

  setRoutines: async (newRoutines) => {
    set({ routines: newRoutines });
    try {
      const batch = writeBatch(db);
      newRoutines.forEach((routine, index) => {
        const routineRef = doc(db, "routines", routine.id);
        batch.update(routineRef, { orderIndex: index });
      });
      await batch.commit();
    } catch (error) {
      console.error("Error reordering routines:", error);
    }
  },

  toggleRoutineStatus: async (routineId, dateString) => {
    const user = auth.currentUser;
    // Sebelum datanya termuat, centang bisa tercatat dua kali
    if (!user || !logHistory.isReady(dateString)) return;

    const { routineLogs } = get();
    const existingLog = routineLogs.find(
      (log) => log.routineId === routineId && log.date === dateString
    );

    try {
      if (existingLog) {
        await deleteDoc(doc(db, "routineLogs", existingLog.id));
      } else {
        await addDoc(collection(db, "routineLogs"), {
          userId: user.uid,
          routineId: routineId,
          date: dateString,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      console.error("Error toggling routine status:", error);
    }
  },
}));
