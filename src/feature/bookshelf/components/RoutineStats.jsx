import React from "react";
import { useLanguageStore } from "../stores/useLanguageStore";

// Dynamic colors based on consistency level
const getStatColors = (percent) => {
  let barColor = "bg-lime-500/20";
  let textColor = "text-gray-500 font-bold";

  if (percent === 100) {
    barColor = "bg-lime-400 shadow-[0_0_8px_rgba(163,230,53,0.5)]";
    textColor = "text-lime-300 font-black";
  } else if (percent >= 75) {
    barColor = "bg-lime-500/80";
    textColor = "text-lime-400 font-bold";
  } else if (percent >= 50) {
    barColor = "bg-lime-500/50";
    textColor = "text-lime-500/80 font-bold";
  } else if (percent >= 25) {
    barColor = "bg-lime-500/30";
    textColor = "text-lime-600/70 font-semibold";
  } else {
    barColor = "bg-white/10";
    textColor = "text-gray-500 font-medium";
  }

  return { barColor, textColor };
};

/** Rekapan konsistensi per rutinitas: [{ id, title, done, total, percent }]. */
export const RoutineStats = ({ stats }) => {
  const { t } = useLanguageStore();
  if (stats.length === 0) return null;
  return (
    <div className="mt-8 pt-6 border-t border-white/5 flex flex-col gap-4">
      <h3 className="text-xs text-gray-400 font-bold uppercase tracking-widest">{t("routine.summary_title")}</h3>
      <div className="flex flex-col gap-3 max-h-[200px] overflow-y-auto custom-scrollbar pr-2">
        {stats.map((stat) => {
          const { barColor, textColor } = getStatColors(stat.percent);
          return (
            <div key={stat.id} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-gray-300 truncate pr-2" title={stat.title}>{stat.title}</span>
                <span className={`text-xs whitespace-nowrap transition-all duration-300 ${textColor}`}>
                  {stat.done} / {stat.total} <span className="ml-1">({stat.percent}%)</span>
                </span>
              </div>
              <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                  style={{ width: `${stat.percent}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Keterangan warna kotak laporan. */
export const ConsistencyLegend = () => {
  const { t } = useLanguageStore();
  return (
    <div className="mt-auto pt-8 flex flex-col gap-2">
      <p className="text-xs text-gray-400 font-bold uppercase tracking-widest text-center mb-2">{t("routine.consistency")}</p>
      <div className="flex items-center justify-between text-[10px] text-gray-500 font-medium">
        <span>0%</span>
        <span>100%</span>
      </div>
      <div className="flex gap-1 h-3">
        <div className="flex-1 rounded-sm bg-white/5"></div>
        <div className="flex-1 rounded-sm bg-lime-500/20"></div>
        <div className="flex-1 rounded-sm bg-lime-500/40"></div>
        <div className="flex-1 rounded-sm bg-lime-500/70"></div>
        <div className="flex-1 rounded-sm bg-lime-400"></div>
      </div>
    </div>
  );
};
