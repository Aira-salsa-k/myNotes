import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const translations = {
  id: {
    // App
    "app.loading": "menyiapkan aplikasi",
    
    // Header & Layout
    "header.add_goal": "Tambah Goal Baru",
    "header.mode": "Mode",
    
    // Loading States
    "loading.targets": "Menyiapkan Targetmu",
    
    // Sidebar
    "sidebar.planner": "Planner",
    "sidebar.pomodoro": "Rekapan Waktu",
    "sidebar.routine": "Daily Routine",
    "sidebar.desc": "Petakan targetmu dan capai goalsmu secara bertahap.",
    "sidebar.year": "Tahun Ini",
    "sidebar.month": "Bulan Ini",
    "sidebar.week": "Minggu Ini",
    "sidebar.day": "Hari Ini",
    "sidebar.stats": "STATISTIK",
    "sidebar.goal_reached": "Goal Tercapai",
    "sidebar.of": "dari",
    "sidebar.completed": "target selesai",
    
    // Actions
    "action.save": "Simpan",
    "action.cancel": "Batal",
    "action.delete": "Hapus",
    "action.edit": "Edit",
    
    // Timeframes
    "timeframe.yearly": "Tahunan",
    "timeframe.monthly": "Bulanan",
    "timeframe.weekly": "Mingguan",
    "timeframe.daily": "Harian",
    
    // Goal Form & List
    "goal.title_placeholder": "Apa yang ingin kamu capai?",
    "goal.desc_placeholder": "Tambahkan detail jika perlu...",
    "goal.empty": "Belum ada goal yang ditambahkan",
    "goal.edit": "Edit Target",
    "goal.new": "Target Baru",
    "goal.title_label": "Judul",
    "goal.desc_label": "Deskripsi",
    "goal.timeframe_label": "Jangka Waktu",
    "goal.category_label": "Kategori",
    "goal.new_category": "+ Kategori Baru",
    
    // Goal List
    "goal_list.empty_period": "Kosong",
    "goal_list.yearly_goals": "Goals Tahunan",
    "goal_list.empty_year": "Tidak ada goal di tahun",
    "goal_list.empty_inbox_title": "Beban tugasmu kosong.",
    "goal_list.empty_inbox_desc": 'Klik tombol "Tambah Goal Baru" untuk memulai.',
    "goal_list.select_year": "Pilih Tahun",
    "goal_list.completed_title": "Selesai & Arsip",
    "goal_list.completed_desc": "Target yang telah kamu capai",
    "goal_list.completed_badge": "Selesai",
    
    // Pomodoro
    "pomodoro.start": "Mulai",
    "pomodoro.pause": "Jeda",
    "pomodoro.reset": "Ulang",
    "pomodoro.title": "Rekapan Waktu Kerja",
    "pomodoro.empty_title": "Belum ada sesi Pomodoro.",
    "pomodoro.empty_desc": "Selesaikan pomodoro untuk melihat rekapan waktu.",
    
    // Timeframes (for Pomodoro and General)
    "timeframe.daily": "Hari",
    "timeframe.monthly": "Bulan",
    "timeframe.range": "Rentang",
    
    // Routine
    "routine.add": "Tambah Rutinitas",
    "routine.add_placeholder": "Tambahkan rutinitas baru...",
    "routine.today": "Rutinitas Hari Ini",
    "routine.yesterday": "Rutinitas Kemarin",
    "routine.default": "Rutinitas",
    "routine.report": "Laporan",
    "routine.summary_title": "Rekapan per Item",
    "routine.consistency": "Tingkat Konsistensi",
    "routine.empty": "Belum ada rutinitas. Tambahkan di bawah!",
    
    // Periods
    "period.morning": "Pagi",
    "period.afternoon": "Siang",
    "period.evening": "Sore",
    "period.night": "Malam",
    "period.monday": "Senin",
    "period.tuesday": "Selasa",
    "period.wednesday": "Rabu",
    "period.thursday": "Kamis",
    "period.friday": "Jumat",
    "period.saturday": "Sabtu",
    "period.sunday": "Minggu",
    
    // Search & Footer
    "search.placeholder": "Cari goal/tugas...",
    "footer.desc": "Tetapkan tujuan tahunanmu. Pecah menjadi misi bulanan, target mingguan, dan aksi harian yang real.",
    "footer.feedback": "Feedback & Bug Report",
    "footer.bug_question": "Ada bug atau saran fitur ?",
    "footer.bug_desc": "Bagikan pemikiran Anda untuk membantu kami menjadi lebih baik.",
    "footer.bug_placeholder": "Tulis saran atau laporan bug di sini...",
    "footer.send": "Kirim",
  },
  en: {
    // App
    "app.loading": "preparing application",
    
    // Header & Layout
    "header.add_goal": "Add New Goal",
    "header.mode": "Mode",
    
    // Loading States
    "loading.targets": "Preparing Your Targets",
    
    // Sidebar
    "sidebar.planner": "Planner",
    "sidebar.pomodoro": "Time Recap",
    "sidebar.routine": "Daily Routine",
    "sidebar.desc": "Map your targets and achieve your goals step by step.",
    "sidebar.year": "This Year",
    "sidebar.month": "This Month",
    "sidebar.week": "This Week",
    "sidebar.day": "Today",
    "sidebar.stats": "STATISTICS",
    "sidebar.goal_reached": "Goals Reached",
    "sidebar.of": "of",
    "sidebar.completed": "targets completed",
    
    // Actions
    "action.save": "Save",
    "action.cancel": "Cancel",
    "action.delete": "Delete",
    "action.edit": "Edit",
    
    // Timeframes
    "timeframe.yearly": "Yearly",
    "timeframe.monthly": "Monthly",
    "timeframe.weekly": "Weekly",
    "timeframe.daily": "Daily",
    
    // Goal Form & List
    "goal.title_placeholder": "What do you want to achieve?",
    "goal.desc_placeholder": "Add details if necessary...",
    "goal.empty": "No goals added yet",
    "goal.edit": "Edit Goal",
    "goal.new": "New Goal",
    "goal.title_label": "Title",
    "goal.desc_label": "Description",
    "goal.timeframe_label": "Timeframe",
    "goal.category_label": "Category",
    "goal.new_category": "+ New Category",

    // Goal List
    "goal_list.empty_period": "Empty",
    "goal_list.yearly_goals": "Yearly Goals",
    "goal_list.empty_year": "No goals in year",
    "goal_list.empty_inbox_title": "Your task load is empty.",
    "goal_list.empty_inbox_desc": 'Click "Add New Goal" button to start.',
    "goal_list.select_year": "Select Year",
    "goal_list.completed_title": "Completed & Archive",
    "goal_list.completed_desc": "Targets you have achieved",
    "goal_list.completed_badge": "Completed",
    
    // Pomodoro
    "pomodoro.start": "Start",
    "pomodoro.pause": "Pause",
    "pomodoro.reset": "Reset",
    "pomodoro.title": "Time Recap",
    "pomodoro.empty_title": "No Pomodoro sessions yet.",
    "pomodoro.empty_desc": "Complete a pomodoro to see your time recap.",
    
    // Timeframes (for Pomodoro and General)
    "timeframe.daily": "Day",
    "timeframe.monthly": "Month",
    "timeframe.range": "Range",
    
    // Routine
    "routine.add": "Add Routine",
    "routine.add_placeholder": "Add new routine...",
    "routine.today": "Today's Routine",
    "routine.yesterday": "Yesterday's Routine",
    "routine.default": "Routine",
    "routine.report": "Report",
    "routine.summary_title": "Item Summary",
    "routine.consistency": "Consistency Level",
    "routine.empty": "No routines yet. Add one below!",
    
    // Periods
    "period.morning": "Morning",
    "period.afternoon": "Afternoon",
    "period.evening": "Evening",
    "period.night": "Night",
    "period.monday": "Monday",
    "period.tuesday": "Tuesday",
    "period.wednesday": "Wednesday",
    "period.thursday": "Thursday",
    "period.friday": "Friday",
    "period.saturday": "Saturday",
    "period.sunday": "Sunday",
    
    // Search & Footer
    "search.placeholder": "Search goals/tasks...",
    "footer.desc": "Set your yearly goals. Break them down into monthly missions, weekly targets, and real daily actions.",
    "footer.feedback": "Feedback & Bug Report",
    "footer.bug_question": "Any bugs or feature suggestions?",
    "footer.bug_desc": "Share your thoughts to help us get better.",
    "footer.bug_placeholder": "Write your suggestions or bug reports here...",
    "footer.send": "Send",
  }
};

export const useLanguageStore = create(
  persist(
    (set, get) => ({
      language: 'id', // default language
      toggleLanguage: () => set((state) => ({ language: state.language === 'id' ? 'en' : 'id' })),
      setLanguage: (lang) => set({ language: lang }),
      t: (key) => {
        const lang = get().language;
        return translations[lang]?.[key] || translations['id']?.[key] || key;
      }
    }),
    {
      name: 'language-storage',
    }
  )
);
