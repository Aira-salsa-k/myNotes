export const createGoalUISlice = (set) => ({
  searchQuery: "",
  selectedTimeframe: "Daily",
  selectedYear: new Date().getFullYear(),
  currentView: "routine", // "planner" | "pomodoro" | "routine"
  isSidebarOpen: true,

  setSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),
  setSelectedTimeframe: (timeframe) =>
    set({ selectedTimeframe: timeframe, currentView: "planner" }),
  setCurrentView: (view) => set({ currentView: view }),
  setSelectedYear: (year) => set({ selectedYear: year }),
  setSearchQuery: (query) => set({ searchQuery: query }),
});

