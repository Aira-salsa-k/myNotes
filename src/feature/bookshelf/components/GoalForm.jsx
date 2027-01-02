import React, { useState } from "react";
import {
  X,
  Save,
  Edit2,
  Trash2,
  Link2,
  Sparkles,
  FileEdit,
} from "lucide-react";
import {
  useGoalStore,
  TIMEFRAME_PERIODS,
  UNASSIGNED_PERIOD,
} from "../stores/useGoalStore";
import { useRoutineStore } from "../stores/useRoutineStore";
import { useLanguageStore } from "../stores/useLanguageStore";
import { ReminderFields } from "./ReminderFields";
import { ConnectedGoalFields } from "./ConnectedGoalFields";
import { DEFAULT_REMINDER, isReminderValid } from "../utils/reminder";
import { standaloneGoalSchema } from "../schemas/goalSchema";
import {
  MONTH_KEYS,
  buildConnectedDataFromChain,
} from "../utils/goalPeriodUtils";

const COLOR_OPTIONS = [
  "text-cyan-400 border-cyan-400/20 bg-cyan-400/10",
  "text-indigo-400 border-indigo-400/20 bg-indigo-400/10",
  "text-amber-200 border-amber-400/20 bg-amber-400/10",
  "text-rose-400 border-rose-400/20 bg-rose-400/10",
  "text-emerald-400 border-emerald-400/20 bg-emerald-400/10",
  "text-fuchsia-400 border-fuchsia-400/20 bg-fuchsia-400/10",
  "text-lime-300 border-lime-300/20 bg-lime-300/10",
];

const createInitialConnectedData = (
  selectedYear,
  defaultCategory = "Work",
  seedGoal = null
) => ({
  mode: "connected",
  category: seedGoal?.category || defaultCategory,
  targetYear:
    seedGoal?.targetYear || selectedYear || new Date().getFullYear(),
  description: seedGoal?.description || "",
  yearlyTitle: seedGoal?.title || "",
  monthly: {
    enabled: true,
    title: "",
    initialTemplateTitle: "",
    scope: "all",
    months: [...MONTH_KEYS],
  },
  weekly: {
    enabled: true,
    title: "",
    period: UNASSIGNED_PERIOD,
  },
  daily: {
    enabled: false,
    title: "",
    period: "Malam",
  },
  routine: {
    enabled: true,
    title: "",
  },
  reminder: seedGoal?.reminder || undefined,
});

