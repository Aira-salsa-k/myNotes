import React from "react";
import {
  BarChart3,
  Bell,
  Repeat,
  Target,
  Timer,
} from "lucide-react";

const HEATMAP_LEVELS = [
  1, 3, 4, 2, 4, 4, 3,
  2, 4, 4, 3, 1, 4, 4,
  4, 3, 4, 4, 2, 3, 4,
];

const HEATMAP_CLASS = {
  0: "bg-white/5 border-white/5",
  1: "bg-lime-500/20 border-lime-500/20",
  2: "bg-lime-500/40 border-lime-500/30",
  3: "bg-lime-500/70 border-lime-500/50",
  4: "bg-lime-400 border-lime-400",
};

const getLimeRecapPalette = (percent) => {
  if (percent >= 50) return { bar: "bg-lime-300", text: "text-lime-300" };
  if (percent >= 30) return { bar: "bg-lime-300/70", text: "text-lime-300/80" };
  if (percent >= 15) return { bar: "bg-lime-300/45", text: "text-lime-300/70" };
  return { bar: "bg-lime-300/25", text: "text-lime-300/60" };
};

const BENTO_CARD =
  "rounded-3xl bg-white/[0.02] border border-white/10 p-6 flex flex-col justify-between gap-6 hover:border-white/15 hover:shadow-[0_0_20px_-8px_rgba(255,255,255,0.04)] transition-all duration-300";

