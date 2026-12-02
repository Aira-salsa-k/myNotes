import { useEffect } from "react";
import { useGoalStore } from "../stores/useGoalStore";
import { useLanguageStore } from "../stores/useLanguageStore";
import { toLocalDateString } from "../stores/pomodoro/pomodoroUtils";
import {
  isNotificationSupported,
  isReminderDue,
  showNotification,
} from "../utils/reminder";

const SENT_KEY = "goalRemindersSent";
const CHECK_INTERVAL_MS = 30 * 1000;

const readSent = () => {
  try {
    return JSON.parse(localStorage.getItem(SENT_KEY)) || {};
  } catch {
    return {};
  }
};

const writeSent = (sent) => {
  try {
    localStorage.setItem(SENT_KEY, JSON.stringify(sent));
  } catch {
    // tanpa localStorage, pengingat bisa muncul ulang
  }
};

const checkReminders = () => {
  if (!isNotificationSupported() || Notification.permission !== "granted") return;

  const now = new Date();
  const today = toLocalDateString(now);
  const { language } = useLanguageStore.getState();

  useGoalStore.getState().goals.forEach(async (goal) => {
    if (goal.isComplete || !isReminderDue(goal.reminder, now)) return;

    // Satu kali per goal per hari; mengubah jam membuat pengingat aktif lagi
    const stamp = `${today} ${goal.reminder.time}`;
    const sent = readSent();
    if (sent[goal.id] === stamp) return;
    writeSent({ ...sent, [goal.id]: stamp });

    try {
      await showNotification(goal.title, {
        body:
          goal.description ||
          (language === "en" ? "Time to work on your goal." : "Saatnya kerjakan target kamu."),
        icon: "/favicon/web-app-manifest-512x512.png",
        tag: `goal-${goal.id}`,
        renotify: true,
        requireInteraction: true, // tetap tampil sampai ditutup (jika didukung OS)
      });
    } catch (error) {
      console.error("Error showing goal reminder:", error);
      const latest = readSent();
      delete latest[goal.id];
      writeSent(latest);
    }
  });
};

export const useGoalReminders = () => {
  useEffect(() => {
    checkReminders();
    const interval = setInterval(checkReminders, CHECK_INTERVAL_MS);
    const unsubscribe = useGoalStore.subscribe((state, prev) => {
      if (state.goals !== prev.goals) checkReminders();
    });
    // Tab di latar belakang bisa diperlambat browser, jadi cek lagi saat kembali
    document.addEventListener("visibilitychange", checkReminders);

    return () => {
      clearInterval(interval);
      unsubscribe();
      document.removeEventListener("visibilitychange", checkReminders);
    };
  }, []);
};
