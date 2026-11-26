// target = nilai atribut data-tour; tanpa target, kartu tampil di tengah layar.
// view dipakai agar halaman yang dijelaskan ikut terbuka.
export const TOUR_STEPS = [
  {
    id: { title: "Selamat datang di Goal Planner", body: "Aplikasi ini membantu kamu memetakan target, fokus mengerjakannya, dan melacak kebiasaan harian. Yuk kenalan sebentar." },
    en: { title: "Welcome to Goal Planner", body: "This app helps you map your goals, focus on them, and track daily habits. Let's take a quick tour." },
  },
  {
    target: "timeframes",
    view: "Yearly",
    id: { title: "Petakan target dari besar ke kecil", body: "Mulai dari target Tahunan, pecah jadi Bulanan, lalu Mingguan, sampai Harian. Pilih rentang waktunya di sini." },
    en: { title: "Map goals from big to small", body: "Start with Yearly goals, break them into Monthly, then Weekly and Daily ones. Pick the timeframe here." },
  },
  {
    target: "add-goal",
    view: "Yearly",
    id: { title: "Tambah goal", body: "Klik tombol ini untuk membuat target baru: judul, deskripsi, kategori, rentang waktu, dan notifikasi pengingat." },
    en: { title: "Add a goal", body: "Use this button to create a goal: title, description, category, timeframe, and a reminder notification." },
  },
  {
    view: "Yearly",
    id: { title: "Kelola dan ingatkan", body: "Di kartu goal kamu bisa menandai selesai, mengedit, menghapus, atau memulai Pomodoro. Pengingat bisa diatur per tanggal, hari tertentu, akhir minggu, atau akhir bulan, dan muncul saat aplikasi terbuka." },
    en: { title: "Manage and get reminded", body: "On a goal card you can mark it done, edit, delete, or start a Pomodoro. Reminders can be set for a date, specific days, weekends, or month end, and appear while the app is open." },
  },
  {
    target: "pomodoro",
    view: "pomodoro",
    id: { title: "Pomodoro untuk fokus kerja", body: "Mulai timer dari kartu goal. Durasi fokus dan istirahat bisa diatur bebas. Waktu kerjamu direkap di halaman ini." },
    en: { title: "Pomodoro for focused work", body: "Start the timer from a goal card. Focus and break lengths are fully adjustable. Your work time is summarized on this page." },
  },
  {
    target: "routine",
    view: "routine",
    id: { title: "Daily Routine dan habit tracker", body: "Catat hal yang dikerjakan setiap hari, centang saat selesai, lalu pantau konsistensimu lewat laporan." },
    en: { title: "Daily Routine and habit tracker", body: "List what you do every day, check items off, and follow your consistency in the report." },
  },
  {
    target: "help",
    id: { title: "Siap mulai!", body: "Coba buat satu target tahunan dulu. Panduan ini bisa dibuka lagi kapan saja lewat tombol ini." },
    en: { title: "You're all set!", body: "Try creating one yearly goal first. You can reopen this guide anytime with this button." },
  },
];
