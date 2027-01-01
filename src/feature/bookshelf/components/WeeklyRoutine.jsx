import React, { useEffect, useMemo, useState } from "react";
import { CalendarRange, ChevronLeft, ChevronRight, TrendingUp } from "lucide-react";
import { useLanguageStore } from "../stores/useLanguageStore";
import { useRoutineStore } from "../stores/useRoutineStore";
import {
  addDaysToDateKey,
  formatWeekRangeLabel,
  getStartOfWeekMondayKey,
  parseDateKey,
  toDateKey,
} from "../utils/goalPeriodUtils";
import { getProgressOpacity } from "../utils/progress";
import { WEEKLY, getWeekStartsInMonth, isWeeklyRoutine } from "../utils/routine";
import { LoadingState } from "./LoadingState";
import { RoutineList } from "./RoutineList";
import { RoutineStats } from "./RoutineStats";

const NEW_WEEKLY = { frequency: WEEKLY };
const WEEK_OFFSETS = [0, 1, 2, 3, 4, 5, 6];
const DAY_NAMES = {
  id: ["S", "S", "R", "K", "J", "S", "M"],
  en: ["M", "T", "W", "T", "F", "S", "S"],
};
// Tujuh hari + kolom jumlah selesai
const CALENDAR_ROW = "grid w-full grid-cols-[repeat(7,minmax(0,1fr))_2.5rem] items-center";
const NAV_BUTTON =
  "p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors";

