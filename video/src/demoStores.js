// Mengisi store asli app dengan data demo, tanpa login dan tanpa Firebase.
import { buildDemoData } from "../../scripts/demo-data.mjs";
import { useGoalStore } from "../../src/feature/bookshelf/stores/useGoalStore";
import { usePomodoroStore } from "../../src/feature/bookshelf/stores/usePomodoroStore";
import { useRoutineStore } from "../../src/feature/bookshelf/stores/useRoutineStore";
import { toDateKey } from "../../src/feature/bookshelf/utils/goalPeriodUtils";
import { easeInOut, progress } from "./anim";
import { BEATS } from "./timing";

const FOCUS_SECONDS = 25 * 60;
const FOCUS_SHOWN = 6 * 60 + 36; // timer berakhir di 18:24

let base = null;
let lastKey = "";

export const fillStores = () => {
  const data = {};
  buildDemoData(new Date(), "demo-user").forEach(([col, id, doc]) => {
    (data[col] ||= []).push({ id, ...doc });
  });
  const today = toDateKey(new Date());
  base = {
    routineLogs: data.routineLogs,
    sessions: data.pomodoroSessions,
    monthSessions: data.pomodoroSessions.filter(
      (s) => toDateKey(s.date).slice(0, 7) === today.slice(0, 7)
    ),
    todayLogs: data.routines.slice(3).map((r) => ({
      id: `film-${r.id}`,
      routineId: r.id,
      date: today,
    })),
  };

  const done = data.goals.filter((g) => g.isComplete);
  useGoalStore.setState({
    goals: data.goals.filter((g) => !g.isComplete),
    completedChainGoals: done.filter((g) => g.mode === "connected"),
    archivedGoals: done,
    archivedTotalCount: done.length,
    isArchivedLoaded: true,
    isGoalsLoading: false,
    categories: data.goalCategories,
    isCategoriesLoading: false,
    selectedTimeframe: "Monthly",
  });
  useRoutineStore.setState({
    routines: data.routines,
    routineLogs: data.routineLogs,
    isLoading: false,
  });
  usePomodoroStore.setState({
    sessions: data.pomodoroSessions,
    isSessionsLoading: false,
    activeGoal: data.goals.find((g) => g.id === "d-desain"),
    isRunning: false,
    timeLeft: FOCUS_SECONDS,
    currentSessionDuration: FOCUS_SECONDS,
  });
};

/** Menyamakan isi store dengan detik `t` pada adegan `id`. */
export const syncStores = (id, t) => {
  let key = id;
  let apply = null;

  if (id === "fokus") {
    const p = progress(t, BEATS.timerStart + 0.1, 1.7, easeInOut);
    const timeLeft = Math.round(FOCUS_SECONDS - FOCUS_SHOWN * p);
    const isRunning = t >= BEATS.timerStart;
    key += `${timeLeft}${isRunning}`;
    apply = () =>
      usePomodoroStore.setState({ timeLeft, isRunning, sessions: base.sessions });
  } else if (id === "rutinitas") {
    const count = BEATS.routineChecks.filter((at) => t >= at).length;
    key += count;
    apply = () =>
      useRoutineStore.setState({
        routineLogs: [...base.routineLogs, ...base.todayLogs.slice(0, count)],
      });
  } else if (id === "rekap") {
    // Durasi diskalakan supaya totalnya menghitung naik lewat UI aslinya
    const p = Math.max(0.02, progress(t, BEATS.recapCount, 1.4));
    key += p;
    apply = () =>
      usePomodoroStore.setState({
        sessions: base.monthSessions.map((s) => ({
          ...s,
          duration: s.duration * p,
        })),
      });
  }

  if (key === lastKey) return;
  lastKey = key;
  apply?.();
};
