import React, { useState } from "react";
import { z } from "zod";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sun,
  Moon,
  ArrowLeft,
  Target,
  Timer,
  Repeat,
  ArrowRight,
  KeyRound,
} from "lucide-react";
import { useAuthStore } from "./stores/useAuthStore";
import { useThemeStore } from "../bookshelf/stores/useThemeStore";
import { useLanguageStore } from "../bookshelf/stores/useLanguageStore";
import { LoadingState } from "../bookshelf/components/LoadingState";
import { GridPattern } from "../../components/ui/grid-pattern";

const registerValidationSchema = z
  .object({
    email: z.string().trim().email(),
    password: z.string().min(6),
    confirmPassword: z.string().min(6),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "PASSWORD_MISMATCH",
  });

const AUTH_COPY = {
  id: {
    back: "Kembali ke beranda",
    tabLogin: "Masuk",
    tabRegister: "Daftar",
    loginBadge: "Selamat datang kembali",
    loginTitle: "Masuk ke Reminderkuh",
    loginDesc: "Lanjutkan progres target dan rutinitas harianmu.",
    registerBadge: "Akun Baru • Gratis",
    registerTitle: "Mulai petakan targetmu",
    registerDesc:
      "Buat akun gratis untuk menyusun goal tahunan hingga aksi harian yang saling terhubung.",
    forgotBadge: "Pemulihan Akun",
    forgotTitle: "Reset Password",
    forgotDesc:
      "Masukkan email terdaftar dan kami akan mengirim tautan untuk mengatur ulang passwordmu.",
    emailLabel: "Email",
    passwordLabel: "Password",
    confirmPasswordLabel: "Konfirmasi Password",
    passwordHint: "Minimal 6 karakter",
    passwordMismatch: "Konfirmasi password tidak cocok.",
    passwordTooShort: "Password minimal 6 karakter.",
    forgotLink: "Lupa password?",
    submitLogin: "Masuk",
    submitRegister: "Buat Akun Gratis",
    submitForgot: "Kirim Link Reset",
    processing: "Memproses...",
    or: "Atau",
    googleLogin: "Masuk dengan Google",
    googleRegister: "Daftar cepat dengan Google",
    noAccount: "Belum punya akun?",
    hasAccount: "Sudah punya akun?",
    backToLogin: "Kembali ke halaman Masuk",
    resetSent: "Link reset password telah dikirim ke email Anda.",
    onboardingTitle: "Satu ruang kerja tenang untuk semua targetmu.",
    onboardingSub:
      "Dari visi tahunan sampai kebiasaan 15 menit tiap hari — semua terukur dan tersinkron.",
    perks: [
      {
        title: "Goal Terkoneksi",
        desc: "Hubungkan target Tahun → Bulan → Minggu → Harian secara otomatis.",
      },
      {
        title: "Pomodoro Terintegrasi",
        desc: "Jalankan timer fokus langsung dari kartu target tanpa ganti tab.",
      },
      {
        title: "Daily Routine & Progres",
        desc: "Lacak konsistensi kebiasaan harian lewat kalender visual bulanan.",
      },
    ],
    sampleGoal: "Baca 12 Buku • 2026",
  },
  en: {
    back: "Back to home",
    tabLogin: "Sign In",
    tabRegister: "Sign Up",
    loginBadge: "Welcome back",
    loginTitle: "Sign in to Reminderkuh",
    loginDesc: "Pick up right where you left off with your goals and routines.",
    registerBadge: "New Account • Free",
    registerTitle: "Start mapping your goals",
    registerDesc:
      "Create a free account to connect yearly visions with calm daily actions.",
    forgotBadge: "Account Recovery",
    forgotTitle: "Reset Password",
    forgotDesc:
      "Enter your registered email and we'll send you a link to reset your password.",
    emailLabel: "Email",
    passwordLabel: "Password",
    confirmPasswordLabel: "Confirm Password",
    passwordHint: "At least 6 characters",
    passwordMismatch: "Passwords do not match.",
    passwordTooShort: "Password must be at least 6 characters.",
    forgotLink: "Forgot password?",
    submitLogin: "Sign In",
    submitRegister: "Create Free Account",
    submitForgot: "Send Reset Link",
    processing: "Processing...",
    or: "Or",
    googleLogin: "Sign in with Google",
    googleRegister: "Quick sign up with Google",
    noAccount: "Don't have an account?",
    hasAccount: "Already have an account?",
    backToLogin: "Back to Sign In",
    resetSent: "A password reset link has been sent to your email.",
    onboardingTitle: "One calm workspace for every goal that matters.",
    onboardingSub:
      "From yearly ambitions to 15-minute daily habits — measurable and synced in real time.",
    perks: [
      {
        title: "Connected Goals",
        desc: "Cascade Yearly → Monthly → Weekly → Daily targets automatically.",
      },
      {
        title: "Built-in Pomodoro",
        desc: "Start focused work sessions straight from any goal card.",
      },
      {
        title: "Daily Routine & Progress",
        desc: "Track daily consistency through a visual monthly heatmap.",
      },
    ],
    sampleGoal: "Read 12 Books • 2026",
  },
};

