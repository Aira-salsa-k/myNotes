import { toLocalDateString } from "../stores/pomodoro/pomodoroUtils";

export const DEFAULT_REMINDER = {
  enabled: false,
  type: "date",
  date: "",
  days: [],
  time: "09:00",
};

export const isReminderValid = (reminder) => {
  if (!reminder?.enabled) return true;
  if (!reminder.time) return false;
  if (reminder.type === "date") return Boolean(reminder.date);
  if (reminder.type === "days") return reminder.days?.length > 0;
  return true;
};

export const matchesDate = (reminder, now) => {
  switch (reminder.type) {
    case "date":
      return reminder.date === toLocalDateString(now);
    case "days":
      return Boolean(reminder.days?.includes(now.getDay()));
    case "weekend":
      return now.getDay() === 0 || now.getDay() === 6;
    case "monthEnd": {
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      return tomorrow.getDate() === 1;
    }
    default:
      return false;
  }
};

// Jatuh tempo jika hari ini cocok dan jamnya sudah lewat
export const isReminderDue = (reminder, now = new Date()) => {
  if (!reminder?.enabled || !reminder.time || !matchesDate(reminder, now)) return false;
  const [hours, minutes] = reminder.time.split(":").map(Number);
  return now.getHours() * 60 + now.getMinutes() >= hours * 60 + minutes;
};

export const isNotificationSupported = () =>
  typeof window !== "undefined" && "Notification" in window;

export const requestNotificationPermission = async () => {
  if (!isNotificationSupported()) return "unsupported";
  if (Notification.permission !== "default") return Notification.permission;
  return Notification.requestPermission();
};

export const showNotification = async (title, options) => {
  // Chrome Android hanya mengizinkan notifikasi lewat service worker
  if ("serviceWorker" in navigator) {
    await navigator.serviceWorker.register("/sw.js");
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(title, options);
    return;
  }
  new Notification(title, options);
};

/**
 * Next time this reminder fires, as a Date (or null when disabled/invalid).
 * One-off "date" reminders return their exact time even if it already passed,
 * so the UI can show them as overdue; recurring ones return the next future
 * occurrence.
 */
export const getNextReminderAt = (reminder, now = new Date()) => {
  if (!reminder?.enabled || !reminder.time) return null;
  const [hours, minutes] = reminder.time.split(":").map(Number);

  if (reminder.type === "date") {
    if (!reminder.date) return null;
    const [y, m, d] = reminder.date.split("-").map(Number);
    return new Date(y, m - 1, d, hours, minutes);
  }

  for (let i = 0; i <= 400; i += 1) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + i,
      hours,
      minutes
    );
    if (candidate >= now && matchesDate(reminder, candidate)) return candidate;
  }
  return null;
};

/** "granted" | "denied" | "default" | "unsupported" */
export const getNotificationPermission = () =>
  isNotificationSupported() ? Notification.permission : "unsupported";

/**
 * Most recent time this reminder should already have fired (<= now), or null.
 * Occurrences before `notBefore` (when the reminder was set up) are ignored so
 * a freshly created reminder doesn't report a "missed" past occurrence.
 * Recurring reminders look back at most 31 days.
 */
export const getLastReminderAt = (reminder, now = new Date(), notBefore = null) => {
  if (!reminder?.enabled || !reminder.time) return null;
  const [hours, minutes] = reminder.time.split(":").map(Number);
  const floor = notBefore ? new Date(notBefore) : null;
  const isValid = (d) => d <= now && (!floor || Number.isNaN(floor.getTime()) || d >= floor);

  if (reminder.type === "date") {
    if (!reminder.date) return null;
    const [y, m, d] = reminder.date.split("-").map(Number);
    const at = new Date(y, m - 1, d, hours, minutes);
    return isValid(at) ? at : null;
  }

  for (let i = 0; i <= 31; i += 1) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - i,
      hours,
      minutes
    );
    if (candidate > now || !matchesDate(reminder, candidate)) continue;
    return isValid(candidate) ? candidate : null;
  }
  return null;
};

/** Stable key for one occurrence: "YYYY-MM-DD HH:MM" (local time). */
export const occurrenceKey = (date) =>
  `${toLocalDateString(date)} ${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
