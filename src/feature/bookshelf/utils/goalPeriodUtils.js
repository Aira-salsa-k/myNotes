import { TIMEFRAME_PERIODS } from "../stores/goal/goalConstants.js";

export const MONTH_KEYS = TIMEFRAME_PERIODS.Monthly;

/**
 * Formats a Date or YYYY-MM-DD string into local YYYY-MM-DD.
 * @param {Date | string} [dateInput]
 * @returns {string}
 */
export const toDateKey = (dateInput = new Date()) => {
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    return dateInput;
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  const y = valid.getFullYear();
  const m = String(valid.getMonth() + 1).padStart(2, "0");
  const day = String(valid.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

/**
 * Parses a YYYY-MM-DD string into a local Date at noon to avoid DST boundary issues.
 * @param {string} dateKey
 * @returns {Date}
 */
export const parseDateKey = (dateKey) => {
  if (typeof dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    const [y, m, d] = dateKey.split("-").map(Number);
    return new Date(y, m - 1, d, 12, 0, 0);
  }
  const fallback = new Date(dateKey);
  return Number.isNaN(fallback.getTime()) ? new Date() : fallback;
};

/**
 * Adds or subtracts days from a YYYY-MM-DD key.
 * @param {string} dateKey
 * @param {number} deltaDays
 * @returns {string}
 */
export const addDaysToDateKey = (dateKey, deltaDays) => {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return toDateKey(date);
};

/**
 * Returns the Monday YYYY-MM-DD key for the week containing dateInput.
 * @param {Date | string} [dateInput]
 * @returns {string}
 */
export const getStartOfWeekMondayKey = (dateInput = new Date()) => {
  const date =
    typeof dateInput === "string" ? parseDateKey(dateInput) : new Date(dateInput);
  const dayOfWeek = date.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  date.setDate(date.getDate() + diffToMonday);
  return toDateKey(date);
};

/**
 * Computes ISO-8601 week metadata ({ year, week, key, startDateKey, endDateKey }).
 * @param {Date | string} [dateInput]
 */
export const getIsoWeekInfo = (dateInput = new Date()) => {
  const mondayKey = getStartOfWeekMondayKey(dateInput);
  const monday = parseDateKey(mondayKey);

  // Thursday of the current week determines ISO week-year
  const thursday = new Date(monday);
  thursday.setDate(monday.getDate() + 3);
  const isoYear = thursday.getFullYear();

  const firstThursday = new Date(isoYear, 0, 4, 12, 0, 0);
  const firstMondayKey = getStartOfWeekMondayKey(firstThursday);
  const firstMonday = parseDateKey(firstMondayKey);

  const diffMs = monday.getTime() - firstMonday.getTime();
  const week = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000)) + 1;
  const paddedWeek = String(Math.max(1, week)).padStart(2, "0");

  return {
    year: isoYear,
    week: Math.max(1, week),
    key: `${isoYear}-W${paddedWeek}`,
    startDateKey: mondayKey,
    endDateKey: addDaysToDateKey(mondayKey, 6),
  };
};

/**
 * Formats a week range label for the Weekly Kanban navigator.
 * @param {string} weekStartKey
 * @param {"id" | "en"} [language]
 * @returns {string}
 */
export const formatWeekRangeLabel = (weekStartKey, language = "id") => {
  const info = getIsoWeekInfo(weekStartKey);
  const start = parseDateKey(info.startDateKey);
  const end = parseDateKey(info.endDateKey);
  const locale = language === "en" ? "en-US" : "id-ID";

  const sameMonth = start.getMonth() === end.getMonth();
  const startStr = start.toLocaleDateString(locale, {
    day: "numeric",
    ...(sameMonth ? {} : { month: "short" }),
  });
  const endStr = end.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const prefix = language === "en" ? `W${info.week}` : `Mgg ${info.week}`;
  return `${prefix} • ${startStr} – ${endStr}`;
};

/**
 * Formats a daily date label for the Daily Kanban navigator.
 * @param {string} dateKey
 * @param {"id" | "en"} [language]
 * @returns {string}
 */