const PERK_ICONS = [Target, Timer, Repeat];

const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24">
    <path
      fill="currentColor"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export const AuthFeature = ({ initialMode = "login", onBack }) => {
  const [mode, setMode] = useState(initialMode); // "login" | "register" | "forgot"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState("");
  const [message, setMessage] = useState("");

  const { login, register, resetPassword, error, isLoading, clearError } =
    useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const language = useLanguageStore((state) => state.language);
  const copy = AUTH_COPY[language] || AUTH_COPY.id;

  const isLogin = mode === "login";
  const isRegister = mode === "register";
  const isForgotPass = mode === "forgot";

  const getFriendlyErrorMessage = (err) => {
    if (!err) return "";
    if (
      err.includes("auth/invalid-credential") ||
      err.includes("auth/wrong-password") ||
      err.includes("auth/user-not-found")
    ) {
      return language === "en"
        ? "Incorrect email or password. Please try again."
        : "Email atau password yang Anda masukkan salah. Silakan coba lagi.";
    }
    if (err.includes("auth/invalid-email")) {
      return language === "en"
        ? "Invalid email format."
        : "Format email tidak valid. Pastikan penulisan email benar.";
    }
    if (err.includes("auth/email-already-in-use")) {
      return language === "en"
        ? "This email is already registered. Please sign in instead."
        : "Email ini sudah terdaftar. Silakan gunakan email lain atau login.";
    }
    if (err.includes("auth/weak-password")) {
      return copy.passwordTooShort;
    }
    if (err.includes("auth/too-many-requests")) {
      return language === "en"
        ? "Too many failed attempts. Please try again later."
        : "Terlalu banyak percobaan gagal. Silakan coba lagi nanti.";
    }
    return language === "en"
      ? "Something went wrong. Please check your connection and try again."
      : "Terjadi kesalahan. Silakan periksa koneksi internet Anda atau coba lagi.";
  };

  const switchMode = (nextMode) => {
    clearError();
    setLocalError("");
    setMessage("");
    setMode(nextMode);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    setLocalError("");
    setMessage("");

    if (isRegister) {
      const parsed = registerValidationSchema.safeParse({
        email,
        password,
        confirmPassword,
      });
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        if (firstIssue?.message === "PASSWORD_MISMATCH") {
          setLocalError(copy.passwordMismatch);
        } else if (firstIssue?.path?.[0] === "password") {
          setLocalError(copy.passwordTooShort);
        } else {
          setLocalError(getFriendlyErrorMessage("auth/invalid-email"));
        }
        return;
      }
    }

    try {
      if (isForgotPass) {
        await resetPassword(email);
        setMessage(copy.resetSent);
      } else if (isLogin) {
        await login(email, password);
      } else {
        await register(email, password);
      }
    } catch {
      // Error is handled by store
    }
  };

  const handleGoogleAuth = async () => {
    clearError();
    setLocalError("");
    setMessage("");
    try {
      await useAuthStore.getState().loginWithGoogle();
    } catch {
      // Error is handled by store
    }
  };

  const activeError = localError || getFriendlyErrorMessage(error);

  const authFormCard = (
    <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
      {/* Card Title */}
      <div className="mb-6">
        {isForgotPass && (
          <div className="w-11 h-11 rounded-2xl bg-lime-300/10 border border-lime-300/20 text-lime-300 flex items-center justify-center mb-4">
            <KeyRound size={20} />
          </div>
        )}
        <h1 className="text-2xl font-black text-white tracking-tight">
          {isForgotPass
            ? copy.forgotTitle
            : isLogin
              ? copy.loginTitle
              : copy.registerTitle}
        </h1>
        <p className="text-gray-400 text-xs sm:text-sm mt-1.5 leading-relaxed">
          {isForgotPass
            ? copy.forgotDesc
            : isLogin
              ? copy.loginDesc
              : copy.registerDesc}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {activeError && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs sm:text-sm">
            {activeError}
          </div>
        )}
        {message && (
          <div className="p-3 rounded-xl bg-lime-500/10 border border-lime-500/20 text-lime-300 text-xs sm:text-sm">
            {message}
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-gray-400 mb-1.5">
            {copy.emailLabel}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <Mail size={16} className="text-gray-500" />
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-lime-300/40 transition-all font-sans"
              placeholder="anda@email.com"
            />
          </div>
        </div>

        {!isForgotPass && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-gray-400">
                {copy.passwordLabel}
              </label>
              {isLogin ? (
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="text-[11px] font-bold text-gray-400 hover:text-lime-300 transition-colors cursor-pointer"
                >
                  {copy.forgotLink}
                </button>
              ) : (
                <span className="text-[10px] font-semibold text-gray-500">
                  {copy.passwordHint}
                </span>
              )}
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Lock size={16} className="text-gray-500" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-11 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-lime-300/40 transition-all font-sans"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-500 hover:text-gray-300 transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        )}

        {isRegister && (
          <div>
            <label className="block text-xs font-bold text-gray-400 mb-1.5">
              {copy.confirmPasswordLabel}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Lock size={16} className="text-gray-500" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-lime-300/40 transition-all font-sans"
                placeholder="••••••••"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-lime-300 text-black font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-lime-400 transition-all disabled:opacity-50 cursor-pointer mt-2"
        >
          <span>
            {isLoading
              ? copy.processing
              : isForgotPass
                ? copy.submitForgot
                : isLogin
                  ? copy.submitLogin
                  : copy.submitRegister}
          </span>
          {!isLoading && <ArrowRight size={15} />}
        </button>

        {!isForgotPass && (
          <>
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-white/10" />
              <span className="flex-shrink-0 mx-3 text-gray-500 text-xs">
                {copy.or}
              </span>
              <div className="flex-grow border-t border-white/10" />
            </div>

            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isLoading}
              className="w-full bg-white text-black font-bold py-3 rounded-xl flex items-center justify-center gap-3 hover:bg-gray-100 transition-all disabled:opacity-50 cursor-pointer text-sm"
            >
              <GoogleIcon />
              <span>{isLogin ? copy.googleLogin : copy.googleRegister}</span>
            </button>
          </>
        )}
      </form>

      <div className="mt-6 text-center text-xs text-gray-500">
        {isForgotPass ? (
          <button
            type="button"
            onClick={() => switchMode("login")}
            className="text-lime-300 font-bold hover:underline cursor-pointer"
          >
            {copy.backToLogin}
          </button>
        ) : (
          <div>
            {isLogin ? copy.noAccount : copy.hasAccount}{" "}
            <button
              type="button"
              onClick={() => switchMode(isLogin ? "register" : "login")}
              className="text-lime-300 font-bold hover:underline cursor-pointer"
            >
              {isLogin ? copy.tabRegister : copy.tabLogin}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0d0d0f] text-white flex flex-col items-center justify-center p-4 py-20 relative overflow-hidden">
      {isLoading && <LoadingState fullScreen message={copy.processing} />}

      {/* Top Controls */}
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label={copy.back}
          className="fixed top-6 left-6 z-20 h-10 px-3.5 rounded-2xl bg-white/5 border border-white/10 hover:bg-lime-300/10 hover:border-lime-300/25 flex items-center gap-2 text-xs font-bold text-lime-300 transition-all cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span className="hidden sm:inline">{copy.back}</span>
        </button>
      )}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Toggle theme"
        className="fixed top-6 right-6 z-20 w-10 h-10 rounded-2xl bg-white/5 border border-white/10 hover:bg-lime-300/10 hover:border-lime-300/25 flex items-center justify-center text-lime-300 transition-all cursor-pointer"
      >
        {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
      </button>

      {/* Subtle Ambient Glows */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/4 w-[320px] h-[320px] bg-lime-500/10 blur-[110px] rounded-full" />
        <div className="absolute bottom-1/4 right-1/4 w-[280px] h-[280px] bg-lime-300/10 blur-[110px] rounded-full" />
      </div>

      {/* Distinct Layout: Split 2-column for Register vs Focused Single-column for Login / Forgot */}
      {isRegister ? (
        <div
          key="register-view"
          className="w-full max-w-4xl relative z-10 grid lg:grid-cols-12 gap-6 items-stretch animate-smooth-enter"
        >
          {/* Left Onboarding Showcase Panel */}
          <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden rounded-3xl bg-white/[0.02] border border-white/10 p-8 flex-col justify-between">
            <GridPattern
              width={48}
              height={48}
              strokeDasharray="3 3"
              className="[mask-image:linear-gradient(to_bottom,white,transparent_90%)] opacity-25"
            />

            <div className="relative z-10">
              <div className="flex items-center gap-2.5 mb-8">
                <img
                  src="/favicon/favicon.svg"
                  alt="Reminderkuh"
                  className="h-8 w-8 rounded-lg"
                />
                <span className="text-lg font-black text-white tracking-tight">
                  Reminder kuh
                </span>
              </div>

              <span className="inline-block px-3 py-1 rounded-full bg-lime-300/10 border border-lime-300/20 text-[10px] font-bold text-lime-300 mb-4">
                {copy.registerBadge}
              </span>
              <h2 className="text-2xl font-black text-white tracking-tight leading-snug">
                {copy.onboardingTitle}
              </h2>
              <p className="text-sm text-gray-400 mt-3 leading-relaxed">
                {copy.onboardingSub}
              </p>

              <ul className="mt-8 space-y-4">
                {copy.perks.map((perk, idx) => {
                  const Icon = PERK_ICONS[idx];
                  return (
                    <li key={perk.title} className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-lime-300/10 border border-lime-300/20 text-lime-300 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon size={16} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">
                          {perk.title}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                          {perk.desc}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Mini Progress Sample */}
            <div className="relative z-10 mt-8 rounded-2xl bg-black/40 border border-white/10 p-4">
              <div className="flex items-center justify-between text-xs font-bold mb-2">
                <span className="text-white">{copy.sampleGoal}</span>
                <span className="text-lime-300 tabular-nums">75%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                <div className="h-full w-3/4 rounded-full bg-lime-300" />
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            {authFormCard}
          </div>
        </div>
      ) : (
        <div
          key={mode}
          className="w-full max-w-md relative z-10 animate-smooth-enter"
        >
          {/* Classic Quote & Brand Header for Login */}
          <div className="text-center mb-8">
            <h2 className="text-md text-neutral-400 mb-4">
              &quot; Tetapkan tujuan tahunanmu. Pecah menjadi misi bulanan,
              target mingguan, dan aksi harian yang real &quot;
            </h2>
            <h1 className="text-3xl font-black text-lime-300/70">
              <span className="text-3xl font-black opacity-40">. </span>
              Reminder
              <span className="text-3xl font-black">kuh</span>{" "}
              <span className="text-3xl font-black opacity-40"> .</span>
            </h1>
          </div>

          {authFormCard}
        </div>
      )}
    </div>
  );
};
