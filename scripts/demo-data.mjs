// Data contoh untuk demo & storyboard video. Dipakai bersama oleh
// scripts/seed-demo.mjs (mengisi emulator) dan video/ (mengisi store langsung).
import {
  addDaysToDateKey,
  getIsoWeekInfo,
  getStartOfWeekMondayKey,
  parseDateKey,
  toDateKey,
} from "../src/feature/bookshelf/utils/goalPeriodUtils.js";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/**
 * @param {Date} now tanggal "hari ini" di dalam demo
 * @param {string} UID pemilik data
 * @returns {Array<[collection: string, id: string, data: object]>}
 */
export const buildDemoData = (now, UID) => {
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = toDateKey(now);
  const daysAgo = (n) => addDaysToDateKey(today, -n);
  const isoAt = (dateKey, hour = 12, minute = 0) => {
    const [y, m, d] = dateKey.split("-").map(Number);
    return new Date(y, m - 1, d, hour, minute).toISOString();
  };
  const monthDay = (monthIndex, day) =>
    `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  // Acak tapi selalu sama, supaya tiap pengambilan gambar menghasilkan data identik
  const chance = (n) => {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
  };

  // Semua tanggal dari 1 Januari sampai "hari ini"
  const DAYS = [];
  for (let d = monthDay(0, 1); d <= today; d = addDaysToDateKey(d, 1)) DAYS.push(d);
  // Konsistensi naik pelan-pelan sepanjang tahun: 0 (Januari) -> 1 (hari ini)
  const growth = (i) => i / Math.max(1, DAYS.length - 1);

  const writes = [];
  const put = (col, id, data) =>
    writes.push([col, id, { userId: UID, ...data }]);

  // --- Kategori (nama pendek supaya rapi di kartu sempit) ---
  [
    ["work", "Work", "text-lime-300 border-lime-300/20 bg-lime-300/10"],
    ["kuliah", "Kuliah", "text-indigo-400 border-indigo-400/20 bg-indigo-400/10"],
    ["home", "Home", "text-amber-200 border-amber-400/20 bg-amber-400/10"],
    ["health", "Olahraga", "text-cyan-400 border-cyan-400/20 bg-cyan-400/10"],
    ["growth", "Buku", "text-amber-200 border-amber-400/20 bg-amber-400/10"],
    ["money", "Uang", "text-emerald-400 border-emerald-400/20 bg-emerald-400/10"],
  ].forEach(([key, name, color]) =>
    put("goalCategories", `${UID}_${key}`, { name, color, createdAt: now })
  );

  // --- Goal ---
  let order = 0;
  const addGoal = (id, goal) =>
    put("goals", id, {
      description: "",
      period: "Unassigned",
      targetYear: year,
      isComplete: false,
      createdAt: isoAt(monthDay(0, 1)),
      orderIndex: order++,
      ...goal,
    });
  const doneOn = (dateKey, hour) => ({
    isComplete: true,
    completedAt: isoAt(dateKey, hour),
  });

  // Goal berantai: Tahunan -> Bulanan -> Mingguan -> Harian -> Rutinitas
  // Tingkat keberhasilannya sengaja berbeda: tinggi, sedang, rendah
  const CHAINS = [
    {
      key: "baca",
      category: "Buku",
      yearly: "Baca 12 Buku",
      description: "Satu buku per bulan, fiksi dan non-fiksi bergantian.",
      monthly: (i) => `Selesaikan buku ke-${i + 1}`,
      weekly: ["Baca 60 halaman", "Rabu", 0.9],
      daily: ["Baca 10 halaman", "Malam", 0.8],
      routine: "Baca buku 15 menit",
    },
    {
      key: "lari",
      category: "Olahraga",
      yearly: "Lari Half Marathon 21K",
      description: "Naikkan jarak pelan-pelan, konsisten lebih penting.",
      monthly: (i) => `Total lari ${20 + i * 5} km`,
      missedMonths: ["Feb", "May", "Aug"],
      weekly: ["Long run akhir pekan", "Minggu", 0.62],
      daily: ["Peregangan & jalan pagi", "Pagi", 0.52],
      dailyDoneToday: true,
      routine: "Olahraga 20 menit",
    },
    {
      key: "nabung",
      category: "Uang",
      yearly: "Dana Darurat 12 Juta",
      description: "Sisihkan satu juta setiap bulan, otomatis di awal bulan.",
      monthly: () => "Tabung 1 juta",
      missedMonths: ["Mar", "Apr", "Jun", "Jul", "Sep", "Nov"],
      weekly: ["Evaluasi pengeluaran", "Senin", 0.4],
      weeklyDoneNow: true,
      daily: ["Catat pengeluaran", "Malam", 0.25],
      routine: "Bawa bekal dari rumah",
    },
  ];

  CHAINS.forEach((c, n) => {
    const rootId = `${c.key}-${year}`;
    const base = {
      mode: "connected",
      chainId: `chain_${rootId}`,
      rootGoalId: rootId,
      rootGoalTitle: c.yearly,
      category: c.category,
      recurrence: "none",
      completedPeriods: [],
      linkedRoutineId: `routine-${c.key}`,
    };
    addGoal(rootId, {
      ...base,
      parentGoalId: null,
      level: "yearly",
      title: c.yearly,
      description: c.description,
      timeframe: "Yearly",
      period: "Assigned",
    });
    MONTHS.forEach((m, i) =>
      addGoal(`${rootId}-${m}`, {
        ...base,
        parentGoalId: rootId,
        level: "monthly",
        title: c.monthly(i),
        timeframe: "Monthly",
        period: m,
        ...(i < month && !c.missedMonths?.includes(m) ? doneOn(monthDay(i, 26 + n)) : {}),
      })
    );

    const thisWeek = getIsoWeekInfo(today).key;
    const weeks = [...new Set(DAYS.map((d) => getIsoWeekInfo(d)))]
      .filter((w) => w.year === year)
      .map((w) => w.key);
    addGoal(`${rootId}-weekly`, {
      ...base,
      parentGoalId: rootId,
      level: "weekly",
      recurrence: "weekly",
      title: c.weekly[0],
      timeframe: "Weekly",
      period: c.weekly[1],
      completedPeriods: [...new Set(weeks)].filter((key, i) =>
        key === thisWeek ? c.weeklyDoneNow : chance(n * 500 + i) < c.weekly[2]
      ),
    });
    addGoal(`${rootId}-daily`, {
      ...base,
      parentGoalId: rootId,
      level: "daily",
      recurrence: "daily",
      title: c.daily[0],
      timeframe: "Daily",
      period: c.daily[1],
      completedPeriods: DAYS.filter((d, i) =>
        d === today ? c.dailyDoneToday : chance(n * 3000 + i) < c.daily[2]
      ),
    });
  });

  // Goal biasa (berdiri sendiri)
  const plain = (timeframe) => (id, title, category, period, extra) =>
    addGoal(id, { mode: "standalone", title, category, timeframe, period, ...extra });
  const yearly = plain("Yearly");
  const monthly = plain("Monthly");
  const weekly = plain("Weekly");
  const daily = plain("Daily");

  yearly("y-freelance", "Dapat 10 klien freelance", "Work", "Assigned", {
    description: "8 klien sudah selesai, 2 sedang berjalan.",
  });
  yearly("y-skripsi", "Lulus sidang skripsi", "Kuliah", "Assigned", doneOn(daysAgo(5)));
  yearly("y-portfolio", "Luncurkan website portfolio", "Work", "Assigned", doneOn(daysAgo(6)));

  // Satu milestone per bulan; bulan yang sudah lewat selesai semua
  [
    ["Susun proposal skripsi", "Kuliah"],
    ["Rapikan kamar kerja", "Home"],
    ["Seminar proposal", "Kuliah"],
    ["Klien freelance pertama", "Work"],
    ["Selesaikan Bab 1 & 2", "Kuliah"],
    ["Ikut lomba lari 5K", "Olahraga"],
    ["Kursus UI/UX selesai", "Work"],
    ["Selesaikan Bab 3 & 4", "Kuliah"],
    ["Ikut lomba lari 10K", "Olahraga"],
    ["Desain website portfolio", "Work"],
    ["Daftar sidang skripsi", "Kuliah"],
    ["Susun target tahun depan", "Home"],
  ].forEach(([title, category], i) =>
    monthly(`m-${MONTHS[i]}`, title, category, MONTHS[i],
      i < month ? doneOn(monthDay(i, 20)) : {})
  );

  // Goal selesai pindah ke arsip, jadi dua goal per bulan dibiarkan terbuka
  // supaya papan Januari-Desember tidak tampil kosong
  [
    [["Rapikan folder kerja", "Work"], ["Coba resep sehat baru", "Home"]],
    [["Buat template invoice", "Work"], ["Ikut kelas yoga", "Olahraga"]],
    [["Baca 5 jurnal rujukan", "Kuliah"], ["Tanam sayur di balkon", "Home"]],
    [["Perbarui CV & LinkedIn", "Work"], ["Pasang target langkah", "Olahraga"]],
    [["Tulis ulasan buku", "Buku"], ["Sortir baju lama", "Home"]],
    [["Olah data penelitian", "Kuliah"], ["Bandingkan tabungan", "Uang"]],
    [["Buat studi kasus UI", "Work"], ["Tukar buku dengan teman", "Buku"]],
    [["Latihan presentasi", "Kuliah"], ["Renang dua kali", "Olahraga"]],
    [["Cek langganan bulanan", "Uang"], ["Servis laptop", "Home"]],
    [["Hubungi 5 calon klien", "Work"], ["Kunjungi pameran buku", "Buku"]],
    [["Latihan tanya jawab", "Kuliah"], ["Rencana liburan hemat", "Uang"]],
    [["Rekap pencapaian", "Work"], [`Pilih bacaan ${year + 1}`, "Buku"]],
  ].forEach((goals, i) =>
    goals.forEach(([title, category], n) =>
      monthly(`open-${MONTHS[i]}-${n}`, title, category, MONTHS[i])
    )
  );

  weekly("w-review", "Review progres mingguan", "Work", "Jumat");
  weekly("w-klien", "Presentasi desain ke klien", "Work", "Kamis");
  weekly("w-toga", "Urus berkas wisuda", "Kuliah", "Selasa");
  weekly("w-belanja", "Belanja kebutuhan rumah", "Home", "Sabtu");
  weekly("w-invoice", "Kirim invoice klien", "Work", "Senin", doneOn(daysAgo(2)));
  weekly("w-revisi", "Kumpulkan revisi skripsi", "Kuliah", "Senin", doneOn(daysAgo(2), 15));

  daily("d-email", "Balas email klien", "Work", "Pagi");
  daily("d-desain", "Desain halaman beranda", "Work", "Siang", {
    description: "Fokus di hero section dan navigasi.",
  });
  daily("d-slide", "Rapikan slide presentasi", "Work", "Siang");
  daily("d-berkas", "Scan berkas wisuda", "Kuliah", "Sore");
  daily("d-tanaman", "Siram tanaman", "Home", "Sore");
  daily("d-bekal", "Siapkan bekal untuk besok", "Home", "Malam", {
    reminder: { enabled: true, type: "days", date: "", days: [0, 1, 2, 3, 4, 5, 6], time: "20:00" },
  });
  daily("d-rapat", "Rapat singkat dengan tim", "Work", "Pagi", doneOn(today, 9));
  daily("d-meja", "Bersihkan meja kerja", "Home", "Pagi", doneOn(today, 8));
  daily("d-proposal", "Kirim proposal proyek", "Work", "Siang", doneOn(daysAgo(1)));

  // --- Rutinitas harian + riwayat sejak 1 Januari ---
  const chainRoutine = (c) => ({
    chainId: `chain_${c.key}-${year}`,
    linkedGoalId: `${c.key}-${year}`,
    linkedGoalTitle: c.yearly,
    category: c.category,
  });
  [
    ["air", "Minum air 2 liter", {}, 0.75],
    ["lari", CHAINS[1].routine, chainRoutine(CHAINS[1]), 0.5, 0.6],
    ["baca", CHAINS[0].routine, chainRoutine(CHAINS[0]), 0.65],
    ["nabung", CHAINS[2].routine, chainRoutine(CHAINS[2]), 0.3, 0.3],
    ["jurnal", "Tulis jurnal singkat", {}, 0.5],
    ["tidur", "Tidur sebelum jam 11", {}, 0.5],
  ].forEach(([key, title, link, startRate, endRate = 0.95], r) => {
    const id = `routine-${key}`;
    put("routines", id, { title, orderIndex: r, createdAt: now, ...link });
    DAYS.forEach((date, i) => {
      // Hari ini baru 3 yang dicentang: sisanya bisa dicentang saat merekam
      const rate = startRate + (endRate - startRate) * growth(i);
      const done = date === today ? r < 3 : chance(r * 1000 + i) < rate;
      if (done) {
        put("routineLogs", `${id}-${date}`, { routineId: id, date, createdAt: now });
      }
    });
  });

  // --- Rutinitas mingguan: dicatat di hari Senin ---
  const thisWeek = getStartOfWeekMondayKey(today);
  const mondays = DAYS.filter((date) => parseDateKey(date).getDay() === 1);
  [
    ["kamar", "Bersihkan kamar", 0.8],
    ["evaluasi", "Evaluasi goal minggu ini", 0.7],
    ["orangtua", "Telepon orang tua", 0.85],
  ].forEach(([key, title, rate], r) => {
    const id = `routine-mingguan-${key}`;
    put("routines", id, { title, frequency: "weekly", orderIndex: 6 + r, createdAt: now });
    mondays.forEach((date, i) => {
      if (date === thisWeek ? r < 1 : chance(9000 + r * 100 + i) < rate) {
        put("routineLogs", `${id}-${date}`, { routineId: id, date, createdAt: now });
      }
    });
  });

  // --- Hasil Pomodoro sejak 1 Januari ---
  const FOCUS = [
    ["d-desain", "Desain halaman beranda", "Work"],
    ["y-skripsi", "Lulus sidang skripsi", "Kuliah"],
    [`baca-${year}-daily`, CHAINS[0].daily[0], "Buku"],
    ["d-slide", "Rapikan slide presentasi", "Work"],
    ["w-review", "Review progres mingguan", "Work"],
  ];
  DAYS.forEach((date, i) => {
    const [y, m, d] = date.split("-").map(Number);
    const weekend = [0, 6].includes(new Date(y, m - 1, d).getDay());
    const max = weekend ? 2 : 3 + Math.round(growth(i) * 3);
    const count = date === today ? 6 : Math.round(chance(i + 5000) * max);
    for (let s = 0; s < count; s += 1) {
      const [goalId, goalTitle, goalCategory] = FOCUS[(i + s) % FOCUS.length];
      put("pomodoroSessions", `pomo-${date}-${s}`, {
        goalId,
        goalTitle,
        goalCategory,
        duration: (chance(i * 10 + s) < 0.25 ? 50 : 25) * 60,
        date: isoAt(date, 8 + s, 30),
        createdAt: now,
      });
    }
  });

  return writes;
};
