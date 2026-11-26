import { collection, doc, serverTimestamp } from "firebase/firestore";
import { db } from "../../../../lib/firebase";

export const DEFAULT_WORK_DURATION = 25 * 60; // 25 minutes in seconds
export const DEFAULT_BREAK_DURATION = 5 * 60; // 5 minutes in seconds

export const toLocalDateString = (dateInput = new Date()) => {
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    return dateInput;
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const buildIsoDateForTarget = (targetDateStr) => {
  if (!targetDateStr) return new Date().toISOString();
  if (targetDateStr.includes("T")) return targetDateStr;
  // Construct local noon timestamp for YYYY-MM-DD so timezone offsets never shift the day
  const [y, m, d] = targetDateStr.split("-").map(Number);
  if (!y || !m || !d) return new Date().toISOString();
  const localDate = new Date(y, m - 1, d, 12, 0, 0);
  return localDate.toISOString();
};

export const playTimerCompleteSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const audioCtx = new AudioCtx();
    const playBeep = (time) => {
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      gainNode.gain.setValueAtTime(0, time);
      gainNode.gain.linearRampToValueAtTime(1, time + 0.05);
      gainNode.gain.linearRampToValueAtTime(0, time + 0.15);

      oscillator.start(time);
      oscillator.stop(time + 0.2);
    };

    const start = audioCtx.currentTime;
    [0, 0.4, 0.8, 1.2, 1.6, 2.0].forEach((offset) => {
      playBeep(start + offset);
    });
  } catch (e) {
    console.error("Audio playback failed", e);
  }
};

export const buildSessionPayload = ({
  userId,
  goalId,
  goalTitle,
  goalCategory = "Uncategorized",
  duration,
  date = new Date().toISOString(),
  type,
}) => {
  const ref = doc(collection(db, "pomodoroSessions"));
  const data = {
    userId,
    goalId,
    goalTitle,
    goalCategory: goalCategory || "Uncategorized",
    duration,
    date,
    createdAt: serverTimestamp(),
    ...(type ? { type } : {}),
  };
  return { ref, data };
};