export const formatDailyDateLabel = (dateKey, language = "id") => {
  const date = parseDateKey(dateKey);
  const locale = language === "en" ? "en-US" : "id-ID";
  return date.toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/**
 * Resolves ordered list of month keys ("Jan".."Dec") based on scope.
 * @param {"all" | "remaining" | "custom"} scope
 * "remaining" is always the current month through December.
 * @param {string[]} customMonths
 * @returns {string[]}
 */
export const resolveMonthsByScope = (scope, customMonths = []) => {
  if (scope === "all") {
    return [...MONTH_KEYS];
  }
  if (scope === "remaining") {
    // Always "this month – December", whatever the target year
    return MONTH_KEYS.slice(new Date().getMonth());
  }
  const selectedSet = new Set(customMonths);
  return MONTH_KEYS.filter((m) => selectedSet.has(m));
};

/**
 * Determines whether a goal is complete for the active period context.
 * Standalone, Yearly, and Monthly goals use `goal.isComplete`.
 * Recurring Weekly/Daily connected goals check `goal.completedPeriods`.
 * @param {object} goal
 * @param {{ activeWeekKey?: string, activeDateKey?: string }} [context]
 * @returns {boolean}
 */
export const isGoalCompletedForContext = (goal, context = {}) => {
  if (!goal) return false;
  if (goal.recurrence === "weekly" && context.activeWeekKey) {
    return (
      Boolean(goal.isComplete) ||
      (Array.isArray(goal.completedPeriods) &&
        goal.completedPeriods.includes(context.activeWeekKey))
    );
  }
  if (goal.recurrence === "daily" && context.activeDateKey) {
    return (
      Boolean(goal.isComplete) ||
      (Array.isArray(goal.completedPeriods) &&
        goal.completedPeriods.includes(context.activeDateKey))
    );
  }
  return Boolean(goal.isComplete);
};

/**
 * Jumlah hari dan minggu dari bulan pertama sampai bulan terakhir rangkaian,
 * atau setahun penuh kalau tidak ada target bulanan.
 */
const getChainSpan = (year, monthlyGoals) => {
  const indexes = monthlyGoals
    .map((g) => MONTH_KEYS.indexOf(g.period))
    .filter((index) => index >= 0);
  const first = indexes.length > 0 ? Math.min(...indexes) : 0;
  const last = indexes.length > 0 ? Math.max(...indexes) : 11;
  const end = new Date(year, last + 1, 0, 12);
  let days = 0;
  let weeks = 0;
  for (const day = new Date(year, first, 1, 12); day <= end; day.setDate(day.getDate() + 1)) {
    days += 1;
    // Seperti aturan ISO, sebuah minggu dimiliki oleh hari Kamisnya
    if (day.getDay() === 4) weeks += 1;
  }
  return { days, weeks };
};

/** { done, total } untuk kartu mingguan/harian sebuah rangkaian; null kalau tidak ada. */
const countRecurring = (chainGoals, level, year, periodTotal) => {
  const list = chainGoals.filter((g) => g.level === level);
  if (list.length === 0) return null;
  let done = 0;
  let total = 0;
  list.forEach((g) => {
    if (g.recurrence === level) {
      // Kuncinya "2027-W51" atau "2027-12-22"
      done += (g.completedPeriods || []).filter((key) => key.startsWith(`${year}-`)).length;
      total += periodTotal;
    } else {
      done += g.isComplete ? 1 : 0;
      total += 1;
    }
  });
  // Centang di luar rentang bulan rangkaian tetap dihitung
  return { done, total: Math.max(done, total) };
};

/**
 * Computes aggregate progress across a connected goal chain.
 * Note: Reaching 100% on monthly sub-goals displays 100% progress without force-completing the Yearly card.
 * @param {object} params
 * @param {string} params.chainId
 * @param {Array<object>} params.goals
 * @param {Array<object>} params.routines
 * @param {Array<object>} params.routineLogs
 * @returns {object | null}
 */
export const computeChainProgress = ({
  chainId,
  goals = [],
  routines = [],
  routineLogs = [],
}) => {
  if (!chainId) return null;

  const chainGoals = goals.filter((g) => g.chainId === chainId);
  const rootGoal =
    chainGoals.find((g) => g.level === "yearly") ||
    chainGoals.find((g) => g.id === g.rootGoalId) ||
    null;

  const monthlyGoals = chainGoals.filter((g) => g.level === "monthly");
  const monthlyTotal = monthlyGoals.length;
  const monthlyCompleted = monthlyGoals.filter((g) => g.isComplete).length;
  const monthlyPercent =
    monthlyTotal > 0 ? Math.round((monthlyCompleted / monthlyTotal) * 100) : null;

  const year =
    rootGoal?.targetYear || chainGoals[0]?.targetYear || new Date().getFullYear();
  const span = getChainSpan(year, monthlyGoals);
  const weekly = countRecurring(chainGoals, "weekly", year, span.weeks);
  const daily = countRecurring(chainGoals, "daily", year, span.days);

  const linkedRoutine =
    routines.find((r) => r.chainId === chainId) ||
    (rootGoal?.linkedRoutineId
      ? routines.find((r) => r.id === rootGoal.linkedRoutineId)
      : null);

  const now = new Date();
  let routineMonthDone = 0;
  if (linkedRoutine) {
    const ymPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const logsForRoutine = routineLogs.filter(
      (log) => log.routineId === linkedRoutine.id
    );
    routineMonthDone = logsForRoutine.filter(
      (log) => typeof log.date === "string" && log.date.startsWith(ymPrefix)
    ).length;
  }

  return {
    chainId,
    rootGoal,
    monthlyTotal,
    monthlyCompleted,
    monthlyPercent,
    weekly,
    daily,
    linkedRoutine: linkedRoutine
      ? {
          id: linkedRoutine.id,
          title: linkedRoutine.title,
          monthDone: routineMonthDone,
          monthTotal: new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(),
        }
      : null,
  };
};

/**
 * Reconstructs ConnectedGoalFields form state from an existing connected chain.
 * @param {object} params
 * @param {string} params.chainId
 * @param {Array<object>} params.goals
 * @param {Array<object>} params.routines
 * @param {object} [params.fallbackGoal]
 * @param {number} [params.defaultYear]
 * @param {string} [params.defaultCategory]
 */
export const buildConnectedDataFromChain = ({
  chainId,
  goals = [],
  routines = [],
  fallbackGoal = null,
  defaultYear = new Date().getFullYear(),
  defaultCategory = "Work",
}) => {
  const chainGoals = chainId ? goals.filter((g) => g.chainId === chainId) : [];
  const yearlyGoal = chainGoals.find((g) => g.level === "yearly") || null;
  const monthlyGoals = chainGoals.filter((g) => g.level === "monthly");
  const weeklyGoal = chainGoals.find((g) => g.level === "weekly") || null;
  const dailyGoal = chainGoals.find((g) => g.level === "daily") || null;

  const linkedRoutine =
    (chainId && routines.find((r) => r.chainId === chainId)) ||
    (yearlyGoal?.linkedRoutineId
      ? routines.find((r) => r.id === yearlyGoal.linkedRoutineId)
      : null) ||
    null;

  const targetYear =
    yearlyGoal?.targetYear ||
    fallbackGoal?.targetYear ||
    monthlyGoals[0]?.targetYear ||
    defaultYear;

  const category =
    yearlyGoal?.category ||
    fallbackGoal?.category ||
    monthlyGoals[0]?.category ||
    defaultCategory;

  // Determine most common monthly title as the shared template title
  let monthlyTemplateTitle = "";
  if (monthlyGoals.length > 0) {
    const counts = new Map();
    monthlyGoals.forEach((g) => {
      const t = (g.title || "").trim();
      if (t) counts.set(t, (counts.get(t) || 0) + 1);
    });
    let bestCount = -1;
    counts.forEach((count, title) => {
      if (count > bestCount) {
        bestCount = count;
        monthlyTemplateTitle = title;
      }
    });
  }

  const existingMonthsOrdered = MONTH_KEYS.filter((m) =>
    monthlyGoals.some((g) => g.period === m)
  );
  const remainingMonths = resolveMonthsByScope("remaining", [], targetYear);
  const isAllMonths = existingMonthsOrdered.length === MONTH_KEYS.length;
  const isRemainingMonths =
    !isAllMonths &&
    existingMonthsOrdered.length === remainingMonths.length &&
    existingMonthsOrdered.every((m, idx) => m === remainingMonths[idx]);

  const resolvedScope =
    monthlyGoals.length === 0
      ? "all"
      : isAllMonths
        ? "all"
        : isRemainingMonths
          ? "remaining"
          : "custom";

  return {
    mode: "connected",
    category,
    targetYear,
    description: yearlyGoal?.description || fallbackGoal?.description || "",
    yearlyTitle:
      yearlyGoal?.title ||
      fallbackGoal?.rootGoalTitle ||
      fallbackGoal?.title ||
      "",
    monthly: {
      enabled: monthlyGoals.length > 0,
      title: monthlyTemplateTitle,
      initialTemplateTitle: monthlyTemplateTitle,
      scope: resolvedScope,
      months:
        existingMonthsOrdered.length > 0
          ? existingMonthsOrdered
          : [...MONTH_KEYS],
    },
    weekly: {
      enabled: Boolean(weeklyGoal),
      title: weeklyGoal?.title || "",
      period: weeklyGoal?.period || "Unassigned",
    },
    daily: {
      enabled: Boolean(dailyGoal),
      title: dailyGoal?.title || "",
      period: dailyGoal?.period || "Malam",
    },
    routine: {
      enabled: Boolean(linkedRoutine),
      title: linkedRoutine?.title || "",
    },
    reminder: yearlyGoal?.reminder || fallbackGoal?.reminder || undefined,
  };
};

