import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { Heart, MessageSquareHeart, Send, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { db } from "../../../lib/firebase";
import { useAuthStore } from "../../auth/stores/useAuthStore";
import { useLanguageStore } from "../stores/useLanguageStore";
import { getPanelAnchor } from "../utils/panelAnchor";
import {
  getAccountAgeDays,
  getDueSurveyDay,
  readSurveyState,
  saveSurveyState,
} from "../utils/survey";

const POPUP_DELAY_MS = 2500;
const HOUR_MS = 3600000;
const MAX_LENGTH = 1000;

// `value` dikirim ke Kotak Feedback, jadi selalu berbahasa Indonesia
const BUDGETS = [
  { value: "Belum mau bayar", id: "Belum mau bayar", en: "Not ready to pay" },
  { value: "Rp10.000/bulan", id: "Rp10.000/bulan", en: "Rp10,000/month" },
  { value: "Rp15.000/bulan", id: "Rp15.000/bulan", en: "Rp15,000/month" },
  { value: "Rp25.000/bulan", id: "Rp25.000/bulan", en: "Rp25,000/month" },
  { value: "Rp50.000/bulan", id: "Rp50.000/bulan", en: "Rp50,000/month" },
  { value: "Sekali bayar (lifetime)", id: "Sekali bayar saja", en: "One-time payment" },
];

const TEXT = {
  id: {
    title: "Pesan dari pembuat aplikasi",
    question: "Sejauh ini, kamu puas memakai Reminderkuh?",
    yes: "Puas",
    no: "Belum puas",
    budgetReason:
      "Senang mendengarnya! Di balik Reminderkuh ada server yang harus terus menyala dan programmer yang merawatnya. Dukunganmu bikin aplikasi ini terus hidup.",
    budget: "Kira-kira, berapa budget yang nyaman buat kamu?",
    budgetHint: "Tenang, ini cuma survei. Kamu tidak akan ditagih.",
    missing: "Apa yang masih kurang atau mengganggu?",
    note: "Pesan tambahan (opsional)",
    send: "Kirim",
    sending: "Mengirim...",
    back: "Kembali",
    later: "Nanti saja",
    close: "Tutup",
    thanks: "Terima kasih!",
    thanksBody: "Jawabanmu sudah terkirim dan sangat membantu pengembangan Reminderkuh.",
    again: "Kirim pesan lagi",
    error: "Jawaban gagal dikirim. Periksa koneksi internetmu, lalu coba lagi.",
  },
  en: {
    title: "A message from the developer",
    question: "Are you happy with Reminderkuh so far?",
    yes: "Happy",
    no: "Not yet",
    budgetReason:
      "Glad to hear it! Behind Reminderkuh are servers that have to stay on and a developer who looks after it. Your support keeps the app alive.",
    budget: "What budget would feel comfortable for you?",
    budgetHint: "Don't worry, this is only a survey. You will not be charged.",
    missing: "What is missing or getting in your way?",
    note: "Anything else? (optional)",
    send: "Send",
    sending: "Sending...",
    back: "Back",
    later: "Maybe later",
    close: "Close",
    thanks: "Thank you!",
    thanksBody: "Your answer was sent and really helps improve Reminderkuh.",
    again: "Send another message",
    error: "Your answer could not be sent. Check your connection and try again.",
  },
};

const PRIMARY =
  "flex-1 rounded-xl bg-lime-300 px-4 py-3 text-sm font-bold text-black hover:bg-lime-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2";
const SECONDARY =
  "rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm font-bold text-gray-400 hover:text-white transition-colors";

/** Ikon pesan di navbar + pop-up survei pada hari ke-3, 7, 14, 21, dan 30. */
export const SurveyMessage = ({ isPaused }) => {
  const language = useLanguageStore((state) => state.language);
  const text = TEXT[language] || TEXT.id;
  const user = useAuthStore((state) => state.user);
  const uid = user?.uid;

  const [now, setNow] = useState(() => Date.now());
  const [saved, setSaved] = useState(() => readSurveyState(uid));
  const [anchor, setAnchor] = useState(null);
  const [isSatisfied, setIsSatisfied] = useState(null);
  const [budget, setBudget] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const buttonRef = useRef(null);

  const ageDays = getAccountAgeDays(user?.metadata?.creationTime, now);
  const dueDay = getDueSurveyDay(ageDays);
  const isWaiting = dueDay > 0 && !saved.isAnswered;
  const shouldPopUp = isWaiting && dueDay > saved.dismissedDay;
  const isOpen = Boolean(anchor);

  const open = () => setAnchor(getPanelAnchor(buttonRef.current));
  const remember = (next) => {
    saveSurveyState(uid, next);
    setSaved(next);
  };
  const reset = () => {
    setIsSatisfied(null);
    setBudget("");
    setNote("");
    setStatus("idle");
  };
  const close = () => {
    setAnchor(null);
    if (dueDay > saved.dismissedDay) remember({ ...saved, dismissedDay: dueDay });
    if (status === "sent") reset();
  };

  // Tab yang dibiarkan terbuka berhari-hari tetap mengikuti jadwal
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), HOUR_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!shouldPopUp || isPaused || isOpen) return undefined;
    const timer = setTimeout(open, POPUP_DELAY_MS);
    return () => clearTimeout(timer);
  }, [shouldPopUp, isPaused, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    window.addEventListener("resize", open);
    window.addEventListener("scroll", open, true);
    return () => {
      window.removeEventListener("resize", open);
      window.removeEventListener("scroll", open, true);
    };
  }, [isOpen]);

  const canSend =
    status !== "sending" && (isSatisfied ? Boolean(budget) : Boolean(note.trim()));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSend) return;
    setStatus("sending");
    const lines = [
      `[Survei hari ke-${ageDays}]`,
      `Puas: ${isSatisfied ? "Ya" : "Belum"}`,
      ...(isSatisfied ? [`Budget: ${budget}`] : []),
      ...(note.trim() ? [`Pesan: ${note.trim()}`] : []),
    ];
    try {
      // Bentuk dokumennya sama dengan feedback di footer, jadi masuk ke kotak yang sama
      await addDoc(collection(db, "feedback"), {
        content: lines.join("\n"),
        timestamp: serverTimestamp(),
        deviceInfo: navigator.userAgent,
      });
      remember({ isAnswered: true, dismissedDay: Math.max(dueDay, saved.dismissedDay) });
      setStatus("sent");
    } catch (error) {
      console.error("Error sending survey:", error);
      setStatus("error");
    }
  };

  const renderBody = () => {
    if (status === "sent") {
      return (
        <div className="flex flex-col items-center gap-3 py-4 text-center" role="status">
          <Heart size={32} className="text-lime-300" />
          <p className="text-lg font-bold text-white">{text.thanks}</p>
          <p className="text-sm text-gray-400">{text.thanksBody}</p>
          <div className="mt-2 flex w-full gap-2">
            <button type="button" onClick={reset} className={SECONDARY}>
              {text.again}
            </button>
            <button type="button" onClick={close} className={PRIMARY}>
              {text.close}
            </button>
          </div>
        </div>
      );
    }

    if (isSatisfied === null) {
      return (
        <div className="flex flex-col gap-4">
          <p className="text-base font-bold text-white">{text.question}</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { value: true, label: text.yes, icon: <ThumbsUp size={22} /> },
              { value: false, label: text.no, icon: <ThumbsDown size={22} /> },
            ].map(({ value, label, icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => setIsSatisfied(value)}
                className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-4 text-sm font-bold text-white hover:border-lime-300/50 hover:bg-lime-300/10 transition-colors"
              >
                <span className="text-lime-300">{icon}</span>
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={close}
            className="self-center px-3 py-2 text-sm text-gray-400 hover:text-white"
          >
            {text.later}
          </button>
        </div>
      );
    }

    return (
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {isSatisfied && (
          <p className="text-sm leading-relaxed text-gray-300">{text.budgetReason}</p>
        )}
        {isSatisfied && (
          <fieldset>
            <legend className="text-base font-bold text-white">{text.budget}</legend>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-400">{text.budgetHint}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {BUDGETS.map((option) => (
                <label
                  key={option.value}
                  className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center text-sm font-bold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lime-300 ${
                    budget === option.value
                      ? "border-lime-300 bg-lime-300 text-black"
                      : "border-white/10 bg-white/5 text-white hover:border-lime-300/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="survey-budget"
                    value={option.value}
                    checked={budget === option.value}
                    onChange={() => setBudget(option.value)}
                    className="sr-only"
                  />
                  {option[language] || option.id}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <label className="flex flex-col gap-2">
          <span
            className={isSatisfied ? "text-xs text-gray-400" : "text-base font-bold text-white"}
          >
            {isSatisfied ? text.note : text.missing}
          </span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={MAX_LENGTH}
            rows={isSatisfied ? 2 : 4}
            className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-base sm:text-sm text-white outline-none focus:border-lime-300/50"
          />
        </label>
        {status === "error" && (
          <p role="alert" className="text-sm text-red-400">
            {text.error}
          </p>
        )}
        <div className="flex gap-2">
          <button type="button" onClick={reset} className={SECONDARY}>
            {text.back}
          </button>
          <button type="submit" disabled={!canSend} className={PRIMARY}>
            <Send size={16} /> {status === "sending" ? text.sending : text.send}
          </button>
        </div>
      </form>
    );
  };

  return (
    <div className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => {
          // Jangan sampai klik ini ikut menutup sidebar
          e.stopPropagation();
          if (isOpen) close();
          else open();
        }}
        title={text.title}
        aria-label={text.title}
        aria-expanded={isOpen}
        className="relative w-11 h-11 rounded-2xl bg-white/5 border border-white/10 hover:bg-lime-300/10 hover:border-lime-300/30 flex items-center justify-center transition-all cursor-pointer"
      >
        <MessageSquareHeart size={18} className="text-lime-300" />
        {isWaiting && (
          <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-red-500" />
        )}
      </button>

      {isOpen &&
        createPortal(
          <div
            role="dialog"
            aria-label={text.title}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.key === "Escape" && close()}
            style={anchor}
            className="fixed w-[calc(100vw-2rem)] max-w-[380px] z-[90] rounded-3xl bg-[#1a1a1d] border border-white/10 shadow-2xl overflow-y-auto overscroll-contain custom-scrollbar p-5 text-left"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-xs font-bold text-gray-400">{text.title}</h3>
              <button
                type="button"
                onClick={close}
                aria-label={text.close}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5"
              >
                <X size={16} />
              </button>
            </div>
            {renderBody()}
          </div>,
          document.body
        )}
    </div>
  );
};
