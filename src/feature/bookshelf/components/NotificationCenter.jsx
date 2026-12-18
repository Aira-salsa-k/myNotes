import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Bell,
  BellRing,
  BellOff,
  CheckCheck,
  Trash2,
  Clock,
  X,
  Send,
  MonitorSmartphone,
} from "lucide-react";
import { useGoalStore } from "../stores/useGoalStore";
import { useLanguageStore } from "../stores/useLanguageStore";
import { useNotificationStore } from "../stores/useNotificationStore";
import { useAuthStore } from "../../auth/stores/useAuthStore";
import {
  getNextReminderAt,
  getNotificationPermission,
  requestNotificationPermission,
  showNotification,
} from "../utils/reminder";

const TEXT = {
  id: {
    title: "Notifikasi",
    inbox: "Masuk",
    scheduled: "Terjadwal",
    empty: "Belum ada notifikasi.",
    emptyScheduled:
      "Belum ada tugas dengan pengingat. Aktifkan “Notifikasi” saat membuat atau mengedit goal.",
    markAll: "Tandai dibaca",
    clear: "Hapus semua",
    overdue: "Terlewat",
    passed: "Sudah lewat",
    today: "Hari ini",
    tomorrow: "Besok",
    yesterday: "Kemarin",
    system: "Notifikasi sistem",
    inApp: "Notifikasi aplikasi",
    inAppOn: "Aktif — tampil di lonceng & pop-up saat aplikasi terbuka",
    status: {
      granted: "Diizinkan",
      denied: "Diblokir browser",
      default: "Belum diizinkan",
      unsupported: "Tidak didukung browser ini",
    },
    allow: "Izinkan",
    test: "Kirim tes",
    testSent:
      "Tes terkirim. Kalau notifikasi sistem tidak muncul di Mac: System Settings → Notifications → Google Chrome (atau Safari) → Allow Notifications, dan matikan Focus/Jangan Ganggu.",
    testFailed: "Gagal mengirim notifikasi sistem: ",
    deniedHelp:
      "Buka ikon gembok di address bar → Notifications → Allow, lalu muat ulang halaman.",
    openOnly:
      "Pengingat hanya dicek saat aplikasi terbuka (tab boleh di latar belakang).",
    reminderOn: "Pengingat aktif",
    reminderOff: "Pengingat nonaktif",
    testTitle: "Tes notifikasi",
    testBody: "Notifikasi Goal Planner berjalan dengan baik.",
  },
  en: {
    title: "Notifications",
    inbox: "Inbox",
    scheduled: "Scheduled",
    empty: "No notifications yet.",
    emptyScheduled:
      "No tasks with reminders yet. Turn on “Notification” when creating or editing a goal.",
    markAll: "Mark all read",
    clear: "Clear all",
    overdue: "Overdue",
    passed: "Passed",
    today: "Today",
    tomorrow: "Tomorrow",
    yesterday: "Yesterday",
    system: "System notifications",
    inApp: "In-app notifications",
    inAppOn: "On — shown in the bell & as pop-ups while the app is open",
    status: {
      granted: "Allowed",
      denied: "Blocked by browser",
      default: "Not allowed yet",
      unsupported: "Not supported in this browser",
    },
    allow: "Allow",
    test: "Send test",
    testSent:
      "Test sent. If no system notification appears on a Mac: System Settings → Notifications → Google Chrome (or Safari) → Allow Notifications, and turn off Focus/Do Not Disturb.",
    testFailed: "Could not send the system notification: ",
    deniedHelp:
      "Click the lock icon in the address bar → Notifications → Allow, then reload the page.",
    openOnly:
      "Reminders are checked only while the app is open (the tab may be in the background).",
    reminderOn: "Reminder on",
    reminderOff: "Reminder off",
    testTitle: "Test notification",
    testBody: "Goal Planner notifications are working.",
  },
};

const formatWhen = (date, text, language, now = new Date()) => {
  const locale = language === "en" ? "en-US" : "id-ID";
  const time = date.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
  });
  const startOf = (d) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayDiff = Math.round((startOf(date) - startOf(now)) / 86400000);
  if (dayDiff === 0) return `${text.today}, ${time}`;
  if (dayDiff === 1) return `${text.tomorrow}, ${time}`;
  if (dayDiff === -1) return `${text.yesterday}, ${time}`;
  return `${date.toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
  })}, ${time}`;
};

const formatAgo = (iso, language) => {
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  if (language === "en") {
    if (diffMin < 1) return "just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffMin < 1440) return `${Math.round(diffMin / 60)}h ago`;
    return `${Math.round(diffMin / 1440)}d ago`;
  }
  if (diffMin < 1) return "baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  if (diffMin < 1440) return `${Math.round(diffMin / 60)} jam lalu`;
  return `${Math.round(diffMin / 1440)} hari lalu`;
};

