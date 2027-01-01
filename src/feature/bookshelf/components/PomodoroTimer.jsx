import React, { useState, useEffect, useMemo } from "react";
import {
  Play,
  Pause,
  Square,
  Timer,
  Coffee,
  X,
  Pencil,
  Check,
  SlidersHorizontal,
  Plus,
  Minus,
} from "lucide-react";
import { usePomodoroStore } from "../stores/usePomodoroStore";
import { useGoalStore } from "../stores/useGoalStore";
import { useLanguageStore } from "../stores/useLanguageStore";
import { pomodoroTimeEditSchema } from "../schemas/pomodoroSchema";

const DURATION_PRESETS = [
  [15, 3],
  [25, 5],
  [50, 10],
  [90, 20],
];

export const PomodoroTimer = () => {
  const {
    activeGoal,
    timeLeft,
    workDuration,
    breakDuration,
    currentSessionDuration,
    isRunning,
    isBreakTime,
    startTimer,
    pauseTimer,
    stopTimer,
    setActiveGoal,
    clearActiveGoal,
    setTimerDurations,
    adjustRunningTimer,
    adjustTotalTime,
    loadGoalSessions,
    sessions,
  } = usePomodoroStore();
  const deletedGoalIds = useGoalStore((state) => state.deletedGoalIds);
  const isGoalsLoading = useGoalStore((state) => state.isGoalsLoading);
  const { t, language } = useLanguageStore();

  // Mode for inline editing inside the widget: null | "total" | "duration"
  const [editMode, setEditMode] = useState(null);
  const [editHours, setEditHours] = useState(0);
  const [editMinutes, setEditMinutes] = useState(0);
  const [customFocusMins, setCustomFocusMins] = useState(25);
  const [customBreakMins, setCustomBreakMins] = useState(5);
  const [durationError, setDurationError] = useState(false);

  const isGoalExisting = useMemo(
    // Completed goals stay valid; only deleted ones end the session
    () => Boolean(activeGoal && !deletedGoalIds.has(activeGoal.id)),
    [activeGoal, deletedGoalIds]
  );

  useEffect(() => {
    if (!isGoalsLoading && activeGoal && !isGoalExisting) {
      clearActiveGoal();
    }
  }, [isGoalsLoading, activeGoal, isGoalExisting, clearActiveGoal]);

  const activeGoalId = activeGoal?.id;
  useEffect(() => {
    loadGoalSessions(activeGoalId).catch((error) =>
      console.error("Error loading sessions for timer total:", error)
    );
  }, [activeGoalId, loadGoalSessions]);

  if (!activeGoal || (!isGoalsLoading && !isGoalExisting)) return null;

  // Calculate total time spent on this specific task safely
  const rawTotalTimeSpent = sessions
    ? sessions
        .filter((session) => session.goalId === activeGoal?.id)
        .reduce((total, session) => {
          const dur = Number(session.duration);
          return total + (Number.isFinite(dur) ? dur : 0);
        }, 0)
    : 0;
  const totalTimeSpent = Math.max(0, rawTotalTimeSpent);

  const safeTimeLeft = Math.max(0, Math.round(Number(timeLeft) || 0));
  const minutes = Math.floor(safeTimeLeft / 60);
  const seconds = safeTimeLeft % 60;

  const baseDuration =
    currentSessionDuration || (isBreakTime ? breakDuration : workDuration) || 25 * 60;
  const progress = Math.min(
    100,
    Math.max(0, ((baseDuration - safeTimeLeft) / baseDuration) * 100)
  );

  const formatTotalTime = (secs) => {
    const validSecs = Math.max(0, Math.round(Number(secs) || 0));
    if (validSecs === 0) return "0m";
    if (validSecs < 60) return `${validSecs}${language === "en" ? "s" : "d"}`;
    const h = Math.floor(validSecs / 3600);
    const m = Math.floor((validSecs % 3600) / 60);
    if (h > 0) return `${h}${language === "en" ? "h" : "j"} ${m}m`;
    return `${m}m`;
  };

  const handleOpenTotalEdit = () => {
    setEditHours(Math.floor(totalTimeSpent / 3600));
    setEditMinutes(Math.floor((totalTimeSpent % 3600) / 60));
    setEditMode(editMode === "total" ? null : "total");
  };

  const handleSaveTotalEdit = async () => {
    const parsed = pomodoroTimeEditSchema.safeParse({
      hours: editHours,
      minutes: editMinutes,
    });
    if (!parsed.success) return;

    const newTotalSeconds = parsed.data.hours * 3600 + parsed.data.minutes * 60;
    await adjustTotalTime({
      goalId: activeGoal.id,
      goalTitle: activeGoal.title,
      goalCategory: activeGoal.category || "Uncategorized",
      newTotalSeconds,
    });
    setEditMode(null);
  };

  const handleOpenDurationEdit = () => {
    setCustomFocusMins(Math.max(1, Math.round(workDuration / 60)));
    setCustomBreakMins(Math.max(1, Math.round(breakDuration / 60)));
    setDurationError(false);
    setEditMode(editMode === "duration" ? null : "duration");
  };

  const handleSaveDurationEdit = () => {
    const ok = setTimerDurations(customFocusMins, customBreakMins);
    setDurationError(!ok);
    if (ok) {
      setEditMode(null);
    }
  };

  return (
    <div className="fixed bottom-8 right-8 z-[100] w-80 bg-[#1c1c1f] border border-white/10 rounded-3xl p-5 shadow-[0_0_50px_rgba(0,0,0,0.8)] backdrop-blur-xl">
      <div className="absolute inset-0 bg-gradient-to-tr from-lime-500/5 to-transparent rounded-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {isBreakTime ? (
              <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                <Coffee size={14} />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-full bg-lime-500/20 flex items-center justify-center text-lime-400 shrink-0">
                <Timer size={14} />
              </div>
            )}
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                {isBreakTime ? t("pomodoro.break") : t("pomodoro.active")}
              </span>
              <span className="text-sm font-black text-white line-clamp-1 pr-2">
                {activeGoal.title}
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] text-lime-300/80 font-semibold">
                  {t("pomodoro.total")}: {formatTotalTime(totalTimeSpent)}
                </span>
                <button
                  type="button"
                  onClick={handleOpenTotalEdit}
                  className="p-0.5 text-gray-500 hover:text-lime-300 transition-colors rounded"
                  title={t("pomodoro.edit_time")}
                >
                  <Pencil size={10} />
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleOpenDurationEdit}
              className={`p-1.5 transition-colors rounded-full ${
                editMode === "duration"
                  ? "text-lime-300 bg-lime-300/10"
                  : "text-gray-500 hover:text-white hover:bg-white/10"
              }`}
              title={t("pomodoro.timer_settings")}
            >
              <SlidersHorizontal size={14} />
            </button>
            <button
              type="button"
              onClick={() => setActiveGoal(null)}
              className="p-1.5 text-gray-500 hover:text-white transition-colors hover:bg-white/10 rounded-full"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Inline Edit Total Time Panel */}
        {editMode === "total" && (
          <div className="mb-4 p-3 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-lime-300 uppercase tracking-wider">
                {t("pomodoro.edit_time")} ({t("pomodoro.total")})
              </span>
              <button
                type="button"
                onClick={() => setEditMode(null)}
                className="text-gray-500 hover:text-white"
              >
                <X size={12} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-gray-400 uppercase">
                  {t("pomodoro.hours")}
                </label>
                <input
                  type="number"
                  min="0"
                  value={editHours}
                  onChange={(e) => setEditHours(e.target.value)}
                  className="bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5 text-sm font-black text-white text-center focus:border-lime-300/50 outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-gray-400 uppercase">
                  {t("pomodoro.minutes")}
                </label>
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={editMinutes}
                  onChange={(e) => setEditMinutes(e.target.value)}
                  className="bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5 text-sm font-black text-white text-center focus:border-lime-300/50 outline-none"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleSaveTotalEdit}
              className="w-full py-2 rounded-xl bg-lime-300 text-black font-bold text-xs hover:bg-lime-400 transition-all flex items-center justify-center gap-1.5"
            >
              <Check size={14} /> {t("action.save")}
            </button>
          </div>
        )}

        {/* Inline Edit Timer Duration Panel */}
        {editMode === "duration" && (
          <div className="mb-4 p-3 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-lime-300 uppercase tracking-wider">
                {t("pomodoro.timer_settings")}
              </span>
              <button
                type="button"
                onClick={() => setEditMode(null)}
                className="text-gray-500 hover:text-white"
              >
                <X size={12} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-gray-400 uppercase">
                  {t("pomodoro.focus_duration")}
                </label>
                <input
                  type="number"
                  min="1"
                  max="999"
                  value={customFocusMins}
                  onChange={(e) => setCustomFocusMins(e.target.value)}
                  className="bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5 text-sm font-black text-white text-center focus:border-lime-300/50 outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-gray-400 uppercase">
                  {t("pomodoro.break_duration")}
                </label>
                <input
                  type="number"
                  min="1"
                  max="999"
                  value={customBreakMins}
                  onChange={(e) => setCustomBreakMins(e.target.value)}
                  className="bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5 text-sm font-black text-white text-center focus:border-lime-300/50 outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {DURATION_PRESETS.map(([focus, rest]) => (
                <button
                  key={focus}
                  type="button"
                  onClick={() => {
                    setCustomFocusMins(focus);
                    setCustomBreakMins(rest);
                    setDurationError(false);
                  }}
                  className="py-1.5 rounded-lg bg-white/5 text-[10px] font-bold text-gray-400 hover:text-lime-300 hover:bg-white/10 transition-all"
                >
                  {focus}/{rest}
                </button>
              ))}
            </div>
            {durationError && (
              <span className="text-[10px] font-semibold text-red-400">
                {language === "en"
                  ? "Enter 1–999 minutes."
                  : "Isi antara 1–999 menit."}
              </span>
            )}
            <button
              type="button"
              onClick={handleSaveDurationEdit}
              className="w-full py-2 rounded-xl bg-lime-300 text-black font-bold text-xs hover:bg-lime-400 transition-all flex items-center justify-center gap-1.5"
            >
              <Check size={14} /> {t("action.save")}
            </button>
          </div>
        )}

        <div className="flex items-center justify-between py-3 mb-2">
          <button
            type="button"
            onClick={() => adjustRunningTimer(-5 * 60)}
            disabled={safeTimeLeft <= 60}
            className="p-2 rounded-xl bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-all text-[10px] font-bold flex items-center gap-0.5"
            title="-5m"
          >
            <Minus size={12} /> 5m
          </button>

          <button
            type="button"
            onClick={handleOpenDurationEdit}
            title={t("pomodoro.timer_settings")}
            className={`text-5xl font-black tabular-nums tracking-tighter ${
              isBreakTime ? "text-blue-400" : "text-lime-300"
            }`}
          >
            {minutes.toString().padStart(2, "0")}:{seconds.toString().padStart(2, "0")}
          </button>

          <button
            type="button"
            onClick={() => adjustRunningTimer(5 * 60)}
            className="p-2 rounded-xl bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-all text-[10px] font-bold flex items-center gap-0.5"
            title="+5m"
          >
            <Plus size={12} /> 5m
          </button>
        </div>

        {/* Progress bar */}
        <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mb-6 relative">
          <div
            className={`absolute top-0 left-0 h-full transition-all duration-1000 ease-linear ${
              isBreakTime ? "bg-blue-400" : "bg-lime-300"
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-center gap-4">
          {!isRunning ? (
            <button
              type="button"
              onClick={startTimer}
              className={`flex items-center justify-center gap-2 flex-1 py-3 rounded-2xl font-bold text-sm transition-all ${
                isBreakTime
                  ? "bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 border border-blue-500/20"
                  : "bg-lime-300 text-black hover:bg-lime-400 border border-lime-300 shadow-[0_0_20px_rgba(190,242,100,0.3)]"
              }`}
            >
              <Play size={16} fill="currentColor" /> {t("pomodoro.start")}
            </button>
          ) : (
            <button
              type="button"
              onClick={pauseTimer}
              className="flex items-center justify-center gap-2 flex-1 py-3 rounded-2xl font-bold text-sm bg-white/10 text-white hover:bg-white/20 border border-white/10 transition-all"
            >
              <Pause size={16} fill="currentColor" /> {t("pomodoro.pause")}
            </button>
          )}

          <button
            type="button"
            onClick={stopTimer}
            className="p-3 rounded-2xl bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 transition-all flex items-center justify-center"
            title={t("pomodoro.stop")}
          >
            <Square size={16} fill="currentColor" />
          </button>
        </div>
      </div>
    </div>
  );
};
