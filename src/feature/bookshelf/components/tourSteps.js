// target = nilai atribut data-tour; tanpa target, kartu tampil di tengah layar.
// view dipakai agar halaman yang dijelaskan ikut terbuka.
// demo = "goal" | "pomodoro" untuk menampilkan mini-demo interaktif di dalam kartu panduan.
export const TOUR_STEPS = [
  {
    id: {
      title: "Selamat datang di Reminderkuh",
      paragraphs: [
        "Aplikasi ini membantu kamu memetakan target besar jadi langkah nyata, fokus mengerjakannya tanpa overwork, dan membangun kebiasaan harian.",
        "Yuk kenalan sebentar dengan fitur utamanya — beberapa langkah bisa langsung kamu coba di sini.",
      ],
    },
    en: {
      title: "Welcome to Reminderkuh",
      paragraphs: [
        "This app helps you break big goals into actionable steps, work with healthy focus without overworking, and build daily habits.",
        "Let's take a quick tour — you can even try interactive mini-demos along the way.",
      ],
    },
  },
  {
    target: "timeframes",
    view: "Yearly",
    id: {
      title: "Petakan target dari besar ke kecil",
      paragraphs: [
        "Mulai dari target Tahunan, lalu pecah menjadi Bulanan, Mingguan, sampai Harian agar terasa ringan dan terukur.",
        "Gunakan menu di samping untuk berpindah antar rentang waktu kapan saja.",
      ],
    },
    en: {
      title: "Map goals from big to small",
      paragraphs: [
        "Start with Yearly goals, then break them down into Monthly, Weekly, and Daily steps so progress stays measurable.",
        "Use the sidebar menu to switch between timeframes anytime.",
      ],
    },
  },
  {
    target: "add-goal",
    view: "Yearly",
    id: {
      title: "Tambah goal: Mandiri atau Terhubung",
      paragraphs: [
        "Klik tombol Tambah Goal untuk membuat tugas mandiri, atau pilih mode Goal Terhubung untuk merangkai target dari Tahunan hingga Harian dalam satu alur.",
        "Kamu juga bisa mengatur kategori dan notifikasi pengingat berdasarkan tanggal, hari tertentu, akhir minggu, atau akhir bulan.",
      ],
    },
    en: {
      title: "Add a goal: Standalone or Connected",
      paragraphs: [
        "Click Add Goal to create a standalone task, or choose Connected Goal to chain targets from Yearly down to Daily in one flow.",
        "You can also assign categories and set reminder notifications by date, specific days, weekends, or month end.",
      ],
    },
  },
  {
    view: "Yearly",
    demo: "goal",
    id: {
      title: "Kelola & selesaikan goal",
      paragraphs: [
        "Klik kartu goal untuk membuka detail, mengedit, menghapus, atau langsung menjalankan Pomodoro.",
        "Saat tugas selesai, klik ikon lingkaran untuk menandainya selesai — kartu otomatis berpindah ke bagian Selesai & Arsip agar papan kerjamu tetap rapi.",
      ],
    },
    en: {
      title: "Manage & complete goals",
      paragraphs: [
        "Click any goal card to expand details, edit, delete, or launch a Pomodoro session directly.",
        "When a task is done, tap the circle icon to complete it — the card automatically moves to Completed & Archive to keep your board clean.",
      ],
    },
  },
  {
    view: "pomodoro",
    demo: "pomodoro",
    id: {
      title: "Apa itu Pomodoro & cara pakainya?",
      paragraphs: [
        "Pomodoro adalah teknik manajemen waktu yang membagi kerja menjadi sesi fokus dan jeda istirahat singkat secara bergantian.",
        "Fungsinya ganda: mencegah overwork agar kerjamu selalu punya jeda sehat, sekaligus otomatis mendeteksi dan mencatat lama pengerjaan setiap pekerjaan.",
      ],
    },
    en: {
      title: "What is Pomodoro & how to use it?",
      paragraphs: [
        "Pomodoro is a time-management technique that alternates dedicated focus sessions with short breaks.",
        "It serves two purposes: preventing overwork by keeping healthy pauses in your day, while automatically tracking how long each task actually takes.",
      ],
    },
  },
  {
    target: "pomodoro",
    view: "pomodoro",
    id: {
      title: "Rekapan Waktu & distribusi fokus",
      paragraphs: [
        "Setiap sesi Pomodoro yang selesai (atau sesi yang kamu catat manual lewat tombol Tambah Sesi) otomatis direkap di halaman ini.",
        "Kamu bisa melihat total jam fokus harian, bulanan, maupun rentang tanggal lengkap dengan persentase distribusi per kategori.",
      ],
    },
    en: {
      title: "Time Recap & focus distribution",
      paragraphs: [
        "Every completed Pomodoro session (or manual entry via Add Session) is automatically summarized on this page.",
        "Review your daily, monthly, or custom-range focus hours along with a percentage breakdown by category.",
      ],
    },
  },
  {
    target: "routine",
    view: "routine",
    demo: "routine",
    id: {
      title: "Daily Routine & habit tracker",
      paragraphs: [
        "Tambahkan rutinitas harian baru yang ingin kamu jaga, lalu ceklis setiap kali selesai dikerjakan.",
        "Progres harian dan persentase konsistensimu akan langsung terhitung otomatis di halaman laporan bulanan.",
      ],
    },
    en: {
      title: "Daily Routine & habit tracker",
      paragraphs: [
        "Add new daily routines you want to build, then check them off as you complete them each day.",
        "Your daily progress and consistency percentage update automatically in the monthly report.",
      ],
    },
  },
  {
    target: "help",
    id: {
      title: "Siap mulai!",
      paragraphs: [
        "Coba buat satu target pertamamu sekarang. Panduan ini bisa dibuka kembali kapan saja lewat tombol tanda tanya ini.",
      ],
    },
    en: {
      title: "You're all set!",
      paragraphs: [
        "Try creating your first goal now. You can reopen this guide anytime using this help button.",
      ],
    },
  },
];
