import { useEffect, useState } from "react";
import { MailCheck } from "lucide-react";
import { useAuthStore } from "./stores/useAuthStore";
import { useLanguageStore } from "../bookshelf/stores/useLanguageStore";

const TEXT = {
  id: {
    title: "Verifikasi email kamu",
    desc: "Demi keamanan datamu, email ini perlu diverifikasi sekali sebelum kamu bisa melanjutkan:",
    send: "Kirim link verifikasi",
    sending: "Mengirim...",
    sent: "Link sudah dikirim. Buka emailmu (cek juga folder spam), klik link-nya, lalu kembali ke sini.",
    check: "Saya sudah verifikasi",
    notYet: "Email belum terverifikasi. Klik dulu link di emailmu, lalu coba lagi.",
    tooMany: "Terlalu banyak permintaan. Tunggu beberapa menit, lalu coba lagi.",
    failed: "Gagal. Periksa koneksi internetmu, lalu coba lagi.",
    logout: "Keluar",
  },
  en: {
    title: "Verify your email",
    desc: "To keep your data safe, this email needs to be verified once before you continue:",
    send: "Send verification link",
    sending: "Sending...",
    sent: "Link sent. Open your email (check spam too), click the link, then come back here.",
    check: "I have verified",
    notYet: "Your email is not verified yet. Click the link in your email, then try again.",
    tooMany: "Too many requests. Wait a few minutes, then try again.",
    failed: "Something went wrong. Check your connection and try again.",
    logout: "Sign out",
  },
};

/** Ditampilkan untuk akun email yang belum terverifikasi. Datanya baru dimuat setelah ini. */
export const VerifyEmail = () => {
  const { user, sendVerification, refreshVerification, logout } = useAuthStore();
  const language = useLanguageStore((state) => state.language);
  const text = TEXT[language] || TEXT.id;
  const [status, setStatus] = useState("idle"); // idle | sending | sent
  const [error, setError] = useState("");

  // Kembali dari tab email: langsung lanjut kalau sudah terverifikasi
  useEffect(() => {
    const check = () => refreshVerification().catch(() => {});
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, [refreshVerification]);

  const showError = (err) =>
    setError(err.code === "auth/too-many-requests" ? text.tooMany : text.failed);

  const handleSend = async () => {
    setError("");
    setStatus("sending");
    try {
      await sendVerification(language);
      setStatus("sent");
    } catch (err) {
      setStatus("idle");
      showError(err);
    }
  };

  const handleCheck = async () => {
    setError("");
    try {
      if (!(await refreshVerification())) setError(text.notYet);
    } catch (err) {
      showError(err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0d0f] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/[0.03] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="w-11 h-11 rounded-2xl bg-lime-300/10 border border-lime-300/20 text-lime-300 flex items-center justify-center mb-4">
          <MailCheck size={20} />
        </div>
        <h1 className="text-2xl font-black tracking-tight text-white">{text.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-gray-400">
          {text.desc} <strong className="break-all text-white">{user.email}</strong>
        </p>

        {status === "sent" && (
          <p role="status" className="mt-4 p-3 rounded-xl bg-lime-500/10 border border-lime-500/20 text-lime-300 text-sm">
            {text.sent}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3">
          {status !== "sent" && (
            <button
              type="button"
              onClick={handleSend}
              disabled={status === "sending"}
              className="w-full bg-lime-300 text-black font-bold py-3 rounded-xl hover:bg-lime-400 transition-all disabled:opacity-50"
            >
              {status === "sending" ? text.sending : text.send}
            </button>
          )}
          <button
            type="button"
            onClick={handleCheck}
            className="w-full bg-white/5 border border-white/10 text-white font-bold py-3 rounded-xl hover:bg-white/10 transition-all"
          >
            {text.check}
          </button>
          <button
            type="button"
            onClick={() => logout().catch(() => {})}
            className="text-xs font-bold text-gray-500 hover:text-gray-300 py-2"
          >
            {text.logout}
          </button>
        </div>
      </div>
    </div>
  );
};
