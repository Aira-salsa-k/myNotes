import { z } from "zod";

const toSafeInt = (val, fallback = 0) => {
  if (val === "" || val === null || val === undefined) return fallback;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
};

export const pomodoroTimeEditSchema = z.object({
  hours: z.preprocess((val) => toSafeInt(val, 0), z.number().int().min(0).max(999)),
  minutes: z.preprocess((val) => toSafeInt(val, 0), z.number().int().min(0).max(59)),
});

export const pomodoroTimerDurationSchema = z.object({
  workMinutes: z.preprocess(
    (val) => toSafeInt(val, 25),
    z.number().int().min(1, "Minimal 1 menit").max(999, "Maksimal 999 menit")
  ),
  breakMinutes: z.preprocess(
    (val) => toSafeInt(val, 5),
    z.number().int().min(1, "Minimal 1 menit").max(999, "Maksimal 999 menit")
  ),
});

export const pomodoroManualSessionSchema = z
  .object({
    goalId: z.string().optional().nullable(),
    goalTitle: z.string().trim().min(1, "Judul tugas wajib diisi"),
    goalCategory: z.string().trim().min(1).default("Uncategorized"),
    hours: z.preprocess((val) => toSafeInt(val, 0), z.number().int().min(0).max(24)),
    minutes: z.preprocess((val) => toSafeInt(val, 0), z.number().int().min(0).max(59)),
    date: z.string().min(1, "Tanggal wajib diisi"),
  })
  .refine((data) => data.hours * 3600 + data.minutes * 60 > 0, {
    message: "Durasi waktu harus lebih dari 0 menit",
    path: ["minutes"],
  });

