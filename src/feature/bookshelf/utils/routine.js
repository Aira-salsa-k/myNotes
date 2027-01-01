import { addDaysToDateKey, getStartOfWeekMondayKey, toDateKey } from "./goalPeriodUtils";

// Rutinitas lama tidak punya field `frequency` dan dianggap harian
export const WEEKLY = "weekly";
export const isWeeklyRoutine = (routine) => routine.frequency === WEEKLY;

/** Hari Senin dari semua minggu yang menyentuh bulan tanggal ini, seperti baris di kalender. */
export const getWeekStartsInMonth = (date) => {
  const last = toDateKey(new Date(date.getFullYear(), date.getMonth() + 1, 0));
  const weeks = [];
  let monday = getStartOfWeekMondayKey(new Date(date.getFullYear(), date.getMonth(), 1));
  while (monday <= last) {
    weeks.push(monday);
    monday = addDaysToDateKey(monday, 7);
  }
  return weeks;
};

/** Warna kotak laporan: makin banyak yang selesai, makin terang. */
export const getHeatClass = (percent) => {
  if (percent >= 100) return "bg-lime-400 border-lime-400 text-black";
  if (percent >= 75) return "bg-lime-500/70 border-lime-500/50";
  if (percent >= 50) return "bg-lime-500/40 border-lime-500/30";
  if (percent > 0) return "bg-lime-500/20 border-lime-500/20";
  return "bg-white/5 border-white/5";
};
