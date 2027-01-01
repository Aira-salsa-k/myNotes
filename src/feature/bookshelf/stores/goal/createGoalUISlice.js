import {
  addDaysToDateKey,
  getStartOfWeekMondayKey,
  toDateKey,
} from "../../utils/goalPeriodUtils";

const FOCUS_MS = 5000;

export const createGoalUISlice = (set, get) => ({
  searchQuery: "",
  selectedTimeframe: "Daily",
  selectedYear: new Date().getFullYear(),
  selectedWeekStart: getStartOfWeekMondayKey(new Date()),
  selectedDailyDate: toDateKey(new Date()),
  currentView: "routine", // "planner" | "pomodoro" | "routine" | "settings"
  isSidebarOpen: true,
  // Goal yang sedang disorot di papan, misalnya setelah notifikasinya diklik
  focusedGoalId: null,
  focusTimer: null,

  /** Pindah ke papan tempat goal ini berada, lalu sorot kartunya. */
  revealGoal: async (id) => {
    const goal = await get().findGoalById(id);
    if (!goal) return;

    const now = new Date();
    const year = goal.targetYear || now.getFullYear();
    // Goal berulang hanya tampil di tahunnya sendiri
    const day = year === now.getFullYear() ? now : new Date(year, 0, 4);
    clearTimeout(get().focusTimer);
    set({
      currentView: "planner",
      selectedTimeframe: goal.timeframe,
      selectedYear: year,
      selectedWeekStart: getStartOfWeekMondayKey(day),
      selectedDailyDate: toDateKey(day),
      searchQuery: "",
      focusedGoalId: id,
      focusTimer: setTimeout(() => set({ focusedGoalId: null }), FOCUS_MS),
      ...(window.innerWidth < 1024 ? { isSidebarOpen: false } : {}),
    });
  },

  setSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),
  setSelectedTimeframe: (timeframe) =>
    set({ selectedTimeframe: timeframe, currentView: "planner" }),
  setCurrentView: (view) => set({ currentView: view }),
  setSelectedYear: (year) => set({ selectedYear: year }),
  setSearchQuery: (query) => set({ searchQuery: query }),

  setSelectedWeekStart: (weekStartKey) =>
    set({ selectedWeekStart: getStartOfWeekMondayKey(weekStartKey) }),
  shiftSelectedWeek: (deltaWeeks) =>
    set((state) => ({
      selectedWeekStart: addDaysToDateKey(
        state.selectedWeekStart,
        deltaWeeks * 7
      ),
    })),
  resetSelectedWeekToCurrent: () =>
    set({ selectedWeekStart: getStartOfWeekMondayKey(new Date()) }),

  setSelectedDailyDate: (dateKey) =>
    set({ selectedDailyDate: toDateKey(dateKey) }),
  shiftSelectedDailyDate: (deltaDays) =>
    set((state) => ({
      selectedDailyDate: addDaysToDateKey(state.selectedDailyDate, deltaDays),
    })),
  resetSelectedDailyToToday: () =>
    set({ selectedDailyDate: toDateKey(new Date()) }),
});
