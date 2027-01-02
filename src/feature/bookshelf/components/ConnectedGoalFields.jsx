import React, { useMemo } from "react";
import {
  Target,
  Calendar,
  LayoutGrid,
  ListTodo,
  Repeat,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { TIMEFRAME_PERIODS, UNASSIGNED_PERIOD } from "../stores/useGoalStore";
import { useLanguageStore } from "../stores/useLanguageStore";
import { MONTH_KEYS, resolveMonthsByScope } from "../utils/goalPeriodUtils";

const StepToggleCard = ({
  icon,
  title,
  enabled,
  onToggle,
  required = false,
  isLast = false,
  badgeText,
  error,
  children,
}) => {
  return (
    <div className="flex items-stretch gap-2.5 sm:gap-3">
      {/* Left Stepper Rail (Outside Card — Never Bleeds Behind Inputs) */}
      <div className="flex flex-col items-center shrink-0 pt-0.5">
        <div
          className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors ${
            enabled
              ? "bg-lime-300/15 border-lime-300/30 text-lime-300"
              : "bg-white/5 border-white/10 text-gray-500"
          }`}
        >
          {icon}
        </div>
        {!isLast && (
          <div
            className={`w-px flex-1 my-1.5 transition-colors ${
              enabled ? "bg-lime-300/25" : "bg-white/10"
            }`}
          />
        )}
      </div>

      {/* Right Step Card */}
      <div
        className={`flex-1 min-w-0 rounded-2xl border p-3.5 sm:p-4 lg:p-5 mb-3 lg:mb-4 transition-all ${
          enabled
            ? "bg-white/[0.03] border-white/10"
            : "bg-white/[0.01] border-white/5"
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span
              className={`text-sm sm:text-xs lg:text-sm font-bold tracking-tight ${
                enabled ? "text-white" : "text-gray-500"
              }`}
            >
              {title}
            </span>
            {badgeText && enabled && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-lime-300/10 text-lime-300 border border-lime-300/20 whitespace-nowrap">
                {badgeText}
              </span>
            )}
          </div>

          {!required && (
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={() => onToggle(!enabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${
                enabled
                  ? "bg-lime-300"
                  : "bg-white/10 border border-white/10"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full shadow-sm transition-transform duration-200 ${
                  enabled
                    ? "translate-x-5 bg-black"
                    : "translate-x-0 bg-gray-400"
                }`}
              />
            </button>
          )}
        </div>

        {enabled && <div className="mt-3.5 space-y-3 lg:mt-4 lg:space-y-4">{children}</div>}
        {error && (
          <p className="mt-2 text-xs sm:text-[11px] font-semibold text-red-400">{error}</p>
        )}
      </div>
    </div>
  );
};

export const ConnectedGoalFields = ({ data, onChange, fieldErrors = {} }) => {
  const { t, language } = useLanguageStore();

  const updateField = (patch) => {
    onChange({ ...data, ...patch });
  };

  const updateNested = (section, patch) => {
    onChange({
      ...data,
      [section]: {
        ...data[section],
        ...patch,
      },
    });
  };

  const toggleCustomMonth = (monthKey) => {
    const current = data.monthly.months || [];
    const exists = current.includes(monthKey);
    const next = exists
      ? current.filter((m) => m !== monthKey)
      : MONTH_KEYS.filter((m) => m === monthKey || current.includes(m));
    updateNested("monthly", { months: next });
  };

  const resolvedMonths = useMemo(
    () =>
      resolveMonthsByScope(
        data.monthly.scope,
        data.monthly.months,
        data.targetYear
      ),
    [data.monthly.scope, data.monthly.months, data.targetYear]
  );

  const weeklyColumns = [UNASSIGNED_PERIOD, ...TIMEFRAME_PERIODS.Weekly];
  const dailyColumns = [...TIMEFRAME_PERIODS.Daily, UNASSIGNED_PERIOD];

  const getPeriodLabel = (col) => {
    if (col === UNASSIGNED_PERIOD) return "Inbox";
    const map = {
      pagi: "morning",
      siang: "afternoon",
      sore: "evening",
      malam: "night",
      senin: "monday",
      selasa: "tuesday",
      rabu: "wednesday",
      kamis: "thursday",
      jumat: "friday",
      sabtu: "saturday",
      minggu: "sunday",
    };
    const key = map[col.toLowerCase()];
    return key ? t(`period.${key}`) : col;
  };

  const inputClass =
    "w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 lg:px-4 lg:py-3 text-base sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-lime-300/40 transition-all";

  // Option chips: 40px+ touch targets on phones, compact on desktop
  const chipBase =
    "rounded-xl border font-bold transition-all text-xs sm:text-[11px] lg:text-xs min-h-10 sm:min-h-0 lg:min-h-10";
  const subLabelClass =
    "text-[11px] sm:text-[10px] lg:text-[11px] font-bold text-gray-500 uppercase tracking-[0.08em] mb-2 sm:mb-1.5";

  return (
    // Di desktop kedua bagian ini menjadi sel grid terpisah milik GoalForm
    <div className="space-y-4 lg:contents">
      <div className="space-y-4">
        <p className="text-[13px] sm:text-xs text-gray-400 leading-relaxed bg-lime-300/10 border border-lime-300/20 rounded-2xl px-3.5 py-3">
          {t("goal.mode_connected_desc")}
        </p>

        {/* Target Year Selector */}
        <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-2xl px-4 py-2.5">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-[0.08em]">
            {t("goal.target_year")}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                updateField({ targetYear: Math.max(2020, data.targetYear - 1) })
              }
              className="p-2 sm:p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/10 transition-colors"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="px-3.5 py-1.5 sm:py-1 rounded-lg bg-lime-300/10 border border-lime-300/20 text-lime-300 text-sm sm:text-xs font-black tabular-nums min-w-[64px] text-center">
              {data.targetYear}
            </span>
            <button
              type="button"
              onClick={() =>
                updateField({ targetYear: Math.min(2100, data.targetYear + 1) })
              }
              className="p-2 sm:p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/10 transition-colors"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

      </div>

      {/* Connected Cascade Stepper */}
      <div className="pt-1 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:pt-0">
        {/* 1. Yearly Root Goal */}
        <StepToggleCard
          icon={<Target size={15} />}
          title={t("goal.yearly_step")}
          enabled={true}
          required={true}
          badgeText={`${data.targetYear}`}
          error={fieldErrors["yearlyTitle"]}
        >
          <input
            type="text"
            placeholder={t("goal.yearly_placeholder")}
            value={data.yearlyTitle}
            maxLength={200}
            onChange={(e) => updateField({ yearlyTitle: e.target.value })}
            className={inputClass}
          />
          <textarea
            rows={2}
            placeholder={t("goal.desc_placeholder")}
            value={data.description}
            maxLength={2000}
            onChange={(e) => updateField({ description: e.target.value })}
            className={`${inputClass} leading-relaxed resize-none`}
          />
        </StepToggleCard>

        {/* 2. Monthly Breakdown */}
        <StepToggleCard
          icon={<Calendar size={15} />}
          title={t("goal.monthly_step")}
          enabled={data.monthly.enabled}
          onToggle={(enabled) => updateNested("monthly", { enabled })}
          badgeText={
            language === "en"
              ? `${resolvedMonths.length} mo`
              : `${resolvedMonths.length} bln`
          }
          error={
            fieldErrors["monthly.title"] ||
            fieldErrors["monthly.months"] ||
            fieldErrors["monthly.enabled"]
          }
        >
          <input
            type="text"
            placeholder={t("goal.monthly_placeholder")}
            value={data.monthly.title}
            maxLength={200}
            onChange={(e) =>
              updateNested("monthly", { title: e.target.value })
            }
            className={inputClass}
          />

          <div className="grid grid-cols-3 gap-1.5 lg:gap-2">
            {[
              { id: "all", label: t("goal.month_scope_all") },
              { id: "remaining", label: t("goal.month_scope_remaining") },
              { id: "custom", label: t("goal.month_scope_custom") },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateNested("monthly", { scope: opt.id })}
                className={`${chipBase} px-2 py-2 text-center leading-tight ${
                  data.monthly.scope === opt.id
                    ? "bg-lime-300/15 text-lime-300 border-lime-300/30"
                    : "bg-white/5 text-gray-400 border-white/10 hover:border-white/20"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {data.monthly.scope === "custom" && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 lg:gap-2 pt-1">
              {MONTH_KEYS.map((m) => {
                const selected = data.monthly.months?.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleCustomMonth(m)}
                    className={`${chipBase} py-1.5 ${
                      selected
                        ? "bg-lime-300 text-black border-lime-300"
                        : "bg-white/5 text-gray-400 border-white/10 hover:border-white/20"
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          )}
        </StepToggleCard>

        {/* 3. Weekly Breakdown */}
        <StepToggleCard
          icon={<LayoutGrid size={15} />}
          title={t("goal.weekly_step")}
          enabled={data.weekly.enabled}
          onToggle={(enabled) => updateNested("weekly", { enabled })}
          badgeText={language === "en" ? "Every week" : "Tiap minggu"}
          error={fieldErrors["weekly.title"]}
        >
          <input
            type="text"
            placeholder={t("goal.weekly_placeholder")}
            value={data.weekly.title}
            maxLength={200}
            onChange={(e) =>
              updateNested("weekly", { title: e.target.value })
            }
            className={inputClass}
          />
          <div>
            <p className={subLabelClass}>
              {t("goal.weekly_column")}
            </p>
            <div className="grid grid-cols-4 sm:flex sm:flex-wrap gap-1.5 lg:grid lg:grid-cols-8">
              {weeklyColumns.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => updateNested("weekly", { period: col })}
                  className={`${chipBase} px-2.5 py-1.5 lg:px-1 ${
                    data.weekly.period === col
                      ? "bg-lime-300/15 text-lime-300 border-lime-300/30"
                      : "bg-white/5 text-gray-400 border-white/10 hover:border-white/20"
                  }`}
                >
                  {getPeriodLabel(col)}
                </button>
              ))}
            </div>
          </div>
        </StepToggleCard>

        {/* 4. Optional Daily Planner */}
        <StepToggleCard
          icon={<ListTodo size={15} />}
          title={t("goal.daily_step")}
          enabled={data.daily.enabled}
          onToggle={(enabled) => updateNested("daily", { enabled })}
          badgeText={language === "en" ? "Every day" : "Tiap hari"}
          error={fieldErrors["daily.title"]}
        >
          <input
            type="text"
            placeholder={t("goal.daily_placeholder")}
            value={data.daily.title}
            maxLength={200}
            onChange={(e) => updateNested("daily", { title: e.target.value })}
            className={inputClass}
          />
          <div>
            <p className={subLabelClass}>
              {t("goal.daily_column")}
            </p>
            <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-1.5 lg:grid lg:grid-cols-5">
              {dailyColumns.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => updateNested("daily", { period: col })}
                  className={`${chipBase} px-2.5 py-1.5 lg:px-1 ${
                    data.daily.period === col
                      ? "bg-lime-300/15 text-lime-300 border-lime-300/30"
                      : "bg-white/5 text-gray-400 border-white/10 hover:border-white/20"
                  }`}
                >
                  {getPeriodLabel(col)}
                </button>
              ))}
            </div>
          </div>
        </StepToggleCard>

        {/* 5. Linked Daily Routine Tracker */}
        <StepToggleCard
          icon={<Repeat size={15} />}
          title={t("goal.routine_step")}
          enabled={data.routine.enabled}
          onToggle={(enabled) => updateNested("routine", { enabled })}
          isLast={true}
          badgeText="Routine"
          error={fieldErrors["routine.title"]}
        >
          <input
            type="text"
            placeholder={t("goal.routine_placeholder")}
            value={data.routine.title}
            maxLength={200}
            onChange={(e) =>
              updateNested("routine", { title: e.target.value })
            }
            className={inputClass}
          />
        </StepToggleCard>
      </div>
    </div>
  );
};
