import React, { useState, useMemo } from "react";
import { usePomodoroStore, toLocalDateString } from "../stores/usePomodoroStore";
import { useGoalStore } from "../stores/useGoalStore";
import { useLanguageStore } from "../stores/useLanguageStore";
import { useThemeStore } from "../stores/useThemeStore";
import {
  pomodoroTimeEditSchema,
  pomodoroManualSessionSchema,
} from "../schemas/pomodoroSchema";
import {
  Timer,
  Bookmark,
  Calendar as CalendarIcon,
  Pencil,
  X,
  Check,
  Clock,
  Plus,
  Trash2,
} from "lucide-react";

export const PomodoroSummary = () => {
  const {
    sessions,
    isSessionsLoading,
    adjustTotalTime,
    addManualSession,
    deleteTaskSessions,
  } = usePomodoroStore();
  const { categories, goals } = useGoalStore();
  const { t, language } = useLanguageStore();
  const { theme } = useThemeStore();

  const todayLocal = toLocalDateString(new Date());
  const [filterMode, setFilterMode] = useState("daily"); // daily, monthly, range
  const [filterDate, setFilterDate] = useState(todayLocal);
  const [filterMonth, setFilterMonth] = useState(todayLocal.slice(0, 7)); // YYYY-MM
  const [startDate, setStartDate] = useState(todayLocal);
  const [endDate, setEndDate] = useState(todayLocal);

  // Editing state
  const [editingTask, setEditingTask] = useState(null);
  const [editHours, setEditHours] = useState(0);
  const [editMinutes, setEditMinutes] = useState(0);

  // Add manual session modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addInputMode, setAddInputMode] = useState("goal"); // "goal" | "custom"
  const [selectedGoalId, setSelectedGoalId] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [addHours, setAddHours] = useState(0);
  const [addMinutes, setAddMinutes] = useState(25);
  const [addDate, setAddDate] = useState(todayLocal);
  const [addError, setAddError] = useState("");

  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      if (!session.date) return false;
      const sessionDate = toLocalDateString(session.date);
      if (filterMode === "daily") {
        return sessionDate === filterDate;
      } else if (filterMode === "monthly") {
        return sessionDate.startsWith(filterMonth);
      } else if (filterMode === "range") {
        return sessionDate >= startDate && sessionDate <= endDate;
      }
      return true;
    });
  }, [sessions, filterMode, filterDate, filterMonth, startDate, endDate]);

  const summaryByCategory = useMemo(() => {
    const rawAcc = {};

    filteredSessions.forEach((session) => {
      const cat = session.goalCategory || "Uncategorized";
      if (!rawAcc[cat]) rawAcc[cat] = { tasks: {} };

      const title = session.goalTitle || "Unknown Task";
      if (!rawAcc[cat].tasks[title]) {
        rawAcc[cat].tasks[title] = {
          title,
          category: cat,
          goalId: session.goalId || null,
          duration: 0,
          count: 0,
          sessionIds: [],
          mostRecentDate: session.date,
        };
      }

      const taskEntry = rawAcc[cat].tasks[title];
      const dur = Number(session.duration);
      if (Number.isFinite(dur)) {
        taskEntry.duration += dur;
      }

      // Only count actual focus/manual sessions, not adjustment delta docs
      if (session.type !== "adjustment") {
        taskEntry.count += 1;
      }

      if (session.id) {
        taskEntry.sessionIds.push(session.id);
      }
      if (!taskEntry.goalId && session.goalId) {
        taskEntry.goalId = session.goalId;
      }
      if (
        session.date &&
        (!taskEntry.mostRecentDate ||
          new Date(session.date) > new Date(taskEntry.mostRecentDate))
      ) {
        taskEntry.mostRecentDate = session.date;
      }
    });

    // Build clean summary excluding tasks/categories with <= 0 net duration
    const finalAcc = {};
    Object.entries(rawAcc).forEach(([cat, catObj]) => {
      const validTasks = {};
      let catDuration = 0;
      let catCount = 0;

      Object.entries(catObj.tasks).forEach(([title, taskData]) => {
        if (taskData.duration > 0) {
          const normalizedCount = Math.max(1, taskData.count);
          validTasks[title] = {
            ...taskData,
            count: normalizedCount,
          };
          catDuration += taskData.duration;
          catCount += normalizedCount;
        }
      });

      if (Object.keys(validTasks).length > 0) {
        finalAcc[cat] = {
          duration: catDuration,
          count: catCount,
          tasks: validTasks,
        };
      }
    });

    return finalAcc;
  }, [filteredSessions]);

  const handleStartEdit = (taskData) => {
    const safeDuration = Math.max(0, Math.round(Number(taskData.duration) || 0));
    const fallbackDate =
      filterMode === "daily" ? filterDate : taskData.mostRecentDate || todayLocal;

    setEditingTask({
      goalId: taskData.goalId,
      title: taskData.title,
      category: taskData.category,
      currentDuration: safeDuration,
      targetDate: taskData.mostRecentDate || fallbackDate,
      sessionIds: taskData.sessionIds || [],
    });
    setEditHours(Math.floor(safeDuration / 3600));
    setEditMinutes(Math.floor((safeDuration % 3600) / 60));
  };

  const handleSaveEdit = async () => {
    if (!editingTask) return;
    const parsed = pomodoroTimeEditSchema.safeParse({
      hours: editHours,
      minutes: editMinutes,
    });
    if (!parsed.success) return;

    const newTotalSeconds = parsed.data.hours * 3600 + parsed.data.minutes * 60;
    await adjustTotalTime({
      goalId: editingTask.goalId,
      goalTitle: editingTask.title,
      goalCategory: editingTask.category,
      newTotalSeconds,
      targetDate: editingTask.targetDate,
      sessionIds: editingTask.sessionIds,
    });
    setEditingTask(null);
  };

  const handleDeleteTask = async (sessionIds) => {
    if (!sessionIds || sessionIds.length === 0) return;
    await deleteTaskSessions(sessionIds);
    setEditingTask(null);
  };

  const handleOpenAddModal = () => {
    const activeGoals = goals.filter((g) => !g.isComplete);
    const defaultGoal = activeGoals[0] || goals[0] || null;
    setAddInputMode(defaultGoal ? "goal" : "custom");
    setSelectedGoalId(defaultGoal ? defaultGoal.id : "");
    setCustomTitle("");
    setCustomCategory(categories?.[0]?.name || "Work");
    setAddHours(0);
    setAddMinutes(25);
    setAddDate(filterMode === "daily" ? filterDate : todayLocal);
    setAddError("");
    setIsAddModalOpen(true);
  };

  const handleSaveAddSession = async (e) => {
    e.preventDefault();
    setAddError("");

    let resolvedGoalId = null;
    let resolvedTitle = customTitle;
    let resolvedCategory = customCategory || categories?.[0]?.name || "Uncategorized";

    if (addInputMode === "goal") {
      const chosenGoal = goals.find((g) => g.id === selectedGoalId);
      if (!chosenGoal) {
        setAddError(
          language === "en"
            ? "Please select a target goal first."
            : "Silakan pilih target goal terlebih dahulu."
        );
        return;
      }
      resolvedGoalId = chosenGoal.id;
      resolvedTitle = chosenGoal.title;
      resolvedCategory = chosenGoal.category || "Uncategorized";
    }

    const parsed = pomodoroManualSessionSchema.safeParse({
      goalId: resolvedGoalId,
      goalTitle: resolvedTitle,
      goalCategory: resolvedCategory,
      hours: addHours,
      minutes: addMinutes,
      date: addDate,
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues?.[0]?.message;
      setAddError(firstIssue || "Input tidak valid");
      return;
    }

    const durationSeconds = parsed.data.hours * 3600 + parsed.data.minutes * 60;
    await addManualSession({
      goalId: parsed.data.goalId,
      goalTitle: parsed.data.goalTitle,
      goalCategory: parsed.data.goalCategory,
      durationSeconds,
      date: parsed.data.date,
    });

    setIsAddModalOpen(false);
  };

  const getCategoryColor = (catName) => {
    const customCat = categories?.find((c) => c.name === catName);
    return customCat
      ? customCat.color
      : "text-gray-400 border-gray-400/20 bg-gray-400/10";
  };

  const formatDuration = (seconds) => {
    const validSecs = Math.max(0, Math.round(Number(seconds) || 0));
    if (validSecs === 0) return "0m";
    if (validSecs < 60) return `${validSecs}${language === "en" ? "s" : "d"}`;
    const h = Math.floor(validSecs / 3600);
    const m = Math.floor((validSecs % 3600) / 60);
    if (h > 0) return `${h}${language === "en" ? "h" : "j"} ${m}m`;
    return `${m}m`;
  };

  return (
    <div className="w-full h-full flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between bg-white/[0.02] border border-white/5 rounded-3xl p-6 gap-6">
        <h2 className="text-2xl font-black text-white flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-lime-300/20 text-lime-400 flex items-center justify-center">
            <Timer size={24} />
          </div>
          {t("pomodoro.title")}
        </h2>

        <div className="flex flex-col md:flex-row items-center gap-4 flex-wrap">
          {/* Mode Selector */}
          <div className="flex bg-black/40 border border-white/10 rounded-xl p-1 shadow-inner">
            {[
              { id: "daily", label: t("timeframe.daily") },
              { id: "monthly", label: t("timeframe.monthly") },
              { id: "range", label: t("timeframe.range") },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setFilterMode(mode.id)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  filterMode === mode.id
                    ? "bg-lime-300 text-black shadow-lg"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {/* Filter Inputs */}
          <div className="flex items-center gap-3 bg-black/40 border border-white/10 rounded-xl px-4 py-3 shadow-inner min-w-[200px] justify-center">
            <CalendarIcon size={18} className="text-lime-300 shrink-0" />
            {filterMode === "daily" && (
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="bg-transparent border-none outline-none text-sm text-white font-bold cursor-pointer w-full"
                style={{ colorScheme: theme }}
              />
            )}
            {filterMode === "monthly" && (
              <input
                type="month"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="bg-transparent border-none outline-none text-sm text-white font-bold cursor-pointer w-full"
                style={{ colorScheme: theme }}
              />
            )}
            {filterMode === "range" && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-transparent border-none outline-none text-[10px] text-white font-bold cursor-pointer w-24"
                  style={{ colorScheme: theme }}
                />
                <span className="text-gray-600 text-xs">-</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-transparent border-none outline-none text-[10px] text-white font-bold cursor-pointer w-24"
                  style={{ colorScheme: theme }}
                />
              </div>
            )}
          </div>

          {/* Add Manual Session Button */}
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="hover:bg-lime-300 hover:text-black transition-all bg-lime-300/10 text-lime-300 px-5 py-3 rounded-xl flex items-center justify-center gap-2 text-xs font-bold border border-lime-300/20 whitespace-nowrap shadow-lg shadow-lime-300/5"
          >
            <Plus size={16} /> {t("pomodoro.add_session")}
          </button>
        </div>
      </div>

      {isSessionsLoading ? (
        <div className="w-full flex items-center justify-center py-20">
          <div className="animate-spin h-8 w-8 border-b-2 border-lime-300 rounded-full"></div>
        </div>
      ) : Object.keys(summaryByCategory).length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-500 bg-white/5 rounded-3xl border border-dashed border-white/10">
          <Timer size={64} className="mb-4 opacity-20" />
          <p className="text-xl font-medium">{t("pomodoro.empty_title")}</p>
          <p className="text-sm mb-6">{t("pomodoro.empty_desc")}</p>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="bg-lime-300 text-black hover:bg-lime-400 transition-all px-5 py-2.5 rounded-xl flex items-center gap-2 text-xs font-bold shadow-[0_0_20px_rgba(190,242,100,0.2)]"
          >
            <Plus size={16} /> {t("pomodoro.add_session")}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {Object.entries(summaryByCategory).map(([category, data]) => {
            const catColorClass = getCategoryColor(category);
            return (
              <div
                key={category}
                className="bg-white/[0.02] border border-white/5 rounded-3xl p-6 flex flex-col gap-4 shadow-xl shadow-black/20"
              >
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl border ${catColorClass}`}>
                      <Bookmark size={18} />
                    </div>
                    <h3 className="font-bold text-white tracking-tight">{category}</h3>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-lime-300 tracking-tighter">
                      {formatDuration(data.duration)}
                    </p>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                      {data.count} {t("pomodoro.sessions")}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 mt-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
                  {Object.entries(data.tasks).map(([title, taskData]) => (
                    <div
                      key={title}
                      className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors group"
                    >
                      <div className="flex flex-col gap-1 pr-4 flex-1 min-w-0">
                        <p className="text-sm font-bold text-gray-200 line-clamp-2 leading-snug">
                          {title}
                        </p>
                        <p className="text-[10px] text-lime-300/70 font-bold">
                          {taskData.count} {t("pomodoro.session_count")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold text-black bg-lime-300 px-3 py-1.5 rounded-full whitespace-nowrap shadow-[0_0_15px_rgba(190,242,100,0.3)]">
                          {formatDuration(taskData.duration)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(taskData)}
                          className="p-2 rounded-xl bg-white/5 text-gray-500 hover:text-white hover:bg-white/10 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-all"
                          title={t("pomodoro.edit_time")}
                        >
                          <Pencil size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Time Modal */}
      {editingTask && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-[#121212] border border-white/10 rounded-[2.5rem] w-full max-w-sm p-8 shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-black text-white flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-lime-300/10 text-lime-300 flex items-center justify-center">
                  <Clock size={20} />
                </div>
                {t("pomodoro.edit_time")}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="p-2 text-gray-500 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-8 flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-2">
                  {t("pomodoro.target")}
                </p>
                <p className="text-lg font-bold text-white leading-tight">
                  {editingTask.title}
                </p>
                <span className="inline-block mt-1 text-[10px] text-lime-300/80 font-bold">
                  {editingTask.category}
                </span>
              </div>
              {editingTask.sessionIds?.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleDeleteTask(editingTask.sessionIds)}
                  className="p-2.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 transition-all shrink-0"
                  title={t("pomodoro.delete_sessions")}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                  {t("pomodoro.hours")}
                </label>
                <input
                  type="number"
                  min="0"
                  value={editHours}
                  onChange={(e) => setEditHours(e.target.value)}
                  className="bg-white/5 border border-white/10 rounded-2xl p-4 text-2xl font-black text-white text-center focus:border-lime-300/50 outline-none transition-colors"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                  {t("pomodoro.minutes")}
                </label>
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={editMinutes}
                  onChange={(e) => setEditMinutes(e.target.value)}
                  className="bg-white/5 border border-white/10 rounded-2xl p-4 text-2xl font-black text-white text-center focus:border-lime-300/50 outline-none transition-colors"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="flex-1 py-4 rounded-2xl bg-white/5 text-white font-bold text-sm hover:bg-white/10 transition-all"
              >
                {t("action.cancel")}
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="flex-[2] py-4 rounded-2xl bg-lime-300 text-black font-bold text-sm hover:bg-lime-400 transition-all flex items-center justify-center gap-2 shadow-[0_10px_20px_rgba(190,242,100,0.2)]"
              >
                <Check size={18} /> {t("pomodoro.save_changes")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Manual Session Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <form
            onSubmit={handleSaveAddSession}
            className="bg-[#121212] border border-white/10 rounded-[2.5rem] w-full max-w-md p-8 shadow-2xl animate-in zoom-in-95 duration-300"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-black text-white flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-lime-300/10 text-lime-300 flex items-center justify-center">
                  <Plus size={20} />
                </div>
                {t("pomodoro.add_session")}
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 text-gray-500 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Mode Switcher: From Goal vs Custom */}
            <div className="flex bg-white/5 border border-white/10 rounded-xl p-1 mb-5">
              <button
                type="button"
                onClick={() => setAddInputMode("goal")}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                  addInputMode === "goal"
                    ? "bg-lime-300 text-black"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {t("pomodoro.select_goal")}
              </button>
              <button
                type="button"
                onClick={() => setAddInputMode("custom")}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                  addInputMode === "custom"
                    ? "bg-lime-300 text-black"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {t("pomodoro.custom_task")}
              </button>
            </div>

            {addInputMode === "goal" ? (
              <div className="mb-5">
                <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">
                  {t("pomodoro.target")}
                </label>
                {goals.length > 0 ? (
                  <select
                    value={selectedGoalId}
                    onChange={(e) => setSelectedGoalId(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-sm font-bold text-white focus:border-lime-300/50 outline-none"
                    style={{ colorScheme: theme }}
                  >
                    {goals.map((g) => (
                      <option key={g.id} value={g.id} className="bg-[#121212] text-white">
                        [{g.category || "Uncategorized"}] {g.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs text-gray-400 bg-white/5 rounded-2xl p-4 border border-white/10">
                    {t("goal.empty")}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-4 mb-5">
                <div>
                  <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">
                    {t("goal.title_label")}
                  </label>
                  <input
                    type="text"
                    placeholder={t("pomodoro.task_title_placeholder")}
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm font-bold text-white focus:border-lime-300/50 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">
                    {t("goal.category_label")}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCustomCategory(cat.name)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                          customCategory === cat.name
                            ? cat.color
                            : "bg-white/5 text-gray-400 border-white/10 hover:border-white/20"
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="mb-5">
              <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">
                {t("pomodoro.date")}
              </label>
              <input
                type="date"
                value={addDate}
                onChange={(e) => setAddDate(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm font-bold text-white focus:border-lime-300/50 outline-none"
                style={{ colorScheme: theme }}
              />
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                  {t("pomodoro.hours")}
                </label>
                <input
                  type="number"
                  min="0"
                  max="24"
                  value={addHours}
                  onChange={(e) => setAddHours(e.target.value)}
                  className="bg-white/5 border border-white/10 rounded-2xl p-3.5 text-xl font-black text-white text-center focus:border-lime-300/50 outline-none transition-colors"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                  {t("pomodoro.minutes")}
                </label>
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={addMinutes}
                  onChange={(e) => setAddMinutes(e.target.value)}
                  className="bg-white/5 border border-white/10 rounded-2xl p-3.5 text-xl font-black text-white text-center focus:border-lime-300/50 outline-none transition-colors"
                />
              </div>
            </div>

            {addError && (
              <p className="text-xs font-bold text-red-400 mb-4 text-center">{addError}</p>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="flex-1 py-4 rounded-2xl bg-white/5 text-white font-bold text-sm hover:bg-white/10 transition-all"
              >
                {t("action.cancel")}
              </button>
              <button
                type="submit"
                className="flex-[2] py-4 rounded-2xl bg-lime-300 text-black font-bold text-sm hover:bg-lime-400 transition-all flex items-center justify-center gap-2 shadow-[0_10px_20px_rgba(190,242,100,0.2)]"
              >
                <Check size={18} /> {t("action.save")}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
