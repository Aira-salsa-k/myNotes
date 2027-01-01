import React, { useState, useMemo, useEffect } from "react";
import { useRoutineStore } from "../stores/useRoutineStore";
import { useLanguageStore } from "../stores/useLanguageStore";
import { CalendarDays, TrendingUp, ChevronLeft, ChevronRight } from "lucide-react";
import { LoadingState } from "./LoadingState";
import { RoutineList } from "./RoutineList";
import { ConsistencyLegend, RoutineStats } from "./RoutineStats";
import { getHeatClass, isWeeklyRoutine } from "../utils/routine";

const formatDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const parseDateString = (dateStr) => {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const DailyRoutine = () => {
  const { routines, routineLogs, isLoading, isHistoryLoading, ensureLogs } = useRoutineStore();
  const dailyRoutines = useMemo(
    () => routines.filter((r) => !isWeeklyRoutine(r)),
    [routines]
  );
  const { t, language } = useLanguageStore();
  
  // Selected Date for checking off routines (defaults to today)
  const todayDate = new Date();
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const selectedDateString = formatDate(selectedDate);
  const todayString = formatDate(todayDate);

  // Navigation for month calendar
  const [viewDate, setViewDate] = useState(
    () => new Date(todayDate.getFullYear(), todayDate.getMonth(), 1)
  );

  // Bulan lama baru dimuat saat dibuka di kalender
  const viewMonthKey = formatDate(viewDate);
  useEffect(() => {
    ensureLogs(viewMonthKey);
  }, [ensureLogs, viewMonthKey]);

  const selectDateAndSyncMonth = (nextDate) => {
    setSelectedDate(nextDate);
    setViewDate(new Date(nextDate.getFullYear(), nextDate.getMonth(), 1));
  };

  const isSameDay = (d1, d2) => {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  };

  const isSelectedToday = isSameDay(selectedDate, todayDate);
  const yesterdayDate = new Date(todayDate);
  yesterdayDate.setDate(todayDate.getDate() - 1);
  const isSelectedYesterday = isSameDay(selectedDate, yesterdayDate);

  const prevDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    selectDateAndSyncMonth(d);
  };

  const nextDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    selectDateAndSyncMonth(d);
  };

  const goToToday = () => {
    selectDateAndSyncMonth(new Date());
  };

  // Monthly stats for viewDate
  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  
  const monthDays = Array.from({ length: daysInMonth }, (_, i) => {
    return formatDate(new Date(currentYear, currentMonth, i + 1));
  });

  const getDayStats = (dateStr) => {
    if (dailyRoutines.length === 0) return { percent: 0, completed: 0, total: 0 };
    const routineIds = new Set(dailyRoutines.map((r) => r.id));
    const completed = routineLogs.filter(
      (log) => log.date === dateStr && routineIds.has(log.routineId)
    ).length;
    const total = dailyRoutines.length;
    return {
      percent: Math.round((completed / total) * 100),
      completed,
      total,
    };
  };

  const nextMonth = () => {
    setViewDate(new Date(currentYear, currentMonth + 1, 1));
  }

  const prevMonth = () => {
    setViewDate(new Date(currentYear, currentMonth - 1, 1));
  }

  const goToTodayMonth = () => {
    setViewDate(new Date(todayDate.getFullYear(), todayDate.getMonth(), 1));
  }

  // Calculate individual routine stats for the currently viewed month
  const routineMonthlyStats = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const mapped = dailyRoutines.map((routine) => {
      const completedDays = routineLogs.filter((log) => {
        if (log.routineId !== routine.id) return false;
        const logDate = parseDateString(log.date);
        return logDate.getFullYear() === year && logDate.getMonth() === month;
      }).length;

      const percent =
        totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;

      return {
        id: routine.id,
        title: routine.title,
        done: completedDays,
        total: totalDays,
        percent,
      };
    });

    return [...mapped].sort((a, b) => b.percent - a.percent);
  }, [dailyRoutines, routineLogs, viewDate]);

  if (isLoading) {
    return <LoadingState message="Menyiapkan Rutinitas" />;
  }

  return (
    <div className="flex flex-col gap-10">
      
      {/* Header Info */}
      <div className="flex items-center gap-4 mb-4">
        <span className="px-4 py-2 rounded-2xl bg-lime-500/10 border border-lime-500/20 text-[10px] font-black text-lime-300 uppercase tracking-widest flex items-center gap-2">
          <TrendingUp size={14} /> Daily Routine Tracker
        </span>
        <div className="h-px bg-white/10 flex-grow"></div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Left Col: Selected Tasks */}
        <div className="xl:col-span-2 flex flex-col gap-6">
          <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-6 shadow-xl backdrop-blur-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h2 className="text-xl font-black text-white flex items-center gap-3 flex-wrap">
                {isSelectedToday ? t("routine.today") : isSelectedYesterday ? t("routine.yesterday") : t("routine.default")}
                <span className="text-[10px] bg-white/10 px-2.5 py-1.5 rounded-full text-gray-400 font-bold">
                  {selectedDate.toLocaleDateString(language === "en" ? "en-US" : "id-ID", { weekday: "long", day: "numeric", month: "long" })}
                </span>
              </h2>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
                  <button
                    onClick={prevDay}
                    className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors"
                    title="Hari Sebelumnya"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={goToToday}
                    className="text-[11px] font-bold text-lime-300 px-2 hover:underline transition-all"
                  >
                    {t("timeframe.daily")}
                  </button>
                  <button
                    onClick={nextDay}
                    className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors"
                    title="Hari Berikutnya"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>

            <RoutineList
              items={dailyRoutines}
              dateKey={selectedDateString}
              placeholder={t("routine.add_placeholder")}
              emptyText={t("routine.empty")}
            />
          </div>
        </div>

        {/* Right Col: Monthly Report */}
        <div className="flex flex-col gap-6">
          <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-6 shadow-xl backdrop-blur-xl h-full flex flex-col">
            <div className="flex flex-col md:flex-row md:flex-wrap md:items-center justify-between gap-4 mb-6">
              <h2 className="text-lg font-black text-white flex items-center gap-3">
                <CalendarDays className="text-lime-400" size={20} />
                {t("routine.report")}
              </h2>
              <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
                <button onClick={prevMonth} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors">
                  <ChevronLeft size={16} />
                </button>
                <button onClick={goToTodayMonth} className="text-[11px] font-bold text-lime-300 px-2 min-w-[100px] text-center">
                  {viewDate.toLocaleDateString(language === "en" ? "en-US" : "id-ID", { month: "long", year: "numeric" })}
                </button>
                <button onClick={nextMonth} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors">
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div
              aria-busy={isHistoryLoading}
              className={`grid grid-cols-7 gap-2 transition-opacity ${isHistoryLoading ? "opacity-40" : ""}`}
            >
              {/* Day Headers */}
              {(language === "en" ? ["S", "M", "T", "W", "T", "F", "S"] : ["M", "S", "S", "R", "K", "J", "S"]).map((day, i) => (
                <div key={i} className="text-[10px] font-bold text-gray-500 text-center mb-2">
                  {day}
                </div>
              ))}

              {/* Offset for first day of month */}
              {Array.from({ length: new Date(currentYear, currentMonth, 1).getDay() }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}

              {/* Day Cells */}
              {monthDays.map((dateStr, i) => {
                const stats = getDayStats(dateStr);
                const isCellToday = dateStr === todayString;
                const isCellSelected = dateStr === selectedDateString;
                
                // Determine color intensity based on percentage
                const bgClass = getHeatClass(stats.percent);

                return (
                  <button
                    key={dateStr}
                    onClick={() => selectDateAndSyncMonth(parseDateString(dateStr))}
                    className="relative group aspect-square flex items-center justify-center w-full h-full p-0 bg-transparent border-0"
                  >
                    <div
                      className={`w-full h-full rounded-lg border flex items-center justify-center text-xs font-bold transition-all ${bgClass} ${
                        isCellSelected
                          ? "ring-2 ring-lime-300 ring-offset-2 ring-offset-[#141416] scale-105"
                          : ""
                      } ${isCellToday && !isCellSelected ? "border-white/40" : ""}`}
                    >
                      <span className={stats.percent === 100 ? "text-lime-900" : "text-white/80"}>
                        {i + 1}
                      </span>
                    </div>

                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 w-max bg-black/90 text-white text-[10px] px-3 py-1.5 rounded-lg border border-white/10 shadow-xl">
                      <p className="font-bold text-lime-300 mb-0.5">{new Date(dateStr).toLocaleDateString(language === "en" ? "en-US" : "id-ID", { dateStyle: "medium" })}</p>
                      <p className="text-gray-400">{stats.completed} {language === "en" ? "of" : "dari"} {stats.total} {language === "en" ? "completed" : "selesai"} ({stats.percent}%)</p>
                    </div>
                  </button>
                );
              })}
            </div>
            
            <ConsistencyLegend />

            <RoutineStats stats={routineMonthlyStats} />

          </div>
        </div>

      </div>
    </div>
  );
};
