import { create } from "zustand";
import { persist } from "zustand/middleware";

const MAX_ITEMS = 50;
const TOAST_MS = 8000;

/**
 * In-app notification center (version 2 of reminders).
 * Works even when OS/browser notifications are blocked: every fired reminder
 * is stored here (per user) and shown as a toast while the app is open.
 */
export const useNotificationStore = create(
  persist(
    (set, get) => ({
      // { id, uid, goalId, title, body, firedAt, scheduledAt, missed, read }
      items: [],
      toasts: [], // transient, not persisted

      push: ({ uid, goalId, title, body, scheduledAt, missed = false }) => {
        const item = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          uid: uid || null,
          goalId: goalId || null,
          title,
          body: body || "",
          firedAt: new Date().toISOString(),
          scheduledAt: scheduledAt || null,
          missed: Boolean(missed),
          read: false,
        };
        set((state) => ({
          // newest scheduled time first
          items: [item, ...state.items]
            .sort(
              (a, b) =>
                new Date(b.scheduledAt || b.firedAt) -
                new Date(a.scheduledAt || a.firedAt)
            )
            .slice(0, MAX_ITEMS),
          // Missed reminders found on app open only go to the inbox; a pop-up
          // per missed item would flood the screen
          toasts: item.missed ? state.toasts : [...state.toasts, item],
        }));
        if (!item.missed) {
          setTimeout(() => get().dismissToast(item.id), TOAST_MS);
        }
        return item;
      },

      dismissToast: (id) =>
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

      markRead: (id) =>
        set((state) => ({
          items: state.items.map((i) => (i.id === id ? { ...i, read: true } : i)),
        })),

      markAllRead: (uid) =>
        set((state) => ({
          items: state.items.map((i) =>
            !uid || i.uid === uid ? { ...i, read: true } : i
          ),
        })),

      clearAll: (uid) =>
        set((state) => ({
          items: uid ? state.items.filter((i) => i.uid !== uid) : [],
        })),
    }),
    {
      name: "notification-center",
      partialize: (state) => ({ items: state.items }),
    }
  )
);
