// Naskah iklan: sumber utama untuk storyboard (dan nanti render video).
// Kalau diubah, samakan tabel naskah di video/PRD.md.
export const FPS = 60;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const SITE = "reminderkuh.web.app";

export const SCENES = [
  {
    id: "masalah",
    name: "Pembuka",
    seconds: 2.5,
    title: "Target besar,",
    highlight: "tapi hanya angan-angan?",
    sound: "Swish, lalu satu petikan nada saat baris kedua muncul.",
    motion: "Baris pertama muncul, jeda 0,4 detik, lalu baris kedua menyala hijau.",
    components: "GridPattern",
  },
  {
    id: "tentukan",
    name: "Tentukan goal",
    seconds: 2,
    title: "Tentukan",
    highlight: "goalmu,",
    sound: "Swish, lalu klik saat panah menancap.",
    motion: "Lingkaran target tergambar, panah melesat dan menancap di tengah.",
    components: "Ikon beranimasi (PlanIcons)",
  },
  {
    id: "petakan",
    name: "Petakan",
    seconds: 2,
    title: "petakan jadi",
    highlight: "kegiatan nyata",
    sound: "Swish, lalu bunyi lembut tiap kegiatan tercentang.",
    motion: "Satu titik bercabang ke tiga kegiatan yang tercentang berurutan.",
    components: "Ikon beranimasi (PlanIcons)",
  },
  {
    id: "konsisten",
    name: "Konsisten",
    seconds: 2,
    title: "yang konsisten",
    highlight: "untuk mencapainya.",
    sound: "Swish, nada makin tinggi tiap anak tangga, lalu nada konfirmasi saat bendera muncul.",
    motion: "Empat anak tangga tumbuh berurutan, lalu bendera berkibar di puncak.",
    components: "Ikon beranimasi (PlanIcons)",
  },
  {
    id: "contoh",
    name: "Contoh",
    seconds: 2.5,
    title: "Contoh: kamu ingin",
    highlight: "konsisten baca buku.",
    sound: "Swish, lalu swish pelan tiap halaman terbalik.",
    motion: "Buku tertutup terbuka, lalu halamannya terbalik satu per satu.",
    components: "Ilustrasi (OpenBook)",
  },
  {
    id: "pecahan",
    name: "Pecahan goal",
    seconds: 8.5,
    // Satu kalimat untuk setiap baris yang terbelah
    captions: [
      ["Goal setahun:", "12 buku."],
      ["1 bulan,", "1 buku."],
      ["1 minggu,", "60 halaman."],
      ["1 hari,", "cukup 10 halaman."],
    ],
    sound: "Swish, nada makin tinggi tiap pecahan, klik lembut tiap hari tercentang, lalu nada konfirmasi.",
    motion: "12 buku muncul di kotak 2027 lalu jatuh ke tiap bulan. Januari terbelah jadi 4 minggu, Minggu 1 jadi 7 hari, lalu Senin sampai Sabtu tercentang.",
    components: "Ilustrasi (Breakdown), bukan tampilan aplikasi",
  },
  {
    id: "hero",
    name: "Hero",
    seconds: 4.5,
    title: "Buat Keinginan,",
    highlight: "jadi kenyataan.",
    sound: "Swish, lalu nada konfirmasi saat rutinitas tercentang.",
    motion: "Kartu naik dari bawah. Rutinitas tercentang, lalu cincin progres bergerak 92% ke 100%.",
    components: "HeroGoalPreview",
  },
  {
    id: "terhubung",
    name: "Goal terkoneksi",
    seconds: 5,
    title: "Satu target,",
    highlight: "langkah yang terhubung.",
    sound: "Swish, lalu satu petikan nada untuk setiap kartu.",
    motion: "Kartu muncul berurutan dari Tahunan ke Harian, garis penghubung ikut tergambar.",
    components: "GoalCard × 4",
  },
  {
    id: "setahun",
    name: "Papan bulanan",
    seconds: 4,
    title: "Setahun penuh,",
    highlight: "satu papan.",
    sound: "Swish.",
    motion: "Papan bergeser pelan dari Januari ke Desember.",
    components: "GoalList (Bulan Ini)",
  },
  {
    id: "fokus",
    name: "Pomodoro",
    seconds: 4,
    title: "Mulai fokus,",
    highlight: "langsung dari kartu.",
    sound: "Swish, lalu klik saat timer dimulai.",
    motion: "Timer meluncur dari kartu tugas, lalu angka berjalan mundur.",
    components: "GoalCard + PomodoroTimer",
  },
  {
    id: "rutinitas",
    name: "Daily Routine",
    seconds: 4,
    title: "Rutinitas kecil,",
    highlight: "konsisten tiap hari.",
    sound: "Swish, klik lembut tiap centang, nada konfirmasi saat lengkap.",
    motion: "Tiga rutinitas tercentang berurutan, kotak hari ini di kalender makin terang.",
    components: "DailyRoutine",
  },
  {
    id: "rekap",
    name: "Rekapan Waktu",
    seconds: 3,
    title: "Waktumu,",
    highlight: "terlihat jelas.",
    sound: "Swish, lalu nada naik saat angka bertambah.",
    motion: "Total jam menghitung naik, bar kategori memanjang.",
    components: "PomodoroSummary (Bulanan)",
  },
  {
    id: "ajakan",
    name: "Penutup",
    seconds: 2.5,
    title: "Mulai gratis",
    highlight: "hari ini.",
    sound: "Swish, lalu nada penutup saat tombol muncul.",
    motion: "Logo, teks, tombol, dan alamat situs muncul berurutan, lalu diam 1 detik terakhir.",
    components: "Logo + tombol landing",
  },
];

let cursor = 0;
export const TIMELINE = SCENES.map((scene) => {
  const start = cursor;
  cursor += scene.seconds;
  return { ...scene, start, end: cursor, frames: scene.seconds * FPS };
});
export const TOTAL_SECONDS = cursor;
export const TOTAL_FRAMES = TOTAL_SECONDS * FPS;

/** Semua teks layar satu adegan sebagai pasangan [putih, hijau]. */
export const captionsOf = (scene) =>
  scene.captions ?? [[scene.title, scene.highlight]];

/** Adegan yang tampil pada detik `time`. */
export const sceneAt = (time) =>
  TIMELINE.find((s) => time < s.end) ?? TIMELINE[TIMELINE.length - 1];
