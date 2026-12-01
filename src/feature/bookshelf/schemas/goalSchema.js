import { z } from "zod";
import { UNASSIGNED_PERIOD } from "../stores/goal/goalConstants";
import { MONTH_KEYS, resolveMonthsByScope } from "../utils/goalPeriodUtils";

export const GOAL_TIMEFRAMES = ["Yearly", "Monthly", "Weekly", "Daily"];

export const standaloneGoalSchema = z.object({
  mode: z.literal("standalone").default("standalone"),
  title: z.string().trim().min(1, "Judul goal wajib diisi"),
  description: z
    .string()
    .nullish()
    .transform((v) => v ?? ""),
  category: z.string().trim().min(1).default("Work"),
  timeframe: z.enum(["Yearly", "Monthly", "Weekly", "Daily"]).default("Daily"),
  period: z
    .string()
    .nullish()
    .transform((v) => v || UNASSIGNED_PERIOD),
  targetYear: z.preprocess(
    (v) => (v === null || v === "" ? undefined : v),
    z.coerce.number().int().min(2020).max(2100).optional()
  ),
  isComplete: z
    .boolean()
    .nullish()
    .transform((v) => Boolean(v)),
  reminder: z.any().optional(),
});

export const connectedGoalSchema = z
  .object({
    mode: z.literal("connected"),
    category: z.string().trim().min(1, "Kategori wajib dipilih"),
    targetYear: z.coerce.number().int().min(2020).max(2100),
    description: z.string().optional().default(""),
    reminder: z.any().optional(),
    yearlyTitle: z.string().trim().min(1, "Target tahunan wajib diisi"),
    monthly: z.object({
      enabled: z.boolean().default(true),
      title: z.string().default(""),
      scope: z.enum(["remaining", "all", "custom"]).default("all"),
      months: z.array(z.enum(MONTH_KEYS)).default([]),
    }),
    weekly: z.object({
      enabled: z.boolean().default(true),
      title: z.string().default(""),
      period: z.string().default(UNASSIGNED_PERIOD),
    }),
    daily: z.object({
      enabled: z.boolean().default(false),
      title: z.string().default(""),
      period: z.string().default("Malam"),
    }),
    routine: z.object({
      enabled: z.boolean().default(true),
      title: z.string().default(""),
    }),
  })
  .superRefine((data, ctx) => {
    const hasAnyChild =
      data.monthly.enabled ||
      data.weekly.enabled ||
      data.daily.enabled ||
      data.routine.enabled;

    if (!hasAnyChild) {
      ctx.addIssue({
        code: "custom",
        path: ["monthly", "enabled"],
        message:
          "Aktifkan minimal satu jenjang turunan (Bulanan, Mingguan, Harian, atau Daily Routine).",
      });
    }

    if (data.monthly.enabled) {
      if (!data.monthly.title.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["monthly", "title"],
          message: "Judul target bulanan wajib diisi.",
        });
      }
      const resolvedMonths = resolveMonthsByScope(
        data.monthly.scope,
        data.monthly.months,
        data.targetYear
      );
      if (resolvedMonths.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["monthly", "months"],
          message: "Pilih minimal satu bulan.",
        });
      }
    }

    if (data.weekly.enabled && !data.weekly.title.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["weekly", "title"],
        message: "Judul target mingguan wajib diisi.",
      });
    }

    if (data.daily.enabled && !data.daily.title.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["daily", "title"],
        message: "Judul target harian wajib diisi.",
      });
    }

    if (data.routine.enabled && !data.routine.title.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["routine", "title"],
        message: "Judul Daily Routine wajib diisi.",
      });
    }
  });

export const goalFormSchema = z.discriminatedUnion("mode", [
  standaloneGoalSchema,
  connectedGoalSchema,
]);
