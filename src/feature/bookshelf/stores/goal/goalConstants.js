export const UNASSIGNED_PERIOD = "Unassigned";

export const TIMEFRAME_PERIODS = {
  Yearly: [],
  Monthly: [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ],
  Weekly: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"],
  Daily: ["Pagi", "Siang", "Sore", "Malam"],
};

export const DEFAULT_CATEGORIES = [
  {
    key: "work",
    name: "Work",
    color: "text-cyan-400 border-cyan-400/20 bg-cyan-400/10",
  },
  {
    key: "kuliah",
    name: "Kuliah",
    color: "text-indigo-400 border-indigo-400/20 bg-indigo-400/10",
  },
  {
    key: "home",
    name: "Home",
    color: "text-amber-200 border-amber-400/20 bg-amber-400/10",
  },
];

