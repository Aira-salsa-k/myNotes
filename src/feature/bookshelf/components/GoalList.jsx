import React, { useEffect, useMemo } from "react";
import {
  useGoalStore,
  TIMEFRAME_PERIODS,
  UNASSIGNED_PERIOD,
} from "../stores/useGoalStore";
import { mergeGoalLists } from "../stores/goal/createGoalCrudSlice";
import { GoalCard } from "./GoalCard";
import {
  ClipboardList,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  Trash2,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragOverlay,
  useDroppable,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useLanguageStore } from "../stores/useLanguageStore";
import { useCollapsedColumns } from "../hooks/useCollapsedColumns";
import {
  formatDailyDateLabel,
  formatWeekRangeLabel,
  getIsoWeekInfo,
  getStartOfWeekMondayKey,
  isGoalCompletedForContext,
  parseDateKey,
  toDateKey,
} from "../utils/goalPeriodUtils";

const SortableGoalColumn = ({
  periodId,
  title,
  goals,
  onEdit,
  activeId,
  className = "",
  listClassName = "",
  isCollapsed = false,
  onToggle,
}) => {
  const { setNodeRef } = useDroppable({ id: periodId });
  const { t } = useLanguageStore();

  const periodKeyMap = {
    pagi: "morning",
    siang: "afternoon",
    sore: "evening",
    malam: "night",
    senin: "monday",
    selasa: "tuesday",
    rabu: "wednesday",
    kamis: "thursday",
    jumat: "friday",
    sabtu: "saturday",
    minggu: "sunday",
  };

  const mappedKey = periodKeyMap[title.toLowerCase()] || title.toLowerCase();

  const label =
    t(`period.${mappedKey}`) !== `period.${mappedKey}`
      ? t(`period.${mappedKey}`)
      : title;

  const header = (
    <>
      <span className="flex items-center gap-2">
        {title === "Pagi" && <Sunrise size={14} className="text-lime-300" />}
        {title === "Siang" && <Sun size={14} className="text-lime-300" />}
        {title === "Sore" && <Sunset size={14} className="text-lime-300" />}
        {title === "Malam" && <Moon size={14} className="text-lime-300" />}
        <span className="text-[11px] font-black text-lime-300 uppercase tracking-widest">
          {label}
        </span>
      </span>
      <span className="flex items-center gap-2">
        <span className="text-[11px] text-gray-600 font-bold px-2 py-0.5 rounded-full bg-white/5">
          {goals.length}
        </span>
        {onToggle && (
          <ChevronDown
            size={18}
            className={`text-gray-400 transition-transform duration-200 ${
              isCollapsed ? "" : "rotate-180"
            }`}
          />
        )}
      </span>
    </>
  );

  return (
    <div
      // Saat tertutup, kartu tetap bisa dijatuhkan ke judul kolomnya
      ref={isCollapsed ? setNodeRef : undefined}
      className={`flex flex-col bg-white/[0.02] rounded-3xl border border-white/5 p-4 shrink-0 h-max ${className}`}
    >
      <h2 className={isCollapsed ? "" : "mb-4"}>
        {onToggle ? (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={!isCollapsed}
            className="-m-2 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between rounded-2xl px-3 py-2 cursor-pointer"
          >
            {header}
          </button>
        ) : (
          <span className="flex items-center justify-between px-1">{header}</span>
        )}
      </h2>
      {!isCollapsed && (
        <div
          ref={setNodeRef}
          className={`flex flex-col gap-3 min-h-[150px] ${listClassName}`}
        >
          <SortableContext
            items={goals.map((g) => g.id)}
            strategy={verticalListSortingStrategy}
          >
            {goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onEdit={onEdit}
                isDragging={activeId === goal.id}
              />
            ))}
          </SortableContext>
          {goals.length === 0 && (
            <div className="flex-1 flex items-center justify-center py-10 border border-dashed border-white/5 rounded-2xl">
              <span className="text-[10px] text-gray-700 font-black uppercase tracking-widest">
                {t("goal_list.empty_period")}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const YearlyGrid = ({ selectedYear, goals, onEdit, activeId }) => {
  const { setNodeRef } = useDroppable({ id: `year-${selectedYear}` });
  const { t } = useLanguageStore();

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex items-center gap-2 px-1">
        <h2 className="text-[11px] font-black text-lime-300 uppercase tracking-widest">
          {t("goal_list.yearly_goals")} {selectedYear}
        </h2>
        <span className="text-[11px] text-gray-600 font-bold px-2 py-0.5 rounded-full bg-white/5">
          {goals.length}
        </span>
      </div>
      <div
        ref={setNodeRef}
        className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] content-start gap-4 w-full min-h-[400px] bg-white/[0.01] p-4 rounded-3xl border border-white/5"
      >
        <SortableContext
          items={goals.map((g) => g.id)}
          strategy={verticalListSortingStrategy}
        >
          {goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onEdit={onEdit}
              isDragging={activeId === goal.id}
            />
          ))}
        </SortableContext>
        {goals.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center py-20 border border-dashed border-white/5 rounded-3xl bg-white/[0.01]">
            <span className="text-xs text-gray-700 font-bold uppercase tracking-widest">
              {t("goal_list.empty_year")} {selectedYear}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export const GoalList = ({ onEdit }) => {
  const { t, language } = useLanguageStore();
  const {
    goals,
    archivedGoals,
    completedChainGoals,
    archivedTotalCount,
    hasMoreArchived,
    isArchivedLoading,
    isArchivedLoaded,
    fetchArchivedGoals,
    searchQuery,
    selectedTimeframe,
    updateGoalPeriod,
    selectedYear,
    setSelectedYear,
    selectedWeekStart,
    shiftSelectedWeek,
    resetSelectedWeekToCurrent,
    selectedDailyDate,
    shiftSelectedDailyDate,
    resetSelectedDailyToToday,
  } = useGoalStore();
  const setGoals = useGoalStore((state) => state.setGoals);
  const [activeId, setActiveId] = React.useState(null);
  const { isCompact, collapsed, setColumns } = useCollapsedColumns();

  const getCollapseProps = (periodId) => {
    if (!isCompact) return {};
    const key = `${selectedTimeframe}:${periodId}`;
    const isCollapsed = collapsed.has(key);
    return {
      // Hasil pencarian tidak boleh tersembunyi di kolom yang tertutup
      isCollapsed: isCollapsed && !searchQuery,
      onToggle: () => setColumns([key], !isCollapsed),
    };
  };
  const [isArchiveOpen, setIsArchiveOpen] = React.useState(true);

  // Mouse + Touch (not Pointer): a PointerSensor also fires for touch and
  // starts a drag after 8px, which hijacks swipe-scrolling on tablets. The
  // TouchSensor only drags after a long-press, so a swipe scrolls normally.
  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const activeWeekInfo = useMemo(
    () => getIsoWeekInfo(selectedWeekStart),
    [selectedWeekStart]
  );

  const isViewingCurrentWeek =
    selectedWeekStart === getStartOfWeekMondayKey(new Date());
  const isViewingToday = selectedDailyDate === toDateKey(new Date());

  const activeGoal = useMemo(
    () => goals.find((g) => g.id === activeId),
    [activeId, goals]
  );

  const columns = useMemo(() => {
    return [UNASSIGNED_PERIOD, ...(TIMEFRAME_PERIODS[selectedTimeframe] || [])];
  }, [selectedTimeframe]);
  // Kartu yang disorot tidak boleh tersembunyi di kolom atau arsip yang tertutup
  const focusedGoalId = useGoalStore((state) => state.focusedGoalId);
  useEffect(() => {
    if (!focusedGoalId) return;
    const goal = goals.find((g) => g.id === focusedGoalId);
    if (goal) setColumns([`${goal.timeframe}:${goal.period || UNASSIGNED_PERIOD}`], false);
    else setIsArchiveOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cukup sekali per sorotan
  }, [focusedGoalId]);

  const columnKeys = columns.map((periodId) => `${selectedTimeframe}:${periodId}`);
  const isAllCollapsed = columnKeys.every((key) => collapsed.has(key));

  const filterGoalList = React.useCallback(
    (sourceList, { inboxAcrossYears = false } = {}) => {
      const queryLower = searchQuery.toLowerCase();
      const dailyYear = parseDateKey(selectedDailyDate).getFullYear();

      return sourceList.filter((goal) => {
        const titleText = (goal.title || "").toLowerCase();
        const descText = (goal.description || "").toLowerCase();
        const matchesSearch =
          titleText.includes(queryLower) || descText.includes(queryLower);

        const matchesTimeframe = goal.timeframe === selectedTimeframe;
        if (!matchesSearch || !matchesTimeframe) return false;

        // The Inbox is an unscheduled backlog, not tied to a year: unassigned
        // monthly/weekly/daily goals stay visible after moving to another year.
        if (
          inboxAcrossYears &&
          selectedTimeframe !== "Yearly" &&
          (goal.period || UNASSIGNED_PERIOD) === UNASSIGNED_PERIOD
        ) {
          return true;
        }

        if (selectedTimeframe === "Yearly") {
          return goal.targetYear === selectedYear;
        }
        if (selectedTimeframe === "Monthly") {
          return !goal.targetYear || goal.targetYear === selectedYear;
        }
        if (selectedTimeframe === "Weekly") {
          if (goal.mode === "connected" && goal.targetYear) {
            return goal.targetYear === activeWeekInfo.year;
          }
          return true;
        }
        if (selectedTimeframe === "Daily") {
          if (goal.mode === "connected" && goal.targetYear) {
            return goal.targetYear === dailyYear;
          }
          return true;
        }

        return true;
      });
    },
    [
      searchQuery,
      selectedTimeframe,
      selectedYear,
      activeWeekInfo.year,
      selectedDailyDate,
    ]
  );

  const filteredGoals = useMemo(
    () => filterGoalList(goals, { inboxAcrossYears: true }),
    [filterGoalList, goals]
  );

  const filteredArchivedGoals = useMemo(
    () =>
      filterGoalList(mergeGoalLists(archivedGoals, completedChainGoals)),
    [filterGoalList, archivedGoals, completedChainGoals]
  );

  const periodContext = useMemo(
    () => ({
      activeWeekKey: activeWeekInfo.key,
      activeDateKey: selectedDailyDate,
    }),
    [activeWeekInfo.key, selectedDailyDate]
  );

  const activeGoals = useMemo(
    () =>
      filteredGoals.filter(
        (g) => !isGoalCompletedForContext(g, periodContext)
      ),
    [filteredGoals, periodContext]
  );

  const completedGoals = useMemo(() => {
    const recurringDone = filteredGoals.filter((g) =>
      isGoalCompletedForContext(g, periodContext)
    );
    const seen = new Set(recurringDone.map((g) => g.id));
    const combined = [
      ...recurringDone,
      ...filteredArchivedGoals.filter((g) => !seen.has(g.id)),
    ];
    return [...combined].sort((a, b) => {
      const aTime = new Date(a.completedAt || a.createdAt || 0).getTime();
      const bTime = new Date(b.completedAt || b.createdAt || 0).getTime();
      return bTime - aTime;
    });
  }, [filteredGoals, filteredArchivedGoals, periodContext]);

  const handleToggleArchive = () => {
    const nextOpen = !isArchiveOpen;
    setIsArchiveOpen(nextOpen);
    if (nextOpen && !isArchivedLoaded) {
      fetchArchivedGoals(true);
    }
  };

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragOver = (event) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const draggedGoal = filteredGoals.find((g) => g.id === activeId);
    if (!draggedGoal) return;
    const activeContainer = draggedGoal.period || UNASSIGNED_PERIOD;

    const overGoal = filteredGoals.find((g) => g.id === overId);
    let overContainer = overGoal
      ? overGoal.period || UNASSIGNED_PERIOD
      : columns.includes(overId)
        ? overId
        : null;

    if (
      selectedTimeframe === "Yearly" &&
      !overContainer &&
      overId === `year-${selectedYear}`
    ) {
      overContainer = "Assigned";
    }

    if (overContainer && activeContainer !== overContainer) {
      updateGoalPeriod(activeId, overContainer);
    }
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    if (active.id !== over.id) {
      const overGoal = filteredGoals.find((g) => g.id === over.id);
      if (overGoal) {
        const oldIndex = goals.findIndex((g) => g.id === active.id);
        const newIndex = goals.findIndex((g) => g.id === over.id);

        if (setGoals && oldIndex !== -1 && newIndex !== -1) {
          setGoals(arrayMove(goals, oldIndex, newIndex));
        }
      }
    }
  };

  const renderPeriodToolbar = () => {
    if (selectedTimeframe === "Yearly" || selectedTimeframe === "Monthly") {
      return (
        <div className="flex items-center justify-between gap-4 bg-white/[0.02] border border-white/5 px-6 py-4 rounded-3xl w-max shadow-sm backdrop-blur-xl md:mx-4 lg:mx-8">
          <h3 className="text-[11px] font-black text-gray-500 uppercase tracking-widest mr-2">
            {t("goal_list.select_year")}
          </h3>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedYear(selectedYear - 1)}
              className="p-1.5 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-all bg-white/5 border border-white/5"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="px-4 py-1.5 rounded-xl bg-lime-300/10 border border-lime-300/20 text-lime-300 font-black text-sm w-20 text-center">
              {selectedYear}
            </div>
            <button
              type="button"
              onClick={() => setSelectedYear(selectedYear + 1)}
              className="p-1.5 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-all bg-white/5 border border-white/5"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      );
    }

    if (selectedTimeframe === "Weekly") {
      return (
        <div className="flex flex-wrap items-center gap-3 bg-white/[0.02] border border-white/5 px-5 py-3.5 rounded-3xl w-max max-w-full shadow-sm backdrop-blur-xl md:mx-4 lg:mx-8">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftSelectedWeek(-1)}
              className="p-1.5 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-all bg-white/5 border border-white/5"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="px-4 py-1.5 rounded-xl bg-lime-300/10 border border-lime-300/20 text-lime-300 font-black text-xs whitespace-nowrap">
              {formatWeekRangeLabel(selectedWeekStart, language)}
            </div>
            <button
              type="button"
              onClick={() => shiftSelectedWeek(1)}
              className="p-1.5 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-all bg-white/5 border border-white/5"
            >
              <ChevronRight size={16} />
            </button>
          </div>
          {!isViewingCurrentWeek && (
            <button
              type="button"
              onClick={resetSelectedWeekToCurrent}
              className="px-3 py-1 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-gray-300 transition-colors"
            >
              {t("goal_list.this_week")}
            </button>
          )}
        </div>
      );
    }

    if (selectedTimeframe === "Daily") {
      return (
        <div className="flex flex-wrap items-center gap-3 bg-white/[0.02] border border-white/5 px-5 py-3.5 rounded-3xl w-max max-w-full shadow-sm backdrop-blur-xl md:mx-4 lg:mx-8">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftSelectedDailyDate(-1)}
              className="p-1.5 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-all bg-white/5 border border-white/5"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="px-4 py-1.5 rounded-xl bg-lime-300/10 border border-lime-300/20 text-lime-300 font-black text-xs whitespace-nowrap">
              {formatDailyDateLabel(selectedDailyDate, language)}
            </div>
            <button
              type="button"
              onClick={() => shiftSelectedDailyDate(1)}
              className="p-1.5 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-all bg-white/5 border border-white/5"
            >
              <ChevronRight size={16} />
            </button>
          </div>
          {!isViewingToday && (
            <button
              type="button"
              onClick={resetSelectedDailyToToday}
              className="px-3 py-1 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-gray-300 transition-colors"
            >
              {t("goal_list.today")}
            </button>
          )}
        </div>
      );
    }

    return null;
  };

  const unassignedGoals = activeGoals.filter(
    (g) => (g.period || UNASSIGNED_PERIOD) === UNASSIGNED_PERIOD
  );

  const assignedYearlyGoals = activeGoals.filter(
    (g) => g.period !== UNASSIGNED_PERIOD
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      {isCompact && columns.length > 1 && !searchQuery && (
        <button
          type="button"
          onClick={() => setColumns(columnKeys, !isAllCollapsed)}
          className="relative z-10 mb-4 inline-flex min-h-11 items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 text-xs font-bold text-gray-300 hover:text-lime-300 transition-colors"
        >
          {isAllCollapsed ? (
            <ChevronsUpDown size={16} className="text-lime-300" />
          ) : (
            <ChevronsDownUp size={16} className="text-lime-300" />
          )}
          {isAllCollapsed ? t("goal_list.expand_all") : t("goal_list.collapse_all")}
        </button>
      )}
      <div className="flex flex-col lg:flex-row gap-4 pb-8 items-start relative z-10 w-full">
        {/* Inbox Column - Sticky */}
        <div
          data-tour="inbox"
          className="w-full lg:w-[280px] shrink-0 lg:sticky lg:top-28"
        >
          <SortableGoalColumn
            periodId={UNASSIGNED_PERIOD}
            title="Inbox"
            goals={unassignedGoals}
            onEdit={onEdit}
            activeId={activeId}
            className="w-full shadow-2xl shadow-black/50 border-lime-500/50 lg:max-h-[calc(100vh-8.5rem)]"
            {...getCollapseProps(UNASSIGNED_PERIOD)}
            listClassName="lg:overflow-y-auto lg:overscroll-contain custom-scrollbar lg:pr-1"
          />
        </div>

        {/* Period Columns - Grid */}
        <div className="flex-1 min-w-0 w-full flex flex-col gap-6">
          {renderPeriodToolbar()}

          {filteredGoals.length === 0 && selectedTimeframe !== "Yearly" ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-500 bg-white/5 rounded-3xl border border-dashed border-white/10 md:mx-4 lg:mx-8">
              <ClipboardList size={64} className="mb-4 opacity-20" />
              <p className="text-xl font-medium">
                {t("goal_list.empty_inbox_title")}
              </p>
              <p className="text-sm">{t("goal_list.empty_inbox_desc")}</p>
            </div>
          ) : selectedTimeframe === "Yearly" ? (
            <div className="md:px-4 lg:px-8">
              <YearlyGrid
                selectedYear={selectedYear}
                goals={assignedYearlyGoals}
                onEdit={onEdit}
                activeId={activeId}
              />
            </div>
          ) : (
            <div
              className={`grid gap-5 w-full md:px-4 lg:px-8 ${
                selectedTimeframe === "Daily"
                  ? "grid-cols-1 md:grid-cols-2"
                  : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
              }`}
            >
              {columns.map((colId) => {
                if (colId === UNASSIGNED_PERIOD) return null;

                const columnGoals = activeGoals.filter(
                  (g) => (g.period || UNASSIGNED_PERIOD) === colId
                );
                return (
                  <SortableGoalColumn
                    key={colId}
                    periodId={colId}
                    title={colId}
                    goals={columnGoals}
                    onEdit={onEdit}
                    activeId={activeId}
                    className="w-full"
                    {...getCollapseProps(colId)}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Completed Section Area - Full Width & Lazy-Paginated */}
      {(completedGoals.length > 0 || archivedTotalCount > 0) && (
        <div className="mt-8 pt-8 pb-8 border-t border-white/5 relative z-10 w-full">
          <div className="flex flex-wrap items-center gap-3 mb-6 px-1">
            <div className="p-2 rounded-xl bg-white/5 border border-white/10 text-gray-500">
              <Trash2 size={16} />
            </div>
            <div className="flex flex-col">
              <h2 className="text-sm font-bold text-white tracking-tight">
                {t("goal_list.completed_title")}
              </h2>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest leading-none mt-1">
                {t("goal_list.completed_desc")}
              </p>
            </div>
            <div className="flex-grow h-px bg-white/5 ml-4 hidden sm:block" />
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-[11px] text-gray-500 font-bold px-3 py-1 rounded-full bg-white/5 border border-white/5 shrink-0">
                {isArchivedLoaded ? completedGoals.length : archivedTotalCount}{" "}
                {t("goal_list.completed_badge")}
              </span>
              {archivedTotalCount > 0 && (
                <button
                  type="button"
                  onClick={handleToggleArchive}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full bg-white/5 hover:bg-lime-300/15 border border-white/10 hover:border-lime-300/30 text-gray-300 hover:text-lime-300 transition-all cursor-pointer shrink-0"
                >
                  <span>
                    {isArchiveOpen
                      ? t("goal_list.hide_archive")
                      : t("goal_list.show_archive")}
                  </span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform duration-200 ${
                      isArchiveOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
              )}
            </div>
          </div>

          {isArchiveOpen && completedGoals.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-4">
              {completedGoals.map((goal) => (
                <GoalCard key={goal.id} goal={goal} onEdit={onEdit} />
              ))}
            </div>
          )}

          {isArchiveOpen && isArchivedLoading && (
            <div className="py-6 text-center text-xs font-bold text-gray-500">
              {t("goal_list.loading_archive")}
            </div>
          )}

          {isArchiveOpen && hasMoreArchived && !isArchivedLoading && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => fetchArchivedGoals(false)}
                className="px-5 py-2.5 rounded-2xl bg-white/5 hover:bg-lime-300/15 border border-white/10 hover:border-lime-300/30 text-xs font-bold text-gray-300 hover:text-lime-300 transition-all cursor-pointer"
              >
                {t("goal_list.load_more_archive")}
              </button>
            </div>
          )}
        </div>
      )}

      <DragOverlay>
        {activeGoal ? (
          <GoalCard goal={activeGoal} onEdit={() => {}} isOverlay />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};
