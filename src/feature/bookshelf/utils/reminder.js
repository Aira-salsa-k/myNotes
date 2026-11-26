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

const matchesDate = (reminder, now) => {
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
