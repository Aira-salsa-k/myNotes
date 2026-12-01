import {
  addDaysToDateKey,
  getStartOfWeekMondayKey,
  toDateKey,
} from "../../utils/goalPeriodUtils";

export const createGoalUISlice = (set) => ({
  searchQuery: "",
  selectedTimeframe: "Daily",
  selectedYear: new Date().getFullYear(),
  selectedWeekStart: getStartOfWeekMondayKey(new Date()),
  selectedDailyDate: toDateKey(new Date()),
  currentView: "routine", // "planner" | "pomodoro" | "routine"
  isSidebarOpen: true,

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
