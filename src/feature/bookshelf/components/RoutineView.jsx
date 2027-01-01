import React, { useState } from "react";
import { useLanguageStore } from "../stores/useLanguageStore";
import { DailyRoutine } from "./DailyRoutine";
import { WeeklyRoutine } from "./WeeklyRoutine";

const TABS = [
  { id: "daily", label: "routine.tab_daily", View: DailyRoutine },
  { id: "weekly", label: "routine.tab_weekly", View: WeeklyRoutine },
];

/** Halaman rutinitas dengan pilihan harian atau mingguan. */
export const RoutineView = () => {
  const { t } = useLanguageStore();
  const [tab, setTab] = useState("daily");
  const { View } = TABS.find((item) => item.id === tab);

  return (
    <>
      <div className="mb-8 grid w-full max-w-xs grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/5 p-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
              tab === item.id ? "bg-lime-300 text-black" : "text-gray-400 hover:text-white"
            }`}
          >
            {t(item.label)}
          </button>
        ))}
      </div>
      <View />
    </>
  );
};
