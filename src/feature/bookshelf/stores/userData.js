import { useGoalStore } from "./useGoalStore";
import { usePomodoroStore } from "./usePomodoroStore";
import { useRoutineStore } from "./useRoutineStore";

/** Mulai memuat & menyinkronkan semua data milik akun yang sedang login. */
export const startUserData = () => {
  useGoalStore.getState().initializeGoals();
  useGoalStore.getState().initializeCategories();
  usePomodoroStore.getState().initializeSessions();
  useRoutineStore.getState().initializeRoutines();
};

/** Hentikan sinkronisasi dan kosongkan data dari memori. */
export const stopUserData = () => {
  useGoalStore.getState().clearGoals();
  usePomodoroStore.getState().clearSessions();
  useRoutineStore.getState().clearRoutines();
};
