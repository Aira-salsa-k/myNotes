// Jadwal pesan survei: hari sejak akun dibuat
export const SURVEY_DAYS = [3, 7, 14, 21, 30];

const DAY_MS = 86400000;
const getKey = (uid) => `survey:${uid}`;

export const getAccountAgeDays = (createdAt, now = Date.now()) => {
  const age = Math.floor((now - new Date(createdAt).getTime()) / DAY_MS);
  return Number.isFinite(age) ? Math.max(0, age) : 0;
};

/** Jadwal terakhir yang sudah lewat, atau 0 kalau belum ada. */
export const getDueSurveyDay = (ageDays) =>
  SURVEY_DAYS.findLast((day) => ageDays >= day) ?? 0;

// Disimpan per akun di browser ini, sama seperti status panduan
export const readSurveyState = (uid) => {
  try {
    const saved = JSON.parse(localStorage.getItem(getKey(uid))) || {};
    return {
      isAnswered: saved.isAnswered === true,
      dismissedDay: Number(saved.dismissedDay) || 0,
    };
  } catch {
    return { isAnswered: false, dismissedDay: 0 };
  }
};

export const saveSurveyState = (uid, state) => {
  try {
    localStorage.setItem(getKey(uid), JSON.stringify(state));
  } catch {
    // tanpa localStorage, pesan muncul lagi saat dibuka berikutnya
  }
};
