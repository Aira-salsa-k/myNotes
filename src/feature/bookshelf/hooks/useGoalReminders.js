import { useEffect } from "react";
import { useGoalStore } from "../stores/useGoalStore";
import { useLanguageStore } from "../stores/useLanguageStore";
import { useNotificationStore } from "../stores/useNotificationStore";
import { auth } from "../../../lib/firebase";
import { toLocalDateString } from "../stores/pomodoro/pomodoroUtils";
import {
  getLastReminderAt,
  isNotificationSupported,
  occurrenceKey,
  showNotification,
} from "../utils/reminder";

// Two independent delivery trackers ({ [goalId]: "YYYY-MM-DD HH:MM" }):
//  - SYSTEM: browser/OS notification already shown for that occurrence
//  - INBOX:  occurrence already recorded in the in-app notification center
// Keeping them separate means a reminder that already popped up as a system
// notification (e.g. before the bell existed) still lands in the inbox.
const SYSTEM_SENT_KEY = "goalRemindersSent";
const INBOX_SENT_KEY = "goalRemindersInbox";
const CHECK_INTERVAL_MS = 30 * 1000;
// Delivered later than this after its time => labelled "missed" in the inbox
const LATE_AFTER_MS = 5 * 60 * 1000;

const readMap = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
};

const writeMap = (key, map) => {
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // tanpa localStorage, pengingat bisa muncul ulang
  }
};

const checkReminders = () => {
  const now = new Date();
  const today = toLocalDateString(now);
  const { language } = useLanguageStore.getState();
  const uid = auth.currentUser?.uid;

  useGoalStore.getState().goals.forEach(async (goal) => {
    if (goal.isComplete) return;

    // Latest occurrence that should already have fired (today or a past
    // day the app was closed), ignoring times before the reminder was set
    const occurredAt = getLastReminderAt(
      goal.reminder,
      now,
      goal.reminder?.setAt || goal.createdAt
    );
    if (!occurredAt) return;
    const key = occurrenceKey(occurredAt);

    const body =
      goal.description ||
      (language === "en"
        ? "Time to work on your goal."
        : "Saatnya kerjakan target kamu.");

    // 1) In-app inbox (always, even if OS notifications are blocked)
    const inboxSent = readMap(INBOX_SENT_KEY);
    if (inboxSent[goal.id] !== key) {
      writeMap(INBOX_SENT_KEY, { ...inboxSent, [goal.id]: key });
      const missed = now - occurredAt > LATE_AFTER_MS;
      useNotificationStore.getState().push({
        uid,
        goalId: goal.id,
        title: goal.title,
        body,
        scheduledAt: occurredAt.toISOString(),
        missed,
      });
    }

    // 2) System notification: only for today's occurrence (a stale pop-up
    //    for a past day would be confusing) and only with permission
    if (toLocalDateString(occurredAt) !== today) return;
    if (!isNotificationSupported() || Notification.permission !== "granted") {
      return;
    }
    const systemSent = readMap(SYSTEM_SENT_KEY);
    if (systemSent[goal.id] === key) return;
    writeMap(SYSTEM_SENT_KEY, { ...systemSent, [goal.id]: key });

    try {
      await showNotification(goal.title, {
        body,
        icon: "/favicon/web-app-manifest-512x512.png",
        tag: `goal-${goal.id}`,
        renotify: true,
        data: { goalId: goal.id },
        requireInteraction: true, // tetap tampil sampai ditutup (jika didukung OS)
      });
    } catch (error) {
      console.error("Error showing goal reminder:", error);
      const latest = readMap(SYSTEM_SENT_KEY);
      delete latest[goal.id];
      writeMap(SYSTEM_SENT_KEY, latest);
    }
  });
};

export const useGoalReminders = () => {
  // Notifikasi sistem diklik: lihat public/sw.js
  useEffect(() => {
    const { revealGoal } = useGoalStore.getState();
    const url = new URL(window.location.href);
    const goalId = url.searchParams.get("goal");
    if (goalId) {
      url.searchParams.delete("goal");
      window.history.replaceState(null, "", url);
      revealGoal(goalId);
    }

    const onMessage = ({ data }) => {
      if (data?.type === "open-goal") revealGoal(data.goalId);
    };
    navigator.serviceWorker?.addEventListener("message", onMessage);
    return () => navigator.serviceWorker?.removeEventListener("message", onMessage);
  }, []);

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
