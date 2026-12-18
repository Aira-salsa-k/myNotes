import React, { useState } from "react";
import { useLanguageStore } from "../stores/useLanguageStore";
import { toLocalDateString } from "../stores/pomodoro/pomodoroUtils";
import {
  isNotificationSupported,
  requestNotificationPermission,
  showNotification,
} from "../utils/reminder";
import { CustomDatePicker, CustomTimePicker } from "./DateTimePickers";

const TEXT = {
  id: {
    label: "Notifikasi",
    types: { date: "Pilih Tanggal", days: "Hari Tertentu", weekend: "Akhir Minggu", monthEnd: "Akhir Bulan" },
    days: ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"],
    date: "Tanggal",
    time: "Jam",
    weekend: "Setiap Sabtu dan Minggu.",
    monthEnd: "Setiap tanggal terakhir di bulan.",
    note: "Notifikasi muncul saat aplikasi terbuka: sebagai notifikasi sistem (jika diizinkan) dan di ikon lonceng.",
    denied: "Izin notifikasi diblokir. Aktifkan lewat pengaturan situs di browser.",
    default: "Izin notifikasi belum diberikan.",
    allow: "Izinkan",
    test: "Tes notifikasi sekarang",
    testSent: "Terkirim ke browser. Kalau tidak muncul, cek pengaturan notifikasi di komputer/HP dan mode Fokus.",
    testFailed: "Gagal: ",
    unsupported: "Browser ini tidak mendukung notifikasi.",
  },
  en: {
    label: "Notification",
    types: { date: "Pick a Date", days: "Specific Days", weekend: "Weekend", monthEnd: "End of Month" },
    days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    date: "Date",
    time: "Time",
    weekend: "Every Saturday and Sunday.",
    monthEnd: "Every last day of the month.",
    note: "Notifications appear while the app is open: as a system notification (if allowed) and in the bell icon.",
    denied: "Notifications are blocked. Enable them in your browser's site settings.",
    default: "Notification permission has not been granted.",
    allow: "Allow",
    test: "Test notification now",
    testSent: "Sent to the browser. If nothing appears, check your device's notification settings and Focus mode.",
    testFailed: "Failed: ",
    unsupported: "This browser does not support notifications.",
  },
};

// Senin lebih dulu, nilai mengikuti Date.getDay()
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

const chipClass = (active) =>
  `px-3 py-2.5 sm:py-2 min-h-10 sm:min-h-0 rounded-xl border transition-all text-xs font-bold ${
    active
      ? "bg-lime-300/10 text-lime-300 border-lime-300/30"
      : "bg-white/5 text-gray-500 border-white/5 hover:border-white/10"
  }`;

export const ReminderFields = ({ value, onChange }) => {
  const language = useLanguageStore((state) => state.language);
  const text = TEXT[language] || TEXT.id;
  const [permission, setPermission] = useState(() =>
    isNotificationSupported() ? Notification.permission : "unsupported"
  );

  const [testResult, setTestResult] = useState("");

  const sendTest = async () => {
    setTestResult("");
    try {
      await showNotification("Goal Planner", {
        body: text.label,
        icon: "/favicon/web-app-manifest-512x512.png",
        requireInteraction: true,
      });
      setTestResult(text.testSent);
    } catch (error) {
      setTestResult(text.testFailed + error.message);
    }
  };

  // setAt marks when the schedule last changed, so occurrences before it
  // are not reported as "missed" in the notification inbox
  const update = (changes) =>
    onChange({ ...value, ...changes, setAt: new Date().toISOString() });
  const askPermission = async () => setPermission(await requestNotificationPermission());

  const toggleDay = (day) => {
    const days = value.days || [];
    update({
      days: days.includes(day) ? days.filter((d) => d !== day) : [...days, day],
    });
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-2.5">
        <span
          id="reminder-label"
          className="text-xs font-bold text-gray-400 uppercase tracking-[0.08em]"
        >
          {text.label}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(value.enabled)}
          aria-labelledby="reminder-label"
          onClick={() => {
            const next = !value.enabled;
            update({ enabled: next });
            if (next) askPermission();
          }}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${
            value.enabled ? "bg-lime-300" : "bg-white/10 border border-white/10"
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 rounded-full shadow-sm transition-transform duration-200 ${
              value.enabled
                ? "translate-x-5 bg-black"
                : "translate-x-0 bg-gray-400"
            }`}
          />
        </button>
      </div>

      {value.enabled && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex flex-col gap-3.5">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
            {Object.entries(text.types).map(([type, label]) => (
              <button
                key={type}
                type="button"
                onClick={() => update({ type })}
                className={chipClass(value.type === type)}
              >
                {label}
              </button>
            ))}
          </div>

          {value.type === "date" && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] sm:text-[10px] font-bold text-gray-400 uppercase tracking-[0.08em]">
                {text.date}
              </span>
              <CustomDatePicker
                value={value.date}
                minDate={toLocalDateString()}
                language={language}
                onChange={(nextDate) => update({ date: nextDate })}
              />
            </div>
          )}

          {value.type === "days" && (
            <div className="grid grid-cols-7 gap-1 sm:flex sm:flex-wrap sm:gap-1.5">
              {DAY_ORDER.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={chipClass(value.days?.includes(day))}
                >
                  {text.days[day]}
                </button>
              ))}
            </div>
          )}

          {(value.type === "weekend" || value.type === "monthEnd") && (
            <p className="text-xs text-gray-400">{text[value.type]}</p>
          )}

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] sm:text-[10px] font-bold text-gray-400 uppercase tracking-[0.08em]">
              {text.time}
            </span>
            <CustomTimePicker
              value={value.time}
              language={language}
              onChange={(nextTime) => update({ time: nextTime })}
            />
          </div>

          {permission !== "granted" && (
            <p className="text-xs sm:text-[11px] leading-relaxed text-amber-300">
              {text[permission]}{" "}
              {permission === "default" && (
                <button type="button" onClick={askPermission} className="font-bold underline">
                  {text.allow}
                </button>
              )}
            </p>
          )}
          {permission === "granted" && (
            <button type="button" onClick={sendTest} className={chipClass(false)}>
              {text.test}
            </button>
          )}
          {testResult && <p className="text-xs sm:text-[11px] leading-relaxed text-gray-300">{testResult}</p>}
          <p className="text-[11px] sm:text-[10px] leading-relaxed text-gray-500">{text.note}</p>
        </div>
      )}
    </div>
  );
};
