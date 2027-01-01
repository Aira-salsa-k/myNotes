import React, { useEffect } from "react";
import { CheckCircle, Undo2, X } from "lucide-react";
import { useGoalStore } from "../stores/useGoalStore";
import { useLanguageStore } from "../stores/useLanguageStore";
import { usePomodoroStore } from "../stores/usePomodoroStore";

const VISIBLE_MS = 8000;

/** Pesan "Goal selesai · Urungkan" setelah sebuah goal dicentang. */
export const UndoToast = () => {
  const { t } = useLanguageStore();
  const lastCompleted = useGoalStore((state) => state.lastCompleted);
  const isDeleted = useGoalStore((state) => state.deletedGoalIds.has(state.lastCompleted?.id));
  const undoLastCompleted = useGoalStore((state) => state.undoLastCompleted);
  const dismissLastCompleted = useGoalStore((state) => state.dismissLastCompleted);
  const isTimerVisible = usePomodoroStore((state) => Boolean(state.activeGoal));

  useEffect(() => {
    if (!lastCompleted) return undefined;
    const timer = setTimeout(dismissLastCompleted, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [lastCompleted, dismissLastCompleted]);

  return (
    // Pembungkusnya selalu ada supaya pembaca layar mengumumkan isi yang baru
    <div
      role="status"
      onClick={(e) => e.stopPropagation()}
      // Di HP dan tablet, panel pomodoro memakai tempat di bagian bawah layar
      className={`pointer-events-none fixed inset-x-4 z-[115] flex justify-center ${
        isTimerVisible ? "top-4 xl:top-auto xl:bottom-8" : "bottom-4 sm:bottom-8"
      }`}
    >
      {lastCompleted && !isDeleted && (
        <div className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-lime-300/30 bg-[#1a1a1d] py-2 pl-4 pr-2 shadow-2xl animate-smooth-enter">
          <CheckCircle size={18} className="shrink-0 text-lime-300" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white">{t("goal.completed_toast")}</p>
            <p className="truncate text-xs text-gray-400">{lastCompleted.title}</p>
          </div>
          <button
            type="button"
            onClick={undoLastCompleted}
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-lime-300/10 px-3 text-sm font-bold text-lime-300 transition-colors hover:bg-lime-300/20"
          >
            <Undo2 size={16} /> {t("goal.undo")}
          </button>
          <button
            type="button"
            onClick={dismissLastCompleted}
            aria-label={t("goal.dismiss")}
            className="flex h-11 w-9 shrink-0 items-center justify-center rounded-xl text-gray-400 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
};
