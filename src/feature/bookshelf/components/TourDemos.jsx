import React, { useEffect, useState } from "react";
import {
  Archive,
  Bookmark,
  CheckCircle,
  CheckCircle2,
  Circle,
  Clock,
  Edit2,
  GripVertical,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";

export const GoalDemoWidget = ({ language = "id" }) => {
  const [isDone, setIsDone] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);
  const [actionHint, setActionHint] = useState("");
  const isEn = language === "en";

  return (
    <div className="mt-4 rounded-2xl bg-black/40 border border-white/10 p-3.5 space-y-3">
      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-gray-500">
        <span>{isEn ? "Interactive Demo" : "Coba Langsung"}</span>
        <span className="text-lime-300">
          {isDone
            ? isEn
              ? "Completed ✓"
              : "Selesai ✓"
            : isEn
              ? "Tap icons below"
              : "Coba klik ikon di bawah"}
        </span>
      </div>

      {/* Replica of Real GoalCard */}
      <div
        onClick={() => setIsExpanded((prev) => !prev)}
        className={`goal-card-surface group relative border flex flex-col rounded-2xl px-4 pt-4 pb-3 cursor-pointer transition-all duration-300 select-none ${
          isDone
            ? isExpanded
              ? "bg-white/[0.07] backdrop-blur-xl border-white/20 opacity-100 grayscale-0 saturate-100"
              : "bg-black/40 backdrop-blur-xl border-white/5 opacity-40 grayscale saturate-0 hover:bg-white/[0.07] hover:border-white/20 hover:opacity-100 hover:grayscale-0 hover:saturate-100"
            : `bg-white/[0.035] backdrop-blur-xl border-white/10 hover:bg-white/[0.07] hover:border-white/20 ${
                isExpanded ? "bg-white/[0.07] border-white/20" : ""
              }`
        }`}
      >
        {/* Drag Handle */}
        {!isDone && (
          <div className="absolute top-2.5 right-2.5 opacity-40">
            <GripVertical size={14} className="text-gray-400" />
          </div>
        )}

        {/* Top-Left Category Badge */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold tracking-wide text-cyan-400 border-cyan-400/20 bg-cyan-400/10">
            <Bookmark size={10} fill="currentColor" />
            <span>Work</span>
          </div>
        </div>

        {/* Title & Description */}
        <div className="mt-7 flex flex-col gap-1">
          <h4
            className={`text-sm font-bold leading-snug text-white transition-colors ${
              isDone ? "line-through decoration-current/40" : ""
            }`}
          >
            {isEn ? "Finish quarterly design report" : "Selesaikan laporan desain"}
          </h4>
          <p className="text-xs text-gray-500 leading-relaxed">
            {isEn
              ? "Click the card to toggle actions, or tap the circle icon to complete."
              : "Klik kartu untuk buka/tutup aksi, atau klik lingkaran untuk selesaikan."}
          </p>
        </div>

        {/* Exact Bottom Action Bar */}
        <div
          className={`grid transition-[grid-template-rows] duration-300 ${
            isExpanded
              ? "grid-rows-[1fr]"
              : "grid-rows-[0fr] group-hover:grid-rows-[1fr]"
          }`}
        >
          <div className="overflow-hidden">
            <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold text-gray-500 truncate">
                {actionHint ||
                  (isDone
                    ? isEn
                      ? "Marked as done"
                      : "Ditandai selesai"
                    : isEn
                      ? "Card actions"
                      : "Aksi kartu")}
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActionHint(isEn ? "Edit goal details" : "Edit detail goal");
                  }}
                  title={isEn ? "Edit" : "Edit"}
                  className="p-2 rounded-xl bg-white/5 text-gray-400 hover:bg-lime-300/20 hover:text-lime-300 transition-all border border-white/5 cursor-pointer"
                >
                  <Edit2 size={14} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActionHint(
                      isEn ? "Starts Pomodoro timer" : "Mulai timer Pomodoro"
                    );
                  }}
                  title="Start Pomodoro"
                  className="p-2 rounded-xl bg-white/5 text-gray-400 hover:bg-lime-300/20 hover:text-lime-300 transition-all border border-white/5 cursor-pointer"
                >
                  <Clock size={14} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActionHint(isEn ? "Delete goal" : "Hapus goal");
                  }}
                  title={isEn ? "Delete" : "Hapus"}
                  className="p-2 rounded-xl bg-white/5 text-gray-400 hover:bg-red-500/20 hover:text-red-400 transition-all border border-white/5 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsDone((prev) => !prev);
                    setActionHint("");
                  }}
                  title={isEn ? "Mark complete" : "Tandai selesai"}
                  className={`p-2 rounded-xl transition-all border cursor-pointer ${
                    isDone
                      ? "bg-lime-300/20 text-lime-300 border-lime-300/30"
                      : "bg-white/5 text-gray-400 hover:bg-lime-300/20 hover:text-lime-300 border-white/5"
                  }`}
                >
                  {isDone ? <CheckCircle size={14} /> : <Circle size={14} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Completed Archive Indicator */}
      <div
        className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] font-semibold border transition-all duration-300 ${
          isDone
            ? "bg-lime-300/10 border-lime-300/25 text-lime-300"
            : "bg-white/[0.02] border-white/5 text-gray-500"
        }`}
      >
        <Archive size={13} className="shrink-0" />
        <span>
          {isDone
            ? isEn
              ? "Moved to Completed & Archive (tap check again to undo)"
              : "Pindah ke Selesai & Arsip (klik centang lagi untuk batalkan)"
            : isEn
              ? "Completed goals move cleanly to Completed & Archive"
              : "Goal selesai otomatis pindah rapi ke Selesai & Arsip"}
        </span>
      </div>
    </div>
  );
};

export const PomodoroDemoWidget = ({ language = "id" }) => {
  const [mode, setMode] = useState("focus"); // "focus" | "break"
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const isEn = language === "en";

  const totalSeconds = mode === "focus" ? 25 * 60 : 5 * 60;

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  const handleSwitchMode = (nextMode) => {
    setIsRunning(false);
    setMode(nextMode);
    setSecondsLeft(nextMode === "focus" ? 25 * 60 : 5 * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(totalSeconds);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const elapsedPercent = Math.min(
    100,
    Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100)
  );

  return (
    <div className="mt-4 rounded-2xl bg-black/40 border border-white/10 p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white/5 border border-white/10 text-[10px] font-bold">
          <button
            type="button"
            onClick={() => handleSwitchMode("focus")}
            className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
              mode === "focus"
                ? "bg-lime-300 text-black"
                : "text-gray-400 hover:text-white"
            }`}
          >
            {isEn ? "Focus 25m" : "Fokus 25m"}
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode("break")}
            className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
              mode === "break"
                ? "bg-lime-300 text-black"
                : "text-gray-400 hover:text-white"
            }`}
          >
            {isEn ? "Break 5m" : "Istirahat 5m"}
          </button>
        </div>

        <span className="text-[10px] font-bold text-gray-500">
          {isRunning
            ? isEn
              ? "Tracking..."
              : "Mencatat waktu..."
            : isEn
              ? "Try pressing Play"
              : "Coba tekan Mulai"}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-3xl font-black text-lime-300 tabular-nums tracking-tight leading-none">
            {mins}:{secs}
          </p>
          <p className="text-[11px] text-gray-400 mt-1">
            {mode === "focus"
              ? isEn
                ? "Focus session • logged to Time Recap"
                : "Sesi fokus • durasi tercatat ke Rekapan"
              : isEn
                ? "Short break • prevents overwork"
                : "Jeda singkat • cegah overwork"}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsRunning((prev) => !prev)}
            className="h-9 px-3.5 rounded-xl bg-lime-300 hover:bg-lime-400 text-black text-xs font-black inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {isRunning ? <Pause size={13} /> : <Play size={13} />}
            <span>
              {isRunning
                ? isEn
                  ? "Pause"
                  : "Jeda"
                : isEn
                  ? "Play"
                  : "Mulai"}
            </span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset demo timer"
            className="h-9 w-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
        <div
          className="h-full rounded-full bg-lime-300 transition-all duration-500"
          style={{ width: `${Math.max(elapsedPercent, isRunning ? 6 : 0)}%` }}
        />
      </div>
    </div>
  );
};

export const RoutineDemoWidget = ({ language = "id" }) => {
  const isEn = language === "en";
  const [items, setItems] = useState(() => [
    {
      id: "r1",
      title: isEn ? "Read 15 minutes" : "Baca buku 15 menit",
      done: true,
    },
    {
      id: "r2",
      title: isEn ? "Morning stretch" : "Olahraga ringan",
      done: false,
    },
  ]);
  const [newTitle, setNewTitle] = useState("");

  const doneCount = items.filter((item) => item.done).length;
  const percent =
    items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    setItems((prev) => [
      ...prev,
      { id: `demo-${Date.now()}`, title: trimmed, done: false },
    ]);
    setNewTitle("");
  };

  const handleToggle = (id) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      )
    );
  };

  return (
    <div className="mt-4 rounded-2xl bg-black/40 border border-white/10 p-3.5 space-y-3">
      {/* Live Progress Header */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <span className="text-gray-400">
            {isEn ? "Today's Progress" : "Progres Hari Ini"}
          </span>
          <span className="text-lime-300 tabular-nums">
            {doneCount}/{items.length} • {percent}%
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
          <div
            className="h-full rounded-full bg-lime-300 transition-all duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {/* Add New Routine Input */}
      <form onSubmit={handleAdd} className="flex items-center gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder={
            isEn ? "Add new routine..." : "Tambah rutinitas baru..."
          }
          className="flex-1 min-w-0 bg-white/5 border border-white/10 focus:border-lime-300/40 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 outline-none"
        />
        <button
          type="submit"
          aria-label={isEn ? "Add routine" : "Tambah rutinitas"}
          className="h-8 px-3 rounded-xl bg-lime-300 hover:bg-lime-400 text-black text-xs font-black inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
        >
          <Plus size={13} />
          <span>{isEn ? "Add" : "Tambah"}</span>
        </button>
      </form>

      {/* Checkable Routine Items */}
      <div className="space-y-1.5 max-h-32 overflow-y-auto custom-scrollbar pr-0.5">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleToggle(item.id)}
            className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
              item.done
                ? "bg-lime-300/10 border-lime-300/25 text-lime-200"
                : "bg-white/[0.03] border-white/10 text-gray-200 hover:border-white/20"
            }`}
          >
            <span
              className={`text-xs font-bold truncate ${
                item.done ? "line-through opacity-75" : ""
              }`}
            >
              {item.title}
            </span>
            <span
              className={`shrink-0 ${
                item.done ? "text-lime-300" : "text-gray-500"
              }`}
            >
              {item.done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
