import React, { useState } from "react";
import {
  Bookmark,
  CheckCircle2,
  Circle,
  Link2,
  Repeat,
  Timer,
} from "lucide-react";

export const HeroGoalPreview = ({ preview }) => {
  const [checkedIds, setCheckedIds] = useState(() =>
    preview.items.filter((item) => item.defaultDone).map((item) => item.id)
  );

  const toggleItem = (id) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Base 9/12 completed + interactive demo items (up to 100%)
  const completedCount = Math.min(12, 9 + checkedIds.length);
  const progressPercent = Math.round((completedCount / 12) * 100);
  const ringRadius = 20;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (progressPercent / 100) * ringCircumference;

  return (
    <div className="relative">
      {/* Subtle ambient glow behind preview */}
      <div className="absolute -inset-4 bg-gradient-to-tr from-lime-300/10 via-transparent to-lime-300/5 blur-2xl rounded-full pointer-events-none" />

      <div className="relative rounded-3xl bg-[#0d0d0f]/75 border border-white/10 hover:border-white/15 hover:shadow-[0_0_22px_-8px_rgba(255,255,255,0.04)] backdrop-blur-xl p-5 md:p-6 shadow-2xl transition-all duration-300">
        {/* Minimal Window Header */}
        <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-lime-300" />
            <span className="text-[11px] font-bold text-gray-400 tracking-wide">
              {preview.windowLabel}
            </span>
          </div>
          <span className="text-[10px] font-bold text-gray-500">
            {preview.interactiveHint}
          </span>
        </div>

        {/* Root Yearly Connected Goal Card with Radial Progress Ring */}
        <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap mb-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-amber-300/25 bg-amber-300/10 text-amber-200 text-[10px] font-bold">
                  <Bookmark size={9} fill="currentColor" />
                  {preview.category}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-lime-300/25 bg-lime-300/10 text-lime-300 text-[10px] font-bold">
                  <Link2 size={9} />
                  {preview.connectedBadge}
                </span>
              </div>

              <h3 className="text-base font-black text-white tracking-tight truncate">
                {preview.yearlyTitle}
              </h3>
              <p className="text-[11px] text-gray-400 font-semibold mt-0.5">
                {preview.progressLabel} •{" "}
                <span className="text-lime-300 font-bold tabular-nums">
                  {completedCount}/12
                </span>
              </p>
            </div>

            {/* Minimal Radial Progress Ring */}
            <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 48 48">
                <circle
                  cx="24"
                  cy="24"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  className="text-white/10"
                />
                <circle
                  cx="24"
                  cy="24"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="text-lime-300 transition-all duration-500 ease-out"
                />
              </svg>
              <span className="absolute text-[11px] font-black text-white tabular-nums">
                {progressPercent}%
              </span>
            </div>
          </div>

          <div className="mt-3.5 h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
            <div
              className="h-full rounded-full bg-lime-300 transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Connected Cascade Items (Monthly -> Weekly -> Daily Routine) with Subtle Dotted Vertical Rail */}
        <div className="relative mt-4 pl-6 space-y-2.5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[7px] top-3 bottom-3 w-px bg-lime-300/15"
          />
          {preview.items.map((item) => {
            const isDone = checkedIds.includes(item.id);
            const isRoutine = item.id === "routine";
            const itemPercent = isDone ? item.donePercent : item.pendingPercent;

            return (
              <div key={item.id} className="relative flex items-center">
                {/* Timeline Dot per Level */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-6 w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-colors ${
                    isDone
                      ? "border-lime-300/25 bg-[#0d0d0f]"
                      : "border-white/10 bg-[#0d0d0f]"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full transition-colors ${
                      isDone ? "bg-lime-300/45" : "bg-white/20"
                    }`}
                  />
                </span>

                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`w-full text-left flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 transition-all cursor-pointer ${
                    isDone
                      ? "bg-lime-300/5 border-lime-300/15"
                      : "bg-white/[0.03] border-white/10 hover:border-white/15 hover:bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`shrink-0 transition-colors ${
                        isDone ? "text-lime-300" : "text-gray-500"
                      }`}
                    >
                      {isDone ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-gray-500">
                          {item.level}
                        </span>
                        <span className="text-[10px] text-gray-600">•</span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-lime-300/80">
                          {isRoutine && <Repeat size={9} />}
                          {item.period}
                        </span>
                      </div>
                      <p
                        className={`text-xs sm:text-sm font-bold truncate mt-0.5 transition-colors ${
                          isDone ? "text-gray-400 line-through" : "text-white"
                        }`}
                      >
                        {item.title}
                      </p>
                    </div>
                  </div>

                  {itemPercent && (
                    <span
                      className={`shrink-0 text-[10px] font-black tabular-nums px-2 py-0.5 rounded-full border transition-colors ${
                        isDone
                          ? "bg-lime-300/15 text-lime-300 border-lime-300/25"
                          : "bg-white/5 text-gray-400 border-white/10"
                      }`}
                    >
                      {itemPercent}
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Minimal Floating Pomodoro Strip */}
        <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-lime-300/10 border border-lime-300/20 text-lime-300 flex items-center justify-center shrink-0">
              <Timer size={15} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                {preview.pomodoroLabel}
              </p>
              <p className="text-xs font-bold text-white truncate">
                {preview.items[2]?.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 px-3 py-1.5 rounded-xl bg-black/40 border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-lime-300 animate-pulse" />
            <span className="text-xs font-black text-lime-300 tabular-nums">
              {preview.pomodoroTime}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
