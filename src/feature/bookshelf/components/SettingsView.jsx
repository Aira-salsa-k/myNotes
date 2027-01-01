import React, { useEffect, useState } from "react";
import { LoaderCircle, LogOut, Trash2, TriangleAlert, User } from "lucide-react";
import { deleteAccount, hasPassword } from "../../auth/deleteAccount";
import { useAuthStore } from "../../auth/stores/useAuthStore";
import { useLanguageStore } from "../stores/useLanguageStore";

const TEXT = {
  id: {
    title: "Pengaturan",
    account: "Akun",
    withPassword: "Masuk dengan email dan password",
    withGoogle: "Masuk dengan Google",
    logout: "Keluar",
    deleteTitle: "Hapus akun",
    deleteDesc: "Kalau kamu sudah tidak ingin memakai Reminderkuh, akun dan semua datanya bisa dihapus.",
    listTitle: "Yang akan dihapus permanen:",
    list: [
      "Semua goal dan kategorinya",
      "Semua rutinitas harian dan mingguan, termasuk riwayat centangnya",
      "Semua riwayat waktu pomodoro",
      "Akun untuk masuk ke Reminderkuh",
    ],
    feedbackNote:
      "Saran atau jawaban survei yang pernah kamu kirim tidak ikut terhapus, karena disimpan tanpa nama dan email.",
    understand: "Saya mengerti data ini tidak bisa dikembalikan.",
    password: "Masukkan password untuk konfirmasi",
    googleNote: "Setelah menekan tombol hapus, pilih lagi akun Google kamu untuk konfirmasi.",
    cancel: "Batal",
    confirm: "Hapus akun selamanya",
    checking: "Memeriksa...",
    deleting: "Menghapus data...",
    keepOpen: "Jangan tutup halaman ini sampai selesai.",
    errors: {
      password: "Password salah. Coba lagi.",
      tooMany: "Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.",
      popupClosed: "Konfirmasi Google dibatalkan. Akunmu belum dihapus.",
      popupBlocked: "Jendela Google diblokir browser. Izinkan pop-up untuk situs ini, lalu coba lagi.",
      mismatch: "Akun Google yang dipilih berbeda. Pilih akun yang kamu pakai di sini.",
      network: "Tidak ada koneksi internet. Akunmu belum dihapus.",
      unconfirmed: "Konfirmasi gagal. Akunmu belum dihapus, coba lagi.",
      partial: "Penghapusan belum selesai dan sebagian data mungkin sudah terhapus. Coba lagi untuk menyelesaikannya.",
    },
  },
  en: {
    title: "Settings",
    account: "Account",
    withPassword: "Signed in with email and password",
    withGoogle: "Signed in with Google",
    logout: "Sign out",
    deleteTitle: "Delete account",
    deleteDesc: "If you no longer want to use Reminderkuh, you can delete your account and all of its data.",
    listTitle: "This will be permanently deleted:",
    list: [
      "All goals and their categories",
      "All daily and weekly routines, including their history",
      "All pomodoro time history",
      "The account you use to sign in to Reminderkuh",
    ],
    feedbackNote:
      "Suggestions or survey answers you sent are not deleted, because they are stored without your name or email.",
    understand: "I understand this data cannot be recovered.",
    password: "Enter your password to confirm",
    googleNote: "After pressing delete, choose your Google account again to confirm.",
    cancel: "Cancel",
    confirm: "Delete account forever",
    checking: "Checking...",
    deleting: "Deleting data...",
    keepOpen: "Keep this page open until it finishes.",
    errors: {
      password: "Wrong password. Try again.",
      tooMany: "Too many attempts. Wait a few minutes, then try again.",
      popupClosed: "Google confirmation was cancelled. Your account was not deleted.",
      popupBlocked: "Your browser blocked the Google window. Allow pop-ups for this site, then try again.",
      mismatch: "That is a different Google account. Choose the one you use here.",
      network: "No internet connection. Your account was not deleted.",
      unconfirmed: "Confirmation failed. Your account was not deleted, try again.",
      partial: "Deletion did not finish and some data may already be gone. Try again to complete it.",
    },
  },
};

