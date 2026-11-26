import { create } from "zustand";
import { persist } from "zustand/middleware";
import { translations } from "./i18n/translations";

export const useLanguageStore = create(
  persist(
    (set, get) => ({
      language: "id",
      toggleLanguage: () =>
        set((state) => ({ language: state.language === "id" ? "en" : "id" })),
      setLanguage: (lang) => set({ language: lang }),
      t: (key) => {
        const lang = get().language;
        return translations[lang]?.[key] || translations.id?.[key] || key;
      },
    }),
    {
      name: "language-storage",
    }
  )
);
