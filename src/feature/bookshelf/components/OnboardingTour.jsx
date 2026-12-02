import React, { useEffect, useRef, useState } from "react";
import { useGoalStore } from "../stores/useGoalStore";
import { useLanguageStore } from "../stores/useLanguageStore";
import { TOUR_STEPS } from "./tourSteps";
import {
  GoalDemoWidget,
  PomodoroDemoWidget,
  RoutineDemoWidget,
} from "./TourDemos";

const SIDEBAR_TARGETS = ["timeframes", "pomodoro", "routine"];
const GAP = 14;

// Taruh kartu di samping target, kalau tidak muat di bawah atau di atasnya
const getCardPosition = (rect, width, height) => {
  const maxLeft = window.innerWidth - width - GAP;
  const maxTop = window.innerHeight - height - GAP;
  const clamp = (value, max) => Math.max(GAP, Math.min(value, max));

  if (!rect) return { left: clamp(maxLeft / 2, maxLeft), top: clamp(maxTop / 2, maxTop) };
  if (rect.right + GAP <= maxLeft) {
    return { left: rect.right + GAP, top: clamp(rect.top, maxTop) };
  }
  const below = rect.bottom + GAP;
  return {
    left: clamp(rect.left, maxLeft),
    top: below <= maxTop ? below : clamp(rect.top - height - GAP, maxTop),
  };
};

export const OnboardingTour = ({ onClose }) => {
  const language = useLanguageStore((state) => state.language);
  const [index, setIndex] = useState(0);
  const [layout, setLayout] = useState(null);
  const cardRef = useRef(null);
  const step = TOUR_STEPS[index];
  const text = step[language] || step.id;
  const isLast = index === TOUR_STEPS.length - 1;
  const isEn = language === "en";

  useEffect(() => {
    const { setCurrentView, setSelectedTimeframe, setSidebarOpen } = useGoalStore.getState();
    if (step.view === "Yearly") setSelectedTimeframe("Yearly");
    else if (step.view) setCurrentView(step.view);

    // Di layar kecil sidebar menutupi konten, jadi hanya dibuka saat dibutuhkan
    if (SIDEBAR_TARGETS.includes(step.target)) setSidebarOpen(true);
    else if (window.innerWidth < 1024) setSidebarOpen(false);

    let scrolled = false;
    const measure = () => {
      const element = step.target && document.querySelector(`[data-tour="${step.target}"]`);
      if (element && !scrolled) {
        element.scrollIntoView({ block: "nearest" });
        scrolled = true;
      }
      const rect = element ? element.getBoundingClientRect() : null;
      const card = cardRef.current;
      if (!card) return;
      setLayout({
        rect,
        card: getCardPosition(rect, card.offsetWidth, card.offsetHeight),
      });
    };

    // Diukur berkala karena sidebar dan halaman bergerak dengan animasi
    const interval = setInterval(measure, 150);
    window.addEventListener("resize", measure);
    return () => {
      clearInterval(interval);
      window.removeEventListener("resize", measure);
    };
  }, [step]);

  const rect = layout?.rect;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={text.title}
      className="fixed inset-0 z-[200]"
      onClick={(e) => e.stopPropagation()}
    >
      {rect ? (
        <div
          className="fixed rounded-2xl border-2 border-lime-300 pointer-events-none transition-all duration-300 shadow-[0_0_0_9999px_rgba(0,0,0,0.75)]"
          style={{
            left: rect.left - 6,
            top: rect.top - 6,
            width: rect.width + 12,
            height: rect.height + 12,
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-black/75" />
      )}

      <div
        ref={cardRef}
        className="fixed w-[min(430px,calc(100vw-28px))] max-h-[calc(100vh-28px)] overflow-y-auto custom-scrollbar bg-[#1c1c1f] border border-white/10 rounded-3xl p-6 shadow-2xl transition-all duration-300"
        style={layout ? layout.card : { visibility: "hidden" }}
      >
        <div className="flex items-center justify-between gap-3 mb-3">
          <span className="text-[11px] font-black text-lime-300 uppercase tracking-widest tabular-nums">
            {index + 1} / {TOUR_STEPS.length}
          </span>
          <div className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden max-w-[140px]">
            <div
              className="h-full rounded-full bg-lime-300 transition-all duration-300"
              style={{ width: `${((index + 1) / TOUR_STEPS.length) * 100}%` }}
            />
          </div>
        </div>

        <h3 className="text-lg font-black text-white tracking-tight leading-snug">
          {text.title}
        </h3>

        <div className="mt-3 space-y-2.5 text-[13px] sm:text-sm leading-relaxed text-gray-300">
          {(text.paragraphs || [text.body]).map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        {step.demo === "goal" && <GoalDemoWidget language={language} />}
        {step.demo === "pomodoro" && <PomodoroDemoWidget language={language} />}
        {step.demo === "routine" && (
          <RoutineDemoWidget key={language} language={language} />
        )}

        <div className="mt-6 pt-4 border-t border-white/5 flex items-center gap-2">
          {!isLast && (
            <button
              type="button"
              onClick={() => onClose(false)}
              className="text-xs font-bold text-gray-500 hover:text-white transition-colors cursor-pointer"
            >
              {isEn ? "Skip" : "Lewati"}
            </button>
          )}
          <div className="flex-1" />
          {index > 0 && (
            <button
              type="button"
              onClick={() => setIndex(index - 1)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
            >
              {isEn ? "Back" : "Kembali"}
            </button>
          )}
          <button
            type="button"
            autoFocus
            onClick={() => (isLast ? onClose(true) : setIndex(index + 1))}
            className="px-5 py-2.5 rounded-xl text-xs font-black text-black bg-lime-300 hover:bg-lime-400 transition-colors cursor-pointer"
          >
            {isLast ? (isEn ? "Start" : "Mulai") : isEn ? "Next" : "Lanjut"}
          </button>
        </div>
      </div>
    </div>
  );
};