/** Rutinitas yang dicentang sekali seminggu. Catatannya memakai tanggal hari Senin. */
export const WeeklyRoutine = () => {
  const { routines, routineLogs, isLoading, isHistoryLoading, ensureLogs } = useRoutineStore();
  const { t, language } = useLanguageStore();
  const today = toDateKey(new Date());
  const thisWeek = getStartOfWeekMondayKey();
  const [selectedWeek, setSelectedWeek] = useState(thisWeek);
  const [viewMonth, setViewMonth] = useState(() => `${thisWeek.slice(0, 7)}-01`);

  const selectWeek = (weekKey) => {
    setSelectedWeek(weekKey);
    setViewMonth(`${weekKey.slice(0, 7)}-01`);
  };
  const moveMonth = (delta) => {
    const date = parseDateKey(viewMonth);
    const next = new Date(date.getFullYear(), date.getMonth() + delta, 1);
    setViewMonth(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-01`);
  };

  const weeklyRoutines = useMemo(() => routines.filter(isWeeklyRoutine), [routines]);
  const weeks = useMemo(() => getWeekStartsInMonth(parseDateKey(viewMonth)), [viewMonth]);

  useEffect(() => {
    // Minggu pertama bisa dimulai di bulan sebelumnya
    ensureLogs(weeks[0]);
    ensureLogs(viewMonth);
  }, [ensureLogs, weeks, viewMonth]);

  // "idRutinitas|senin" untuk setiap centang mingguan
  const doneKeys = useMemo(() => {
    const ids = new Set(weeklyRoutines.map((r) => r.id));
    return new Set(
      routineLogs
        .filter((log) => ids.has(log.routineId))
        .map((log) => `${log.routineId}|${log.date}`)
    );
  }, [weeklyRoutines, routineLogs]);

  const countDone = (weekKey) =>
    weeklyRoutines.filter((r) => doneKeys.has(`${r.id}|${weekKey}`)).length;

  const stats = useMemo(
    () =>
      weeklyRoutines
        .map(({ id, title }) => {
          const done = weeks.filter((week) => doneKeys.has(`${id}|${week}`)).length;
          const total = weeks.length;
          return { id, title, done, total, percent: Math.round((done / total) * 100) };
        })
        .sort((a, b) => b.percent - a.percent),
    [weeklyRoutines, weeks, doneKeys]
  );

  if (isLoading) {
    return <LoadingState message={t("routine.loading_week")} />;
  }

  const heading =
    selectedWeek === thisWeek
      ? t("routine.this_week")
      : selectedWeek === addDaysToDateKey(thisWeek, -7)
        ? t("routine.last_week")
        : t("routine.weekly");

  return (
    <div className="flex flex-col gap-10">
      <div className="flex items-center gap-4 mb-4">
        <span className="px-4 py-2 rounded-2xl bg-lime-500/10 border border-lime-500/20 text-[10px] font-black text-lime-300 uppercase tracking-widest flex items-center gap-2">
          <TrendingUp size={14} /> Weekly Routine Tracker
        </span>
        <div className="h-px bg-white/10 flex-grow"></div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Daftar minggu terpilih */}
        <div className="xl:col-span-2">
          <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-6 shadow-xl backdrop-blur-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h2 className="text-xl font-black text-white flex items-center gap-3 flex-wrap">
                {heading}
                <span className="text-[10px] bg-white/10 px-2.5 py-1.5 rounded-full text-gray-400 font-bold">
                  {formatWeekRangeLabel(selectedWeek, language)}
                </span>
              </h2>
              <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 w-max">
                <button
                  type="button"
                  onClick={() => selectWeek(addDaysToDateKey(selectedWeek, -7))}
                  className={NAV_BUTTON}
                  aria-label={t("routine.prev_week")}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => selectWeek(thisWeek)}
                  className="text-[11px] font-bold text-lime-300 px-2 hover:underline transition-all"
                >
                  {t("timeframe.weekly")}
                </button>
                <button
                  type="button"
                  onClick={() => selectWeek(addDaysToDateKey(selectedWeek, 7))}
                  className={NAV_BUTTON}
                  aria-label={t("routine.next_week")}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <RoutineList
              items={weeklyRoutines}
              dateKey={selectedWeek}
              metadata={NEW_WEEKLY}
              placeholder={t("routine.add_weekly_placeholder")}
              emptyText={t("routine.empty_weekly")}
            />
          </div>
        </div>

        {/* Laporan: kalender sebulan, satu baris per minggu */}
        <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-6 shadow-xl backdrop-blur-xl h-full">
          <div className="flex flex-col md:flex-row md:flex-wrap md:items-center justify-between gap-4 mb-6">
            <h2 className="text-lg font-black text-white flex items-center gap-3">
              <CalendarRange className="text-lime-400" size={20} />
              {t("routine.report")}
            </h2>
            <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/10 w-max">
              <button type="button" onClick={() => moveMonth(-1)} className={NAV_BUTTON} aria-label={t("routine.prev_month")}>
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => setViewMonth(`${thisWeek.slice(0, 7)}-01`)}
                className="text-[11px] font-bold text-lime-300 px-2 min-w-[100px] text-center"
              >
                {parseDateKey(viewMonth).toLocaleDateString(language === "en" ? "en-US" : "id-ID", { month: "long", year: "numeric" })}
              </button>
              <button type="button" onClick={() => moveMonth(1)} className={NAV_BUTTON} aria-label={t("routine.next_month")}>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div
            aria-busy={isHistoryLoading}
            className={`flex flex-col gap-2 transition-opacity ${isHistoryLoading ? "opacity-40" : ""}`}
          >
            <div className={`${CALENDAR_ROW} px-1 text-center text-[10px] font-bold text-gray-500`}>
              {DAY_NAMES[language === "en" ? "en" : "id"].map((day, i) => (
                <span key={i}>{day}</span>
              ))}
            </div>
            {weeks.map((week) => {
              const done = countDone(week);
              const total = weeklyRoutines.length;
              const percent = total ? (done / total) * 100 : 0;
              const isSelected = week === selectedWeek;
              return (
                <button
                  key={week}
                  type="button"
                  onClick={() => setSelectedWeek(week)}
                  aria-pressed={isSelected}
                  aria-label={`${formatWeekRangeLabel(week, language)}: ${done}/${total}`}
                  className={`${CALENDAR_ROW} rounded-xl border p-1 transition-colors ${
                    isSelected
                      ? "border-lime-300/30 bg-white/5"
                      : "border-transparent hover:bg-white/5"
                  }`}
                >
                  {/* Satu minggu = satu bar, karena centangnya juga sekali seminggu */}
                  <span className="col-span-7 grid grid-cols-7 text-xs font-bold">
                    {WEEK_OFFSETS.map((offset) => {
                      const day = addDaysToDateKey(week, offset);
                      const isInMonth = day.startsWith(viewMonth.slice(0, 7));
                      return (
                        <span
                          key={day}
                          className={`flex h-9 items-center justify-center ${
                            day === today ? "text-lime-300" : "text-gray-400"
                          } ${isInMonth ? "" : "opacity-40"}`}
                        >
                          <span
                            className={
                              day === today
                                ? "flex h-7 w-7 items-center justify-center rounded-full border border-current"
                                : ""
                            }
                          >
                            {Number(day.slice(8))}
                          </span>
                        </span>
                      );
                    })}
                    <span className="col-span-7 mx-1.5 mb-1 h-1 overflow-hidden rounded-full bg-white/10">
                      <span
                        className="block h-full rounded-full bg-lime-300 transition-all duration-500"
                        style={{ width: `${percent}%`, opacity: getProgressOpacity(percent) }}
                      />
                    </span>
                  </span>
                  <span
                    className={`text-xs font-bold ${isSelected ? "text-lime-300" : "text-gray-400"}`}
                  >
                    {done}/{total}
                  </span>
                </button>
              );
            })}
          </div>

          <RoutineStats stats={stats} />
        </div>
      </div>
    </div>
  );
};
