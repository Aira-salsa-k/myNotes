import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Edit2,
  Trash2,
  CheckCircle,
  Circle,
  GripVertical,
  Link2,
  ArrowUpRight,
  X,
} from "lucide-react";
import { ChainProgress } from "./ChainProgress";
import { useGoalStore } from "../stores/useGoalStore";
import { mergeGoalLists } from "../stores/goal/createGoalCrudSlice";
import { usePomodoroStore } from "../stores/usePomodoroStore";
import { useRoutineStore } from "../stores/useRoutineStore";
import { useLanguageStore } from "../stores/useLanguageStore";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  computeChainProgress,
  getIsoWeekInfo,
  isGoalCompletedForContext,
} from "../utils/goalPeriodUtils";

export const GoalCard = ({ goal, onEdit, isDragging, isOverlay }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [confirmDeleteChain, setConfirmDeleteChain] = useState(false);
  const isFocused = useGoalStore((state) => state.focusedGoalId === goal.id) && !isOverlay;
  const cardRef = useRef(null);

  // Notifikasinya diklik: bawa kartu ini ke tengah layar
  useEffect(() => {
    if (!isFocused) return undefined;
    const timer = setTimeout(() => {
      const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      cardRef.current?.scrollIntoView({
        block: "center",
        behavior: isReduced ? "auto" : "smooth",
      });
    }, 150); // setelah kolom terbuka dan sidebar mulai menutup
    return () => clearTimeout(timer);
  }, [isFocused]);

  const goals = useGoalStore((state) => state.goals);
  const archivedGoals = useGoalStore((state) => state.archivedGoals);
  const completedChainGoals = useGoalStore(
    (state) => state.completedChainGoals
  );
  const categories = useGoalStore((state) => state.categories);
  const selectedWeekStart = useGoalStore((state) => state.selectedWeekStart);
  const selectedDailyDate = useGoalStore((state) => state.selectedDailyDate);
  const deleteGoal = useGoalStore((state) => state.deleteGoal);
  const deleteGoalChain = useGoalStore((state) => state.deleteGoalChain);
  const toggleGoalCompletionForContext = useGoalStore(
    (state) => state.toggleGoalCompletionForContext
  );
  const setSelectedTimeframe = useGoalStore(
    (state) => state.setSelectedTimeframe
  );
  const setSelectedYear = useGoalStore((state) => state.setSelectedYear);
  const setCurrentView = useGoalStore((state) => state.setCurrentView);

  const routines = useRoutineStore((state) => state.routines);
  const routineLogs = useRoutineStore((state) => state.routineLogs);
  const { t } = useLanguageStore();

  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: goal.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: isOverlay ? "none" : transition,
    opacity: isDragging ? 0.3 : 1,
    zIndex: isOverlay ? 999 : 1,
  };

  const activeWeekKey = useMemo(
    () => getIsoWeekInfo(selectedWeekStart).key,
    [selectedWeekStart]
  );

  const isEffectiveComplete = useMemo(
    () =>
      isGoalCompletedForContext(goal, {
        activeWeekKey,
        activeDateKey: selectedDailyDate,
      }),
    [goal, activeWeekKey, selectedDailyDate]
  );

  const isConnected = goal.mode === "connected" && Boolean(goal.chainId);

  const chainProgress = useMemo(() => {
    if (!isConnected || goal.level !== "yearly") return null;
    return computeChainProgress({
      chainId: goal.chainId,
      goals: mergeGoalLists(goals, completedChainGoals, archivedGoals),
      routines,
      routineLogs,
    });
  }, [
    isConnected,
    goal.level,
    goal.chainId,
    goals,
    completedChainGoals,
    archivedGoals,
    routines,
    routineLogs,
  ]);

  const parentTitle = useMemo(() => {
    if (!isConnected || goal.level === "yearly") return null;
    if (goal.rootGoalTitle) return goal.rootGoalTitle;
    const root = goals.find((g) => g.id === goal.rootGoalId);
    return root?.title || null;
  }, [isConnected, goal.level, goal.rootGoalTitle, goal.rootGoalId, goals]);

  const recurringDoneCount = Array.isArray(goal.completedPeriods)
    ? goal.completedPeriods.length
    : 0;

  // Resolve color from dynamic categories
  const customCat = categories?.find((c) => c.name === goal.category);
  const resolvedColor = customCat ? customCat.color : null;

  const handleJumpToRoot = (e) => {
    e.stopPropagation();
    if (goal.targetYear) {
      setSelectedYear(goal.targetYear);
    }
    setSelectedTimeframe("Yearly");
  };

  const handleJumpToRoutine = (e) => {
    e.stopPropagation();
    setCurrentView("routine");
  };

  const handleTrashClick = (e) => {
    e.stopPropagation();
    if (isConnected) {
      setConfirmDeleteChain(true);
      setIsExpanded(true);
      return;
    }
    deleteGoal(goal.id);
  };

  return (
    <div
      ref={(node) => {
        setNodeRef(node);
        cardRef.current = node;
      }}
      style={{
        ...style,
        // Let the browser pan (scroll) on swipe; drag starts on long-press
        touchAction: "manipulation",
      }}
      {...attributes}
      {...listeners}
      onClick={() => setIsExpanded(!isExpanded)}
      className={`goal-card-surface group relative border flex flex-col h-max rounded-2xl px-4 pt-4 pb-2.5 cursor-pointer transition-all duration-300
        ${
          isEffectiveComplete
            ? isExpanded || isFocused
              ? "bg-white/[0.07] backdrop-blur-xl border-white/20 opacity-100 grayscale-0 saturate-100"
              : "bg-black/40 backdrop-blur-xl border-white/5 opacity-40 grayscale saturate-0 hover:bg-white/[0.07] hover:border-white/20 hover:opacity-100 hover:grayscale-0 hover:saturate-100"
            : `bg-white/[0.035] backdrop-blur-xl border-white/10 hover:bg-white/[0.07] hover:border-white/20 ${
                isExpanded ? "bg-white/[0.07] border-white/20" : ""
              }`
        }
        ${isFocused ? "ring-2 ring-lime-300 ring-offset-4 ring-offset-[#141416]" : ""}
        ${isOverlay ? "scale-105 shadow-2xl shadow-lime-300/20 cursor-grabbing" : "cursor-grab active:cursor-grabbing"}`}
    >
      {/* Visual background indicator for whole-card drag */}
      {!isEffectiveComplete && (
        <div className="absolute top-2 right-2 opacity-40 lg:opacity-0 lg:group-hover:opacity-40 transition-opacity">
          <GripVertical size={14} className="text-gray-400" />
        </div>
      )}

      {/* Category & Connected Badges */}
      <div className="absolute top-3 left-3 right-7 flex items-center gap-1.5 flex-wrap">
        <div
          className={`flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold jakarta-text tracking-wide transition-colors duration-300 ${
            resolvedColor || "text-gray-400 border-gray-400/20 bg-gray-400/10"
          }`}
        >
          <Bookmark size={10} fill="currentColor" />
          <span className="truncate max-w-[110px]">{goal.category}</span>
        </div>

        {isConnected && (
          <div
            className="flex items-center gap-1 px-2 py-0.5 rounded-full border border-lime-300/25 bg-lime-300/10 text-lime-300 text-[10px] font-bold jakarta-text"
            title={t("goal.chain_badge")}
          >
            <Link2 size={10} />
            {goal.level === "yearly" && <span>{t("goal.chain_badge")}</span>}
            {(goal.recurrence === "weekly" || goal.recurrence === "daily") &&
              recurringDoneCount > 0 && <span>{recurringDoneCount}x</span>}
          </div>
        )}
      </div>

      <div className="mt-7 flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3
            className={`text-sm font-bold leading-snug pr-4 jakarta-text text-white transition-colors duration-300 ${
              isEffectiveComplete ? "line-through decoration-current/40" : ""
            }`}
          >
            {goal.title}
          </h3>
        </div>

        {/* Parent Breadcrumb for Monthly / Weekly / Daily Connected Cards */}
        {parentTitle && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="flex items-center"
          >
            <button
              type="button"
              onClick={handleJumpToRoot}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-lime-300/80 hover:text-lime-300 transition-colors truncate max-w-full"
              title={parentTitle}
            >
              <span className="opacity-60">↳</span>
              <span className="truncate">{parentTitle}</span>
              <ArrowUpRight size={10} className="shrink-0 opacity-70" />
            </button>
          </div>
        )}

        {goal.description && (
          <p className="text-xs leading-relaxed line-clamp-2 group-hover:line-clamp-none transition-all jakarta-text text-gray-500">
            {goal.description}
          </p>
        )}

        {chainProgress && (
          <ChainProgress progress={chainProgress} onOpenRoutine={handleJumpToRoutine} />
        )}
      </div>

      {/* Inline Chain Delete Confirmation */}
      {confirmDeleteChain && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="mt-3 p-2.5 rounded-xl bg-red-500/10 border border-red-500/25 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold text-red-300 leading-snug">
              {t("goal.delete_chain_prompt")}
            </p>
            <button
              type="button"
              onClick={() => setConfirmDeleteChain(false)}
              className="text-gray-400 hover:text-white p-0.5"
            >
              <X size={12} />
            </button>
          </div>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                setConfirmDeleteChain(false);
                deleteGoal(goal.id);
              }}
              className="w-full py-1.5 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[10px] font-bold transition-colors"
            >
              {t("goal.delete_only_this")}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmDeleteChain(false);
                deleteGoalChain(goal.chainId);
              }}
              className="w-full py-1.5 px-2.5 rounded-lg bg-red-500/25 hover:bg-red-500/40 text-red-300 border border-red-500/30 text-[10px] font-bold transition-colors"
            >
              {t("goal.delete_entire_chain")}
            </button>
          </div>
        </div>
      )}

      {/* Actions (Hidden normally, expand on hover) */}
      <div
        className={`grid transition-[grid-template-rows] duration-300 pointer-events-auto ${
          isExpanded || isFocused
            ? "grid-rows-[1fr]"
            : "grid-rows-[0fr] group-hover:grid-rows-[1fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div
            className={`mt-3 pt-3 border-t border-white/5 flex items-center justify-end transition-opacity duration-300 delay-100 ${
              isExpanded || isFocused ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          >
            <div
              className="flex items-center gap-2"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(goal);
                }}
                className="p-2 rounded-xl bg-white/5 text-gray-400 hover:bg-lime-300/20 hover:text-lime-300 transition-all border border-white/5"
              >
                <Edit2 size={16} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  usePomodoroStore.getState().setActiveGoal(goal);
                }}
                className="p-2 rounded-xl bg-white/5 text-gray-400 hover:bg-lime-300/20 hover:text-lime-300 transition-all border border-white/5"
                title="Start Pomodoro"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </button>
              <button
                type="button"
                onClick={handleTrashClick}
                className="p-2 rounded-xl bg-white/5 text-gray-400 hover:bg-red-500/20 hover:text-red-400 transition-all border border-white/5"
              >
                <Trash2 size={16} />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleGoalCompletionForContext(goal.id);
                }}
                className={`p-2 rounded-xl transition-all border ${
                  isEffectiveComplete
                    ? "bg-lime-300/15 text-lime-300 border-lime-300/30 hover:bg-lime-300/25"
                    : "bg-white/5 text-gray-400 border-white/5 hover:text-lime-300 hover:bg-lime-300/20"
                }`}
                title="Mark complete"
              >
                {isEffectiveComplete ? (
                  <CheckCircle size={16} />
                ) : (
                  <Circle size={16} />
                )}
              </button>
            </div>
          </div>
          <p className="pt-1 flex justify-end text-[10px] text-neutral-500 font-mono uppercase tracking-wider">
            {new Date(goal.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>
    </div>
  );
};
