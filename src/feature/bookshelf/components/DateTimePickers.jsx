import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react";
import { toLocalDateString } from "../stores/pomodoro/pomodoroUtils";

const MONTH_NAMES = {
  id: [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ],
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
};

const WEEKDAY_SHORT = {
  id: ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
const TIME_PRESETS = ["07:00", "09:00", "12:00", "15:00", "19:00", "21:00"];

const parseDateValue = (dateStr) => {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  return { year: y, month: m - 1, day: d };
};

const formatDisplayDate = (dateStr, language) => {
  const parsed = parseDateValue(dateStr);
  if (!parsed) return "";
  const dateObj = new Date(parsed.year, parsed.month, parsed.day);
  return dateObj.toLocaleDateString(language === "en" ? "en-US" : "id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const CustomDatePicker = ({
  value,
  onChange,
  minDate,
  language = "id",
  placeholder,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const initialDate = useMemo(() => {
    const parsed = parseDateValue(value) || parseDateValue(toLocalDateString());
    return parsed || { year: new Date().getFullYear(), month: new Date().getMonth(), day: 1 };
  }, [value]);

  const [viewYear, setViewYear] = useState(initialDate.year);
  const [viewMonth, setViewMonth] = useState(initialDate.month);

  const todayKey = toLocalDateString();
  const months = MONTH_NAMES[language] || MONTH_NAMES.id;
  const weekdays = WEEKDAY_SHORT[language] || WEEKDAY_SHORT.id;

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isOpen]);

  const handleToggle = () => {
    if (!isOpen) {
      setViewYear(initialDate.year);
      setViewMonth(initialDate.month);
    }
    setIsOpen((prev) => !prev);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    // Convert JS Sun=0..Sat=6 into Mon=0..Sun=6
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      cells.push({ day, key });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const displayLabel =
    formatDisplayDate(value, language) ||
    placeholder ||
    (language === "en" ? "Pick a date" : "Pilih tanggal");

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        className={`w-full flex items-center justify-between gap-2 bg-black/40 border rounded-xl px-3.5 py-3 sm:py-2.5 text-sm sm:text-xs font-bold transition-all cursor-pointer ${
          isOpen
            ? "border-lime-300/50 text-white"
            : "border-white/10 hover:border-white/20 text-white"
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Calendar size={14} className="text-lime-300 shrink-0" />
          <span className={`truncate ${value ? "text-white" : "text-gray-500"}`}>
            {displayLabel}
          </span>
        </span>
        <ChevronDown
          size={14}
          className={`text-gray-400 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-lime-300" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="mt-2 rounded-2xl bg-[#1a1a1d] border border-white/10 shadow-2xl shadow-black/50 p-3.5 space-y-3 animate-in fade-in zoom-in-95 duration-150">
          {/* Month Navigation */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-colors cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>

            <span className="text-xs font-black text-white tracking-tight">
              {months[viewMonth]} {viewYear}
            </span>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-colors cursor-pointer"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {weekdays.map((day) => (
              <span
                key={day}
                className="text-[10px] font-bold text-gray-500 uppercase py-0.5"
              >
                {day}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />;
              const isDisabled = Boolean(minDate && cell.key < minDate);
              const isSelected = cell.key === value;
              const isToday = cell.key === todayKey;

              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    onChange(cell.key);
                    setIsOpen(false);
                  }}
                  className={`h-10 sm:h-8 rounded-lg text-sm sm:text-xs font-bold tabular-nums transition-all ${
                    isDisabled
                      ? "text-gray-600 opacity-30 cursor-not-allowed"
                      : isSelected
                        ? "bg-lime-300 text-black font-black shadow-sm cursor-pointer"
                        : isToday
                          ? "border border-lime-300/40 text-lime-300 hover:bg-lime-300/15 cursor-pointer"
                          : "text-gray-200 hover:bg-white/10 cursor-pointer"
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Footer Quick Today */}
          <div className="pt-2 border-t border-white/5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                onChange(todayKey);
                setIsOpen(false);
              }}
              className="text-[11px] font-bold text-lime-300 hover:underline cursor-pointer"
            >
              {language === "en" ? "Today" : "Hari ini"}
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-[11px] font-bold text-gray-400 hover:text-white cursor-pointer"
            >
              {language === "en" ? "Close" : "Tutup"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const CustomTimePicker = ({
  value,
  onChange,
  language = "id",
  placeholder,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const [selectedHour, selectedMinute] = useMemo(() => {
    if (value && /^\d{2}:\d{2}$/.test(value)) {
      return value.split(":");
    }
    return ["09", "00"];
  }, [value]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isOpen]);

  const handleSelectHour = (hour) => {
    onChange(`${hour}:${selectedMinute}`);
  };

  const handleSelectMinute = (minute) => {
    onChange(`${selectedHour}:${minute}`);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className={`w-full flex items-center justify-between gap-2 bg-black/40 border rounded-xl px-3.5 py-3 sm:py-2.5 text-sm sm:text-xs font-bold transition-all cursor-pointer ${
          isOpen
            ? "border-lime-300/50 text-white"
            : "border-white/10 hover:border-white/20 text-white"
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Clock size={14} className="text-lime-300 shrink-0" />
          <span
            className={`tabular-nums ${value ? "text-white" : "text-gray-500"}`}
          >
            {value || placeholder || (language === "en" ? "Pick time" : "Pilih jam")}
          </span>
        </span>
        <ChevronDown
          size={14}
          className={`text-gray-400 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-lime-300" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="mt-2 rounded-2xl bg-[#1a1a1d] border border-white/10 shadow-2xl shadow-black/50 p-3.5 space-y-3 animate-in fade-in zoom-in-95 duration-150">
          {/* Quick Time Presets */}
          <div className="flex flex-wrap gap-1.5">
            {TIME_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  onChange(preset);
                  setIsOpen(false);
                }}
                className={`px-3 py-2 sm:px-2.5 sm:py-1 rounded-lg text-xs sm:text-[11px] font-bold tabular-nums border transition-all cursor-pointer ${
                  value === preset
                    ? "bg-lime-300 text-black border-lime-300"
                    : "bg-white/5 text-gray-300 border-white/10 hover:border-white/20"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          {/* Hour & Minute Columns */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 text-center">
                {language === "en" ? "Hour" : "Jam"}
              </p>
              <div className="max-h-40 overflow-y-auto custom-scrollbar space-y-1 pr-1">
                {HOURS.map((hour) => {
                  const isActive = value && hour === selectedHour;
                  return (
                    <button
                      key={hour}
                      type="button"
                      onClick={() => handleSelectHour(hour)}
                      className={`w-full py-2.5 sm:py-1.5 rounded-lg text-sm sm:text-xs font-bold tabular-nums transition-all cursor-pointer ${
                        isActive
                          ? "bg-lime-300 text-black font-black"
                          : "text-gray-300 hover:bg-white/10"
                      }`}
                    >
                      {hour}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 text-center">
                {language === "en" ? "Minute" : "Menit"}
              </p>
              <div className="max-h-40 overflow-y-auto custom-scrollbar space-y-1 pr-1">
                {MINUTES.map((minute) => {
                  const isActive = value && minute === selectedMinute;
                  return (
                    <button
                      key={minute}
                      type="button"
                      onClick={() => handleSelectMinute(minute)}
                      className={`w-full py-2.5 sm:py-1.5 rounded-lg text-sm sm:text-xs font-bold tabular-nums transition-all cursor-pointer ${
                        isActive
                          ? "bg-lime-300 text-black font-black"
                          : "text-gray-300 hover:bg-white/10"
                      }`}
                    >
                      {minute}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-white/5 flex justify-end">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-3 py-1 rounded-lg bg-lime-300/15 text-lime-300 border border-lime-300/25 text-[11px] font-bold hover:bg-lime-300 hover:text-black transition-all cursor-pointer"
            >
              {language === "en" ? "Done" : "Selesai"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
