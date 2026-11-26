import { setDoc } from "firebase/firestore";
import { auth } from "../../../../lib/firebase";
import { useGoalStore } from "../useGoalStore";
import { pomodoroTimerDurationSchema } from "../../schemas/pomodoroSchema";
import {
  DEFAULT_WORK_DURATION,
  DEFAULT_BREAK_DURATION,
  playTimerCompleteSound,
  buildSessionPayload,
} from "./pomodoroUtils";

const DURATION_STORAGE_KEY = "pomodoroDurations";

const loadDurations = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(DURATION_STORAGE_KEY));
    const parsed = pomodoroTimerDurationSchema.safeParse(saved);
    if (parsed.success) {
      return {
        work: parsed.data.workMinutes * 60,
        rest: parsed.data.breakMinutes * 60,
      };
    }
  } catch {
    // localStorage tidak tersedia atau datanya rusak: pakai default
  }
  return { work: DEFAULT_WORK_DURATION, rest: DEFAULT_BREAK_DURATION };
};

const saveDurations = (durations) => {
  try {
    localStorage.setItem(DURATION_STORAGE_KEY, JSON.stringify(durations));
  } catch {
    // gagal menyimpan tidak boleh mengganggu timer
  }
};

const initialDurations = loadDurations();

export const createTimerSlice = (set, get) => ({
  activeGoal: null,
  workDuration: initialDurations.work,
  breakDuration: initialDurations.rest,
  currentSessionDuration: initialDurations.work,
  timeLeft: initialDurations.work,
  isRunning: false,
  timerInterval: null,
  isBreakTime: false,

  clearActiveGoal: () => {
    const { timerInterval, workDuration } = get();
    if (timerInterval) clearInterval(timerInterval);
    set({
      activeGoal: null,
      timeLeft: workDuration,
      currentSessionDuration: workDuration,
      isRunning: false,
      timerInterval: null,
      isBreakTime: false,
    });
  },

  setActiveGoal: async (goal) => {
    const {
      activeGoal: prevGoal,
      timerInterval,
      isBreakTime: prevIsBreakTime,
      timeLeft: prevTimeLeft,
      currentSessionDuration: prevSessionDuration,
      workDuration,
    } = get();

    // If selecting the exact same goal that is already active, just sync its metadata without resetting timer
    if (goal && prevGoal && prevGoal.id === goal.id) {
      set({ activeGoal: { ...prevGoal, ...goal } });
      return;
    }

    // If selecting a non-null goal, verify it still exists in useGoalStore
    if (goal) {
      const { goals, isGoalsLoading } = useGoalStore.getState();
      if (!isGoalsLoading && !goals.some((g) => g.id === goal.id)) {
        get().clearActiveGoal();
        return;
      }
    }

    if (timerInterval) {
      clearInterval(timerInterval);
    }

    const baseDuration = prevSessionDuration || workDuration;
    const timeSpent = Math.max(0, baseDuration - prevTimeLeft);
    const existingPrevGoal = prevGoal
      ? useGoalStore.getState().goals.find((g) => g.id === prevGoal.id)
      : null;
    const shouldSavePartial =
      Boolean(existingPrevGoal) &&
      !prevIsBreakTime &&
      prevTimeLeft < baseDuration &&
      timeSpent > 0;

    // Update activeGoal and reset timer state synchronously first so UI updates immediately
    set({
      activeGoal: goal,
      timeLeft: workDuration,
      currentSessionDuration: workDuration,
      isRunning: false,
      timerInterval: null,
      isBreakTime: false,
    });

    // Save partial progress in the background only if the previous goal still exists
    if (shouldSavePartial && existingPrevGoal) {
      const user = auth.currentUser;
      if (!user) return;

      const { ref: newSessionRef, data: sessionData } = buildSessionPayload({
        userId: user.uid,
        goalId: existingPrevGoal.id,
        goalTitle: existingPrevGoal.title,
        goalCategory: existingPrevGoal.category,
        duration: timeSpent,
      });

      set((state) => ({
        sessions: state.sessions.some((s) => s.id === newSessionRef.id)
          ? state.sessions
          : [...state.sessions, { id: newSessionRef.id, ...sessionData }],
      }));

      try {
        await setDoc(newSessionRef, sessionData);
      } catch (e) {
        console.error("Error saving partial pomodoro session", e);
      }
    }
  },

  setTimerDurations: (workMinutes, breakMinutes) => {
    const parsed = pomodoroTimerDurationSchema.safeParse({ workMinutes, breakMinutes });
    if (!parsed.success) return false;

    const newWorkSeconds = parsed.data.workMinutes * 60;
    const newBreakSeconds = parsed.data.breakMinutes * 60;
    const { isBreakTime, timerInterval } = get();

    if (timerInterval) clearInterval(timerInterval);
    // Catat waktu fokus yang sudah berjalan sebelum timer direset.
    // stopTimer membaca state dan mereset secara sinkron; penyimpanan lanjut di background.
    if (!isBreakTime) get().stopTimer();
    saveDurations(parsed.data);

    const nextTimeLeft = isBreakTime ? newBreakSeconds : newWorkSeconds;
    set({
      workDuration: newWorkSeconds,
      breakDuration: newBreakSeconds,
      currentSessionDuration: nextTimeLeft,
      timeLeft: nextTimeLeft,
      isRunning: false,
      timerInterval: null,
    });
    return true;
  },

  adjustRunningTimer: (deltaSeconds) => {
    const { timeLeft, currentSessionDuration, isRunning, timerInterval } = get();
    const newTimeLeft = Math.max(60, timeLeft + deltaSeconds);
    const actualDelta = newTimeLeft - timeLeft;
    const newSessionDuration = Math.max(newTimeLeft, currentSessionDuration + actualDelta);

    if (isRunning) {
      if (timerInterval) clearInterval(timerInterval);
      set({
        timeLeft: newTimeLeft,
        currentSessionDuration: newSessionDuration,
        isRunning: false,
        timerInterval: null,
      });
      get().startTimer();
    } else {
      set({
        timeLeft: newTimeLeft,
        currentSessionDuration: newSessionDuration,
      });
    }
  },

  startTimer: () => {
    const {
      activeGoal,
      isRunning,
      timeLeft,
      timerInterval,
      workDuration,
      breakDuration,
      isBreakTime,
    } = get();
    if (isRunning) return;

    const { goals, isGoalsLoading } = useGoalStore.getState();
    const goalStillExists =
      activeGoal && (isGoalsLoading || goals.some((g) => g.id === activeGoal.id));
    if (!goalStillExists) {
      get().clearActiveGoal();
      return;
    }

    if (timerInterval) clearInterval(timerInterval);

    let initialTimeLeft = timeLeft;
    if (initialTimeLeft <= 0) {
      initialTimeLeft = isBreakTime ? breakDuration : workDuration;
      set({
        timeLeft: initialTimeLeft,
        currentSessionDuration: initialTimeLeft,
      });
    }

    const endTime = Date.now() + initialTimeLeft * 1000;

    const interval = setInterval(() => {
      const currentGoal = get().activeGoal;
      const { goals: currentGoals, isGoalsLoading: loadingGoals } =
        useGoalStore.getState();
      if (
        !currentGoal ||
        (!loadingGoals && !currentGoals.some((g) => g.id === currentGoal.id))
      ) {
        clearInterval(interval);
        get().clearActiveGoal();
        return;
      }

      const now = Date.now();
      const remainingSeconds = Math.round((endTime - now) / 1000);

      if (remainingSeconds <= 0) {
        clearInterval(interval);
        set({ timeLeft: 0 });
        get().finishTimer();
      } else if (get().timeLeft !== remainingSeconds) {
        set({ timeLeft: remainingSeconds });
      }
    }, 250);

    set({ isRunning: true, timerInterval: interval });
  },

  pauseTimer: () => {
    const { timerInterval } = get();
    if (timerInterval) clearInterval(timerInterval);
    set({ isRunning: false, timerInterval: null });
  },

  stopTimer: async () => {
    const {
      timerInterval,
      activeGoal,
      isBreakTime,
      timeLeft,
      workDuration,
      currentSessionDuration,
    } = get();
    if (timerInterval) clearInterval(timerInterval);

    const latestGoal = activeGoal
      ? useGoalStore.getState().goals.find((g) => g.id === activeGoal.id)
      : null;

    if (!latestGoal) {
      get().clearActiveGoal();
      return;
    }

    const baseDuration = currentSessionDuration || workDuration;
    const timeSpent = Math.max(0, baseDuration - timeLeft);

    // Reset timer state synchronously first to prevent race conditions or duplicate saves
    set({
      isRunning: false,
      timerInterval: null,
      timeLeft: workDuration,
      currentSessionDuration: workDuration,
      isBreakTime: false,
    });

    if (!isBreakTime && timeSpent > 0) {
      const user = auth.currentUser;
      if (!user) return;

      const { ref: newSessionRef, data: sessionData } = buildSessionPayload({
        userId: user.uid,
        goalId: latestGoal.id,
        goalTitle: latestGoal.title,
        goalCategory: latestGoal.category,
        duration: timeSpent,
      });

      set((state) => ({
        sessions: state.sessions.some((s) => s.id === newSessionRef.id)
          ? state.sessions
          : [...state.sessions, { id: newSessionRef.id, ...sessionData }],
      }));

      try {
        await setDoc(newSessionRef, sessionData);
      } catch (e) {
        console.error("Error saving partial pomodoro session", e);
      }
    }
  },

  finishTimer: async () => {
    const {
      timerInterval,
      activeGoal,
      isBreakTime,
      workDuration,
      breakDuration,
      currentSessionDuration,
    } = get();
    if (timerInterval) clearInterval(timerInterval);

    const latestGoal = activeGoal
      ? useGoalStore.getState().goals.find((g) => g.id === activeGoal.id)
      : null;

    if (!latestGoal) {
      get().clearActiveGoal();
      return;
    }

    playTimerCompleteSound();

    if (!isBreakTime) {
      const completedDuration = currentSessionDuration || workDuration;

      // Transition synchronously to break mode
      set({
        isRunning: false,
        timerInterval: null,
        timeLeft: breakDuration,
        currentSessionDuration: breakDuration,
        isBreakTime: true,
      });

      const user = auth.currentUser;
      if (user) {
        const { ref: newSessionRef, data: sessionData } = buildSessionPayload({
          userId: user.uid,
          goalId: latestGoal.id,
          goalTitle: latestGoal.title,
          goalCategory: latestGoal.category,
          duration: completedDuration,
        });

        set((state) => ({
          sessions: state.sessions.some((s) => s.id === newSessionRef.id)
            ? state.sessions
            : [...state.sessions, { id: newSessionRef.id, ...sessionData }],
        }));

        try {
          await setDoc(newSessionRef, sessionData);
        } catch (e) {
          console.error("Error saving pomodoro session", e);
        }
      }
    } else {
      set({
        isRunning: false,
        timerInterval: null,
        timeLeft: workDuration,
        currentSessionDuration: workDuration,
        isBreakTime: false,
      });
    }
  },
});