const ERROR_KEYS = {
  "auth/wrong-password": "password",
  "auth/invalid-credential": "password",
  "auth/too-many-requests": "tooMany",
  "auth/popup-closed-by-user": "popupClosed",
  "auth/cancelled-popup-request": "popupClosed",
  "auth/popup-blocked": "popupBlocked",
  "auth/user-mismatch": "mismatch",
  "auth/network-request-failed": "network",
};

const CARD = "rounded-3xl border bg-white/[0.02] p-6 shadow-xl";
const SECONDARY =
  "rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm font-bold text-gray-400 hover:text-white transition-colors disabled:opacity-40";

const DeleteAccountForm = ({ text, needsPassword, onCancel }) => {
  const [isUnderstood, setIsUnderstood] = useState(false);
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("idle"); // idle | checking | deleting
  const [error, setError] = useState("");
  const isBusy = status !== "idle";

  useEffect(() => {
    if (status !== "deleting") return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setStatus("checking");
    let isDeleting = false;
    try {
      await deleteAccount({
        password,
        onDeleting: () => {
          isDeleting = true;
          setStatus("deleting");
        },
      });
    } catch (err) {
      console.error("Error deleting account:", err);
      setError(text.errors[isDeleting ? "partial" : ERROR_KEYS[err.code] || "unconfirmed"]);
      setStatus("idle");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
      <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
        <p className="text-sm font-bold text-white">{text.listTitle}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-300">
          {text.list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <p className="text-xs leading-relaxed text-gray-400">{text.feedbackNote}</p>

      <label className="flex cursor-pointer items-start gap-3 text-sm text-white">
        <input
          type="checkbox"
          checked={isUnderstood}
          disabled={isBusy}
          onChange={(e) => setIsUnderstood(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-red-500"
        />
        {text.understand}
      </label>

      {needsPassword ? (
        <label className="flex flex-col gap-2 text-sm font-bold text-white">
          {text.password}
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            disabled={isBusy}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-base font-normal text-white outline-none focus:border-red-400/60 sm:text-sm"
          />
        </label>
      ) : (
        <p className="text-sm text-gray-400">{text.googleNote}</p>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-red-400">
          {error}
        </p>
      )}
      {status === "deleting" && (
        <p role="status" className="text-sm text-gray-400">
          {text.keepOpen}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} disabled={isBusy} className={SECONDARY}>
          {text.cancel}
        </button>
        <button
          type="submit"
          disabled={isBusy || !isUnderstood || (needsPassword && !password)}
          style={{ color: "#fff" }}
          className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isBusy ? <LoaderCircle size={16} className="animate-spin" /> : <Trash2 size={16} />}
          {isBusy ? text[status] : text.confirm}
        </button>
      </div>
    </form>
  );
};

export const SettingsView = () => {
  const language = useLanguageStore((state) => state.language);
  const text = TEXT[language] || TEXT.id;
  const { user, logout } = useAuthStore();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const needsPassword = hasPassword(user);

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-black text-white">{text.title}</h1>

      <div className={`${CARD} border-white/5`}>
        <h2 className="text-lg font-black text-white">{text.account}</h2>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lime-300/10 text-lime-300">
            <User size={18} />
          </span>
          <div className="min-w-0 flex-1 basis-40">
            <p className="break-words text-sm font-bold text-white">{user?.email}</p>
            <p className="mt-0.5 text-xs text-gray-400">
              {needsPassword ? text.withPassword : text.withGoogle}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className={`${SECONDARY} flex items-center gap-2`}
          >
            <LogOut size={16} /> {text.logout}
          </button>
        </div>
      </div>

      <div className={`${CARD} border-red-500/20`}>
        <h2 className="flex items-center gap-2 text-lg font-black text-white">
          <TriangleAlert size={20} className="text-red-400" /> {text.deleteTitle}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-400">{text.deleteDesc}</p>
        {isDeleteOpen ? (
          <DeleteAccountForm
            text={text}
            needsPassword={needsPassword}
            onCancel={() => setIsDeleteOpen(false)}
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsDeleteOpen(true)}
            className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-400 transition-colors hover:bg-red-500/20"
          >
            {text.deleteTitle}
          </button>
        )}
      </div>
    </section>
  );
};
