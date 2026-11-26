import { create } from "zustand";
import { persist } from "zustand/middleware";

const applyThemeToDom = (theme) => {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.remove("dark", "light");
  root.classList.add(theme);
  root.setAttribute("data-theme", theme);
};

export const useThemeStore = create(
  persist(
    (set, get) => ({
      theme: "dark", // default dark mode
      toggleTheme: () => {
        const nextTheme = get().theme === "dark" ? "light" : "dark";
        applyThemeToDom(nextTheme);
        set({ theme: nextTheme });
      },
      setTheme: (theme) => {
        const resolved = theme === "light" ? "light" : "dark";
        applyThemeToDom(resolved);
        set({ theme: resolved });
      },
      initializeTheme: () => {
        applyThemeToDom(get().theme || "dark");
      },
    }),
    {
      name: "theme-storage",
      onRehydrateStorage: () => (state) => {
        applyThemeToDom(state?.theme || "dark");
      },
    }
  )
);