export const GoalForm = ({ editData, onCloseEdit }) => {
  const {
    addGoal,
    updateGoal,
    addConnectedGoalChain,
    updateConnectedGoalChain,
    getAllKnownGoals,
    selectedTimeframe,
    selectedYear,
    categories,
    addCategory,
    updateCategory,
    deleteCategory,
  } = useGoalStore();
  const routines = useRoutineStore((state) => state.routines);
  const { t, language } = useLanguageStore();

  const defaultCategory = categories?.[0]?.name || "Work";
  const isExistingConnectedGoal = Boolean(
    editData?.mode === "connected" && editData?.chainId
  );
  const isChildConnectedCard =
    isExistingConnectedGoal && editData?.level && editData.level !== "yearly";

  // Active editor mode: "standalone" (single card) | "connected" (full chain)
  const [editorMode, setEditorMode] = useState(() =>
    isExistingConnectedGoal ? "connected" : "standalone"
  );
  const [reminderError, setReminderError] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState(() =>
    editData
      ? {
          ...editData,
          mode: editData.mode || "standalone",
        }
      : {
          mode: "standalone",
          title: "",
          description: "",
          category: defaultCategory,
          timeframe: selectedTimeframe || "Daily",
          period: UNASSIGNED_PERIOD,
          isComplete: false,
        }
  );

  const [connectedData, setConnectedData] = useState(() => {
    if (isExistingConnectedGoal) {
      return buildConnectedDataFromChain({
        chainId: editData.chainId,
        // Include completed chain members so done months/yearly are not
        // treated as missing (which would drop or duplicate them on save)
        goals: getAllKnownGoals(),
        routines,
        fallbackGoal: editData,
        defaultYear: selectedYear,
        defaultCategory,
      });
    }
    return createInitialConnectedData(selectedYear, defaultCategory, editData);
  });

  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState(COLOR_OPTIONS[0]);

  const activeCategory =
    editorMode === "connected" ? connectedData.category : formData.category;

  const setActiveCategory = (catName) => {
    if (editorMode === "connected") {
      setConnectedData((prev) => ({ ...prev, category: catName }));
    } else {
      setFormData((prev) => ({ ...prev, category: catName }));
    }
  };

  const activeReminder =
    editorMode === "connected" ? connectedData.reminder : formData.reminder;

  const setActiveReminder = (reminder) => {
    setReminderError(false);
    if (editorMode === "connected") {
      setConnectedData((prev) => ({ ...prev, reminder }));
    } else {
      setFormData((prev) => ({ ...prev, reminder }));
    }
  };

  const handleSwitchMode = (nextMode) => {
    setFieldErrors({});
    setReminderError(false);
    if (
      nextMode === "connected" &&
      !isExistingConnectedGoal &&
      !connectedData.yearlyTitle.trim() &&
      formData.title.trim()
    ) {
      setConnectedData((prev) => ({
        ...prev,
        yearlyTitle: formData.title,
        description: prev.description || formData.description || "",
        category: formData.category || prev.category,
      }));
    }
    setEditorMode(nextMode);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});

    if (!isReminderValid(activeReminder)) {
      setReminderError(true);
      return;
    }

    if (editorMode === "connected") {
      setIsSubmitting(true);
      const result = isExistingConnectedGoal
        ? await updateConnectedGoalChain(editData.chainId, connectedData, {
            initialMonthlyTemplateTitle:
              connectedData.monthly.initialTemplateTitle || "",
          })
        : await addConnectedGoalChain(connectedData, {
            convertFromGoalId: editData?.id || null,
          });
      setIsSubmitting(false);

      if (!result.success) {
        const errMap = {};
        (result.issues || []).forEach((issue) => {
          const pathKey = issue.path.join(".");
          if (pathKey && !errMap[pathKey]) {
            errMap[pathKey] = issue.message;
          }
        });
        if (Object.keys(errMap).length === 0 || errMap.targetYear) {
          errMap._form =
            errMap.targetYear || result.error || "Gagal menyimpan goal.";
        }
        setFieldErrors(errMap);
        return;
      }

      onCloseEdit();
      return;
    }

    const parsedStandalone = standaloneGoalSchema.safeParse({
      ...formData,
      mode: "standalone",
    });

    if (!parsedStandalone.success) {
      const firstIssue = parsedStandalone.error.issues[0];
      const msg = firstIssue?.message || "Data tidak valid";
      setFieldErrors(
        firstIssue?.path?.[0] === "title" ? { title: msg } : { _form: msg }
      );
      return;
    }

    setIsSubmitting(true);
    if (editData) {
      // Only send fields the form can edit, so completion state toggled
      // elsewhere while the modal was open (isComplete, completedPeriods)
      // is never overwritten by the stale copy held in formData.
      const parsed = parsedStandalone.data;
      await updateGoal(editData.id, {
        title: parsed.title,
        description: parsed.description,
        category: parsed.category,
        timeframe: parsed.timeframe,
        period: parsed.period,
        mode: isExistingConnectedGoal ? "connected" : "standalone",
        ...(formData.reminder !== undefined
          ? { reminder: formData.reminder }
          : {}),
      });
    } else {
      await addGoal({
        ...formData,
        mode: "standalone",
        title: parsedStandalone.data.title,
      });
    }
    setIsSubmitting(false);
    onCloseEdit();
  };

  const handleSaveCategory = () => {
    if (!newCatName.trim()) return;

    if (editingCategoryId) {
      updateCategory(editingCategoryId, {
        name: newCatName.trim(),
        color: newCatColor,
      });
    } else {
      addCategory({ name: newCatName.trim(), color: newCatColor });
      setActiveCategory(newCatName.trim());
    }

    setIsAddingCategory(false);
    setEditingCategoryId(null);
    setNewCatName("");
  };

  const startEditCategory = (cat) => {
    setEditingCategoryId(cat.id);
    setNewCatName(cat.name);
    setNewCatColor(cat.color);
    setIsAddingCategory(true);
  };

  const handleDeleteCategory = (catId) => {
    deleteCategory(catId);
  };

  const timeframes = ["Yearly", "Monthly", "Weekly", "Daily"];

  const singleCardPeriodOptions = isExistingConnectedGoal
    ? [UNASSIGNED_PERIOD, ...(TIMEFRAME_PERIODS[formData.timeframe] || [])]
    : [];

  const isConnectedMode = editorMode === "connected";

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-[#1a1a1d] border border-white/10 border-b-0 sm:border-b rounded-t-3xl sm:rounded-3xl w-full sm:w-[28rem] ${
        isConnectedMode ? "lg:w-[min(66rem,calc(100vw-4rem))]" : ""
      } max-h-[92dvh] sm:max-h-[88vh] flex flex-col overflow-hidden shadow-2xl`}
    >
      {/* Grab handle (phones: the form is a bottom sheet) */}
      <div
        aria-hidden="true"
        className="sm:hidden mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-white/15"
      />
      {/* Fixed Header */}
      <div className={`px-4 sm:px-6 pt-3 sm:pt-5 pb-4 border-b border-white/5 shrink-0 space-y-3.5 sm:space-y-4 ${
          isConnectedMode ? "lg:px-8" : ""
        }`}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-lime-300" />
            <span>{editData ? t("goal.edit") : t("goal.new")}</span>
          </h2>
          <button
            type="button"
            onClick={onCloseEdit}
            aria-label={t("action.cancel")}
            className="p-2 -mr-2 hover:bg-white/5 rounded-full transition-colors text-gray-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Mode / Edit Scope Tabs */}
        {isExistingConnectedGoal ? (
          isChildConnectedCard && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-white/5 border border-white/10 lg:max-w-md">
              <button
                type="button"
                onClick={() => handleSwitchMode("connected")}
                className={`flex items-center justify-center gap-2 min-h-10 py-2 px-3 rounded-xl text-xs sm:text-xs font-bold leading-tight transition-all ${
                  editorMode === "connected"
                    ? "bg-lime-300 text-black shadow-sm"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <Link2 size={14} />
                <span>{t("goal.edit_scope_chain")}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode("standalone")}
                className={`flex items-center justify-center gap-2 min-h-10 py-2 px-3 rounded-xl text-xs sm:text-xs font-bold leading-tight transition-all ${
                  editorMode === "standalone"
                    ? "bg-lime-300 text-black shadow-sm"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <FileEdit size={14} />
                <span className="truncate">
                  {t("goal.edit_scope_single")}
                  {editData.period && editData.period !== UNASSIGNED_PERIOD
                    ? ` (${editData.period})`
                    : ""}
                </span>
              </button>
            </div>
          )
        ) : (
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-white/5 border border-white/10 lg:max-w-md">
            <button
              type="button"
              onClick={() => handleSwitchMode("standalone")}
              className={`flex items-center justify-center gap-2 min-h-11 py-2.5 px-3 rounded-xl text-[13px] sm:text-xs font-bold leading-tight transition-all ${
                editorMode === "standalone"
                  ? "bg-lime-300 text-black shadow-sm"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Sparkles size={14} />
              <span>{t("goal.mode_standalone")}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode("connected")}
              className={`flex items-center justify-center gap-2 min-h-11 py-2.5 px-3 rounded-xl text-[13px] sm:text-xs font-bold leading-tight transition-all ${
                editorMode === "connected"
                  ? "bg-lime-300 text-black shadow-sm"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Link2 size={14} />
              <span>{t("goal.mode_connected")}</span>
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Body */}
      {/* Desktop, mode terkoneksi: pengaturan di kiri (baris 1-3), langkah goal di kanan */}
      <div
        className={`px-4 sm:px-6 py-5 overflow-y-auto overscroll-contain custom-scrollbar flex-1 space-y-6 sm:space-y-5 ${
          isConnectedMode
            ? "lg:grid lg:grid-cols-[19rem_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:gap-x-10 lg:gap-y-7 lg:space-y-0 lg:px-8 lg:py-7"
            : ""
        }`}
      >
        {/* Shared Category Picker */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-[0.08em]">
              {t("goal.category_label")}
            </label>
            <button
              type="button"
              onClick={() => {
                setIsAddingCategory(!isAddingCategory);
                setEditingCategoryId(null);
                setNewCatName("");
              }}
              className="-my-1.5 py-1.5 text-xs text-lime-300 font-bold hover:underline"
            >
              {isAddingCategory
                ? t("goal.cancel_category")
                : t("goal.new_category")}
            </button>
          </div>

          {isAddingCategory && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 mb-3 flex flex-col gap-3">
              <input
                type="text"
                placeholder={t("goal.category_placeholder")}
                value={newCatName}
                maxLength={50}
                onChange={(e) => setNewCatName(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-gray-500 outline-none focus:border-lime-300/40"
              />
              <div className="flex flex-wrap gap-2">
                {COLOR_OPTIONS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setNewCatColor(color)}
                    aria-label={color}
                    className={`w-8 h-8 sm:w-6 sm:h-6 rounded-full border-2 ${color} ${
                      newCatColor === color
                        ? "border-white scale-110"
                        : "border-transparent"
                    } transition-transform`}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between pt-1">
                {editingCategoryId ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleDeleteCategory(editingCategoryId);
                      setIsAddingCategory(false);
                    }}
                    className="text-red-400 hover:text-red-300 text-xs font-semibold flex items-center gap-1"
                  >
                    <Trash2 size={12} /> {t("action.delete")}
                  </button>
                ) : (
                  <div />
                )}
                <button
                  type="button"
                  onClick={handleSaveCategory}
                  className="bg-lime-300 text-black px-4 py-2.5 sm:px-3.5 sm:py-1.5 rounded-xl text-sm sm:text-xs font-bold hover:bg-lime-400 transition-colors"
                >
                  {editingCategoryId
                    ? t("goal.save_changes")
                    : t("goal.save_category")}
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-0.5">
            {categories.map((cat) => (
              <div key={cat.id} className="relative group">
                <button
                  type="button"
                  onClick={() => setActiveCategory(cat.name)}
                  className={`px-3.5 py-2.5 sm:py-2 rounded-xl border transition-all text-[13px] sm:text-xs font-bold ${
                    activeCategory === cat.name
                      ? cat.color
                      : "bg-white/5 text-gray-400 border-white/10 hover:border-white/20"
                  }`}
                >
                  {cat.name}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    startEditCategory(cat);
                  }}
                  aria-label={t("goal.save_changes")}
                  className="absolute -top-2 -right-2 p-1.5 sm:p-1 rounded-full bg-black/80 text-white border border-white/20 opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 transition-opacity"
                >
                  <Edit2 size={10} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Mode-specific Fields */}
        {editorMode === "connected" ? (
          <ConnectedGoalFields
            data={connectedData}
            onChange={(nextData) => {
              setFieldErrors({});
              setConnectedData(nextData);
            }}
            fieldErrors={fieldErrors}
          />
        ) : (
          <>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-[0.08em] mb-2">
                {t("goal.title_label")}
              </label>
              <input
                type="text"
                required
                placeholder={t("goal.title_placeholder")}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-base sm:text-sm font-medium text-white placeholder-gray-500 focus:outline-none focus:border-lime-300/40 transition-all"
                value={formData.title}
                maxLength={200}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
              />
              {fieldErrors.title && (
                <p className="mt-1.5 text-xs text-red-400">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-[0.08em] mb-2">
                {t("goal.desc_label")}
              </label>
              <textarea
                placeholder={t("goal.desc_placeholder")}
                rows={3}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-base sm:text-sm leading-relaxed text-white placeholder-gray-500 focus:outline-none focus:border-lime-300/40 transition-all resize-none"
                value={formData.description}
                maxLength={2000}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
              />
            </div>

            {isExistingConnectedGoal ? (
              singleCardPeriodOptions.length > 1 && (
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-[0.08em] mb-2">
                    {formData.timeframe === "Weekly"
                      ? t("goal.weekly_column")
                      : formData.timeframe === "Daily"
                        ? t("goal.daily_column")
                        : t("goal.timeframe_label")}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {singleCardPeriodOptions.map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() =>
                          setFormData({ ...formData, period: col })
                        }
                        className={`px-3.5 py-2.5 sm:px-3 sm:py-2 rounded-xl border transition-all text-[13px] sm:text-xs font-bold ${
                          (formData.period || UNASSIGNED_PERIOD) === col
                            ? "bg-lime-300/15 text-lime-300 border-lime-300/30"
                            : "bg-white/5 text-gray-400 border-white/10 hover:border-white/20"
                        }`}
                      >
                        {col === UNASSIGNED_PERIOD ? "Inbox" : col}
                      </button>
                    ))}
                  </div>
                </div>
              )
            ) : (
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-[0.08em] mb-2">
                  {t("goal.timeframe_label")}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {timeframes.map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => {
                        const allowedPeriods = TIMEFRAME_PERIODS[tf] || [];
                        const isPeriodValid =
                          formData.period === UNASSIGNED_PERIOD ||
                          allowedPeriods.includes(formData.period);
                        setFormData({
                          ...formData,
                          timeframe: tf,
                          period: isPeriodValid
                            ? formData.period
                            : UNASSIGNED_PERIOD,
                        });
                      }}
                      className={`px-3 py-3 sm:py-2.5 rounded-xl border transition-all text-[13px] sm:text-xs font-bold text-center ${
                        formData.timeframe === tf
                          ? "bg-lime-300/15 text-lime-300 border-lime-300/30"
                          : "bg-white/5 text-gray-400 border-white/10 hover:border-white/20"
                      }`}
                    >
                      {t(`timeframe.${tf.toLowerCase()}`)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <div className="space-y-5">
          <ReminderFields
            value={{ ...DEFAULT_REMINDER, ...activeReminder }}
            onChange={setActiveReminder}
          />
          {fieldErrors._form && (
            <p className="text-xs text-red-400">{fieldErrors._form}</p>
          )}
          {reminderError && (
            <p className="text-xs text-red-400">
              {language === "en"
                ? "Complete the notification date, day, and time."
                : "Lengkapi tanggal, hari, dan jam notifikasi."}
            </p>
          )}
        </div>
      </div>

      {/* Fixed Footer */}
      <div className={`px-4 sm:px-6 pt-3.5 sm:pt-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:pb-4 border-t border-white/5 shrink-0 flex items-center gap-3 ${
          isConnectedMode ? "lg:justify-end lg:px-8" : ""
        }`}>
        <button
          type="button"
          onClick={onCloseEdit}
          className={`flex-1 px-4 py-3.5 sm:py-3 rounded-xl font-bold text-sm text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors ${isConnectedMode ? "lg:flex-none lg:px-8" : ""}`}
        >
          {t("action.cancel")}
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className={`flex-[1.5] min-w-0 px-4 py-3.5 sm:py-3 rounded-xl font-bold text-sm text-black bg-lime-300 hover:bg-lime-400 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 ${isConnectedMode ? "lg:flex-none lg:px-8" : ""}`}
        >
          <Save size={17} className="shrink-0" />
          <span className="truncate">
            {editorMode === "connected"
              ? isExistingConnectedGoal
                ? t("goal.update_connected")
                : t("goal.save_connected")
              : t("action.save")}
          </span>
        </button>
      </div>
    </form>
  );
};