export const NotificationCenter = ({ onOpenGoal }) => {
  const language = useLanguageStore((state) => state.language);
  const text = TEXT[language] || TEXT.id;
  const uid = useAuthStore((state) => state.user?.uid);
  const goals = useGoalStore((state) => state.goals);
  const updateGoal = useGoalStore((state) => state.updateGoal);
  const allItems = useNotificationStore((state) => state.items);
  const markRead = useNotificationStore((state) => state.markRead);
  const markAllRead = useNotificationStore((state) => state.markAllRead);
  const clearAll = useNotificationStore((state) => state.clearAll);
  const pushInApp = useNotificationStore((state) => state.push);

  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState("inbox");
  const [permission, setPermission] = useState(getNotificationPermission);
  const [testResult, setTestResult] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const buttonRef = useRef(null);
  const panelRef = useRef(null);
  // The navbar clips overflow, so the panel is portaled and fixed-positioned
  const [anchor, setAnchor] = useState({ top: 0, right: 16, maxHeight: 600 });

  const updateAnchor = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const margin = 16;
    // Panel is min(100vw - 2rem, 380px) wide: keep its left edge on screen
    // (on phones the bell sits mid-navbar, so right-aligning to it pushed
    // the panel off the left side).
    const panelWidth = Math.min(window.innerWidth - margin * 2, 380);
    const maxRight = Math.max(margin, window.innerWidth - margin - panelWidth);
    const top = rect.bottom + 8;
    // visualViewport excludes the mobile browser's toolbars
    const viewportHeight = window.visualViewport?.height || window.innerHeight;
    setAnchor({
      top,
      right: Math.min(Math.max(margin, window.innerWidth - rect.right), maxRight),
      maxHeight: Math.max(240, viewportHeight - top - margin),
    });
  };

  const items = useMemo(
    () => allItems.filter((i) => !i.uid || i.uid === uid),
    [allItems, uid],
  );
  const unreadCount = items.filter((i) => !i.read).length;

  // Tasks with a reminder (enabled or paused), soonest first
  const scheduled = useMemo(() => {
    // A goal only has a `reminder` object once the user touched the
    // Notification field, so paused ones (enabled: false) are listed too.
    return goals
      .filter((g) => !g.isComplete && g.reminder?.time)
      .map((g) => ({
        goal: g,
        next: getNextReminderAt(g.reminder, now),
        enabled: Boolean(g.reminder.enabled),
      }))
      .sort((a, b) => {
        if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
        return (
          (a.next?.getTime() ?? Infinity) - (b.next?.getTime() ?? Infinity)
        );
      });
  }, [goals, now]);

  // Refresh relative times while open
  useEffect(() => {
    if (!isOpen) return undefined;
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, [isOpen]);

  // Close on outside click / Escape
  useEffect(() => {
    if (!isOpen) return undefined;
    const onDown = (e) => {
      if (
        !panelRef.current?.contains(e.target) &&
        !buttonRef.current?.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    const onKey = (e) => e.key === "Escape" && setIsOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", updateAnchor);
    window.addEventListener("scroll", updateAnchor, true);
    window.visualViewport?.addEventListener("resize", updateAnchor);
    return () => {
      window.visualViewport?.removeEventListener("resize", updateAnchor);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", updateAnchor);
      window.removeEventListener("scroll", updateAnchor, true);
    };
  }, [isOpen]);

  const handleAllow = async () => {
    setPermission(await requestNotificationPermission());
  };

  const handleTest = async () => {
    setTestResult(null);
    // In-app version always works
    pushInApp({
      uid,
      goalId: null,
      title: text.testTitle,
      body: text.testBody,
    });
    if (getNotificationPermission() !== "granted") {
      const result = await requestNotificationPermission();
      setPermission(result);
      if (result !== "granted") {
        setTestResult({ ok: false, message: text.status[result] || result });
        return;
      }
    }
    try {
      await showNotification(text.testTitle, {
        body: text.testBody,
        icon: "/favicon/web-app-manifest-512x512.png",
        tag: "goal-planner-test",
      });
      setTestResult({ ok: true, message: text.testSent });
    } catch (error) {
      setTestResult({ ok: false, message: text.testFailed + error.message });
    }
  };

  const toggleReminder = (goal) => {
    updateGoal(goal.id, {
      reminder: { ...goal.reminder, enabled: !goal.reminder.enabled },
    });
  };

  const openGoal = (goalId) => {
    const goal = goals.find((g) => g.id === goalId);
    if (!goal) return;
    setIsOpen(false);
    onOpenGoal?.(goal);
  };

  const permissionTone =
    permission === "granted"
      ? "text-lime-300 bg-lime-300/10 border-lime-300/30"
      : permission === "denied"
        ? "text-red-400 bg-red-500/10 border-red-500/20"
        : "text-amber-200 bg-amber-400/10 border-amber-400/20";

  return (
    <div className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => {
          // Don't let the planner root's click handler (closes the sidebar)
          // interfere with toggling the panel
          e.stopPropagation();
          if (isOpen) {
            setIsOpen(false);
            return;
          }
          // Fresh permission, times and position each time it opens
          setPermission(getNotificationPermission());
          setNow(new Date());
          updateAnchor();
          setIsOpen(true);
        }}
        title={text.title}
        aria-label={text.title}
        aria-expanded={isOpen}
        className="relative w-11 h-11 rounded-2xl bg-white/5 border border-white/10 hover:bg-lime-300/10 hover:border-lime-300/30 flex items-center justify-center text-gray-400 hover:text-lime-300 transition-all cursor-pointer"
      >
        {unreadCount > 0 ? (
          <BellRing size={18} className="text-lime-300" />
        ) : (
          <Bell size={18} className="text-lime-300" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-black flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={panelRef}
            onClick={(e) => e.stopPropagation()}
            style={{
              top: anchor.top,
              right: anchor.right,
              maxHeight: anchor.maxHeight,
            }}
            className="fixed w-[calc(100vw-2rem)] max-w-[380px] z-[110] rounded-3xl bg-[#1a1a1d] border border-white/10 shadow-2xl overflow-hidden font-normal text-left flex flex-col"
          >
            {/* Fixed header + scrollable rest, so nothing is cut off on
                short (phone) screens */}
            {/* Header */}
            <div className="shrink-0 px-4 pt-4 pb-3 border-b border-white/5 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">{text.title}</h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5"
                aria-label="Close"
              >
                <X size={14} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain custom-scrollbar">
            {/* Tabs */}
            <div className="px-4 pt-3">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
                {[
                  { id: "inbox", label: text.inbox, count: unreadCount },
                  {
                    id: "scheduled",
                    label: text.scheduled,
                    count: scheduled.filter((s) => s.enabled).length,
                  },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      tab === t.id
                        ? "bg-lime-300 text-black"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    {t.label}
                    {t.count > 0 && (
                      <span
                        className={`text-[10px] px-1.5 rounded-full ${
                          tab === t.id ? "bg-black/15" : "bg-white/10"
                        }`}
                      >
                        {t.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Body */}
            <div className="sm:max-h-[320px] sm:overflow-y-auto overscroll-contain custom-scrollbar px-2 py-2">
              {tab === "inbox" ? (
                items.length === 0 ? (
                  <p className="px-3 py-8 text-center text-xs text-gray-500">
                    {text.empty}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-1">
                    {items.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            markRead(item.id);
                            if (item.goalId) openGoal(item.goalId);
                          }}
                          className={`w-full text-left px-3 py-2.5 rounded-xl flex gap-3 items-start transition-colors hover:bg-white/5 ${
                            item.read ? "" : "bg-lime-300/5"
                          }`}
                        >
                          <span
                            className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                              item.read ? "bg-white/10" : "bg-lime-300"
                            }`}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-bold text-white truncate">
                              {item.title}
                            </span>
                            {item.body && (
                              <span className="block text-[11px] text-gray-500 line-clamp-2">
                                {item.body}
                              </span>
                            )}
                            {item.missed && item.scheduledAt ? (
                              <span className="block text-[10px] text-red-400 mt-0.5">
                                {text.overdue} ·{" "}
                                {formatWhen(
                                  new Date(item.scheduledAt),
                                  text,
                                  language,
                                  now
                                )}
                              </span>
                            ) : (
                              <span className="block text-[10px] text-gray-600 mt-0.5">
                                {formatAgo(item.scheduledAt || item.firedAt, language)}
                              </span>
                            )}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )
              ) : scheduled.length === 0 ? (
                <p className="px-3 py-8 text-center text-xs text-gray-500 leading-relaxed">
                  {text.emptyScheduled}
                </p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {scheduled.map(({ goal, next, enabled }) => {
                    // One-off reminder in the past: a missed earlier *day* is
                    // red; earlier today it already fired while the app was open
                    const isPastOneOff =
                      enabled &&
                      goal.reminder.type === "date" &&
                      next &&
                      next < now;
                    const overdue =
                      isPastOneOff &&
                      next.toDateString() !== now.toDateString();
                    const passedToday = isPastOneOff && !overdue;
                    return (
                      <li
                        key={goal.id}
                        className="px-3 py-2.5 rounded-xl flex items-center gap-3 hover:bg-white/5"
                      >
                        <button
                          type="button"
                          onClick={() => openGoal(goal.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span
                            className={`block text-xs font-bold truncate ${
                              enabled ? "text-white" : "text-gray-500"
                            }`}
                          >
                            {goal.title}
                          </span>
                          <span
                            className={`flex items-center gap-1 text-[11px] mt-0.5 ${
                              overdue ? "text-red-400" : "text-gray-500"
                            }`}
                          >
                            <Clock size={11} className="shrink-0" />
                            {!enabled
                              ? text.reminderOff
                              : next
                                ? `${
                                    overdue
                                      ? `${text.overdue} · `
                                      : passedToday
                                        ? `${text.passed} · `
                                        : ""
                                  }${formatWhen(next, text, language, now)}`
                                : "-"}
                          </span>
                        </button>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          title={enabled ? text.reminderOn : text.reminderOff}
                          onClick={() => toggleReminder(goal)}
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                            enabled
                              ? "bg-lime-300"
                              : "bg-white/10 border border-white/10"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 rounded-full transition-transform ${
                              enabled
                                ? "translate-x-4 bg-black"
                                : "translate-x-0 bg-gray-400"
                            }`}
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {tab === "inbox" && items.length > 0 && (
              <div className="px-4 pb-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => markAllRead(uid)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-lime-300 hover:underline"
                >
                  <CheckCheck size={12} /> {text.markAll}
                </button>
                <button
                  type="button"
                  onClick={() => clearAll(uid)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-500 hover:text-red-400"
                >
                  <Trash2 size={12} /> {text.clear}
                </button>
              </div>
            )}

            {/* Delivery status: two notification versions */}
            <div className="border-t border-white/5 px-4 py-3 space-y-2.5 bg-white/[0.02]">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-gray-300">
                  <Bell size={12} className="text-lime-300" /> {text.inApp}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border text-lime-300 bg-lime-300/10 border-lime-300/30">
                  {text.status.granted}
                </span>
              </div>
              <p className="text-[10px] text-gray-500 -mt-1">{text.inAppOn}</p>

              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-gray-300">
                  {permission === "granted" ? (
                    <MonitorSmartphone size={12} className="text-lime-300" />
                  ) : (
                    <BellOff size={12} className="text-gray-500" />
                  )}
                  {text.system}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${permissionTone}`}
                >
                  {text.status[permission] || permission}
                </span>
              </div>
              {permission === "denied" && (
                <p className="text-[10px] text-gray-500 -mt-1">
                  {text.deniedHelp}
                </p>
              )}

              <div className="flex items-center gap-2 pt-0.5">
                {permission === "default" && (
                  <button
                    type="button"
                    onClick={handleAllow}
                    className="flex-1 px-3 py-2 rounded-xl bg-lime-300 text-black text-[11px] font-bold hover:bg-lime-400 transition-colors"
                  >
                    {text.allow}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleTest}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-[11px] font-bold text-gray-300 hover:text-lime-300 hover:border-lime-300/30 transition-colors"
                >
                  <Send size={12} /> {text.test}
                </button>
              </div>
              {testResult && (
                <p
                  className={`text-[10px] leading-relaxed ${
                    testResult.ok ? "text-gray-400" : "text-red-400"
                  }`}
                >
                  {testResult.message}
                </p>
              )}
              <p className="text-[10px] text-gray-600">{text.openOnly}</p>
            </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

export const NotificationToasts = ({ onOpenGoal }) => {
  const toasts = useNotificationStore((state) => state.toasts);
  const dismissToast = useNotificationStore((state) => state.dismissToast);
  const markRead = useNotificationStore((state) => state.markRead);
  const goals = useGoalStore((state) => state.goals);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[120] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-[340px] pointer-events-none">
      {toasts.slice(-3).map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto rounded-2xl bg-[#1a1a1d] border border-lime-300/30 shadow-2xl p-3.5 flex gap-3 items-start animate-smooth-enter"
        >
          <span className="w-8 h-8 rounded-xl bg-lime-300/15 border border-lime-300/30 flex items-center justify-center shrink-0">
            <BellRing size={15} className="text-lime-300" />
          </span>
          <button
            type="button"
            onClick={() => {
              markRead(toast.id);
              dismissToast(toast.id);
              const goal = goals.find((g) => g.id === toast.goalId);
              if (goal) onOpenGoal?.(goal);
            }}
            className="min-w-0 flex-1 text-left"
          >
            <span className="block text-xs font-bold text-white truncate">
              {toast.title}
            </span>
            {toast.body && (
              <span className="block text-[11px] text-gray-400 line-clamp-2">
                {toast.body}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="p-1 rounded-lg text-gray-500 hover:text-white"
            aria-label="Dismiss"
          >
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
};