export const FeatureBento = ({ bento }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
      {/* 1. Measurable Goals (Wide Card: 4 cols — Sleek Neutral Gradient Aesthetic) */}
      <article className="rounded-3xl bg-gradient-to-br from-zinc-500/[0.07] via-white/[0.015] to-transparent border border-white/10 p-6 flex flex-col justify-between gap-6 hover:border-white/15 hover:shadow-[0_0_20px_-8px_rgba(255,255,255,0.04)] transition-all duration-300 md:col-span-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="max-w-md">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-lime-300">
              <Target size={12} /> {bento.goals.tag}
            </span>
            <h3 className="mt-2 text-lg font-black text-white tracking-tight">
              {bento.goals.title}
            </h3>
            <p className="mt-2 text-sm text-gray-400 leading-relaxed">
              {bento.goals.desc}
            </p>
          </div>
        </div>

        {/* Visual Micro-UI: Sidebar-Stats Inspired Measurable Goal Cards */}
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {bento.goals.timeframes.map((tf, idx) => (
              <span
                key={tf}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                  idx === 0
                    ? "bg-lime-300 text-black border-lime-300"
                    : "bg-white/5 text-gray-400 border-white/10"
                }`}
              >
                {tf}
              </span>
            ))}
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            {bento.goals.metrics.map((metric) => (
              <div
                key={metric.title}
                className="rounded-2xl bg-gradient-to-br from-zinc-500/[0.07] via-zinc-700/[0.03] to-transparent border border-white/10 hover:border-white/15 p-4 flex flex-col justify-between transition-colors duration-300"
              >
                <p className="text-[11px] font-bold text-gray-300 truncate">
                  {metric.title}
                </p>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-2xl font-black text-white tabular-nums tracking-tight">
                    {metric.percent}%
                  </span>
                  <span className="text-[10px] text-lime-300 font-bold">
                    {metric.percent === 100 ? "✓" : ""}
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      metric.percent === 100
                        ? "bg-lime-300 shadow-[0_0_8px_rgba(190,242,100,0.45)]"
                        : "bg-lime-300"
                    }`}
                    style={{ width: `${metric.percent}%` }}
                  />
                </div>
                <p className="text-[10px] text-gray-500 mt-2 font-medium">
                  {metric.sub}
                </p>
              </div>
            ))}
          </div>
        </div>
      </article>

      {/* 2. Pomodoro Timer (2 cols) */}
      <article className={`${BENTO_CARD} md:col-span-2`}>
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-lime-300">
            <Timer size={12} /> {bento.pomodoro.tag}
          </span>
          <h3 className="mt-2 text-lg font-black text-white tracking-tight">
            {bento.pomodoro.title}
          </h3>
          <p className="mt-2 text-sm text-gray-400 leading-relaxed">
            {bento.pomodoro.desc}
          </p>
        </div>

        {/* Visual Micro-UI: Minimal Pomodoro Widget */}
        <div className="rounded-2xl bg-black/40 border border-white/10 p-4 text-center space-y-2.5">
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white/5 border border-white/10 text-[10px] font-bold">
            <span className="px-2 py-0.5 rounded-md bg-lime-300 text-black">
              {bento.pomodoro.modeFocus}
            </span>
            <span className="px-2 py-0.5 text-gray-400">
              {bento.pomodoro.modeBreak}
            </span>
          </div>
          <p className="text-3xl font-black text-lime-300 tabular-nums tracking-tighter">
            25:00
          </p>
          <div className="h-1 w-full rounded-full bg-white/5 overflow-hidden">
            <div className="h-full w-2/3 rounded-full bg-lime-300" />
          </div>
        </div>
      </article>

      {/* 3. Daily Routine Heatmap (2 cols) */}
      <article className={`${BENTO_CARD} md:col-span-2`}>
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-lime-300">
            <Repeat size={12} /> {bento.routine.tag}
          </span>
          <h3 className="mt-2 text-lg font-black text-white tracking-tight">
            {bento.routine.title}
          </h3>
          <p className="mt-2 text-sm text-gray-400 leading-relaxed">
            {bento.routine.desc}
          </p>
        </div>

        {/* Visual Micro-UI: Monthly Consistency Grid */}
        <div className="rounded-2xl bg-black/40 border border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between text-[10px] font-bold">
            <span className="text-gray-400">{bento.routine.consistency}</span>
            <span className="text-lime-300 tabular-nums">
              {bento.routine.daysLabel} • 80%
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {HEATMAP_LEVELS.map((lvl, idx) => (
              <div
                key={idx}
                className={`aspect-square rounded-md border ${HEATMAP_CLASS[lvl]}`}
              />
            ))}
          </div>
        </div>
      </article>

      {/* 4. Smart Reminders (2 cols) */}
      <article className={`${BENTO_CARD} md:col-span-2`}>
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-lime-300">
            <Bell size={12} /> {bento.reminder.tag}
          </span>
          <h3 className="mt-2 text-lg font-black text-white tracking-tight">
            {bento.reminder.title}
          </h3>
          <p className="mt-2 text-sm text-gray-400 leading-relaxed">
            {bento.reminder.desc}
          </p>
        </div>

        {/* Visual Micro-UI: Notification Chips */}
        <div className="rounded-2xl bg-black/40 border border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-white/5 border border-white/10 px-3 py-2">
            <span className="text-xs font-bold text-white truncate">
              {bento.reminder.sampleTitle}
            </span>
            <span className="text-[10px] font-black text-lime-300 tabular-nums shrink-0">
              {bento.reminder.sampleTime}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {bento.reminder.chips.map((chip, idx) => (
              <span
                key={chip}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                  idx === 1
                    ? "bg-lime-300/15 text-lime-300 border-lime-300/30"
                    : "bg-white/5 text-gray-400 border-white/10"
                }`}
              >
                {chip}
              </span>
            ))}
          </div>
        </div>
      </article>

      {/* 5. Time Recap (2 cols) */}
      <article className={`${BENTO_CARD} md:col-span-2`}>
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-lime-300">
            <BarChart3 size={12} /> {bento.recap.tag}
          </span>
          <h3 className="mt-2 text-lg font-black text-white tracking-tight">
            {bento.recap.title}
          </h3>
          <p className="mt-2 text-sm text-gray-400 leading-relaxed">
            {bento.recap.desc}
          </p>
        </div>

        {/* Visual Micro-UI: Focus Distribution Bars (Lime Opacity by Percentage) */}
        <div className="rounded-2xl bg-black/40 border border-white/10 p-4 space-y-3">
          {bento.recap.bars.map((bar) => {
            const palette = getLimeRecapPalette(bar.percent);
            return (
              <div key={bar.label} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
                  <span className="text-gray-200">{bar.label}</span>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <span className="text-gray-400">{bar.hours}</span>
                    <span className={palette.text}>{bar.percent}%</span>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${palette.bar}`}
                    style={{ width: `${bar.percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </article>
    </div>
  );
};
