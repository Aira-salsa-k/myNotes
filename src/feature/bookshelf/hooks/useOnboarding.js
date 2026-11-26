import { useState } from "react";
import { useAuthStore } from "../../auth/stores/useAuthStore";
import { useGoalStore } from "../stores/useGoalStore";

// Status "sudah lihat" disimpan per akun di browser ini
const getKey = (uid) => `onboardingSeen:${uid}`;

const hasSeen = (uid) => {
  try {
    return localStorage.getItem(getKey(uid)) === "1";
  } catch {
    return false;
  }
};

export const useOnboarding = () => {
  const uid = useAuthStore((state) => state.user?.uid);
  const [isTourOpen, setTourOpen] = useState(() => !hasSeen(uid));

  const closeTour = (completed) => {
    try {
      localStorage.setItem(getKey(uid), "1");
    } catch {
      // tanpa localStorage, panduan muncul lagi saat dibuka berikutnya
    }
    if (completed) useGoalStore.getState().setSelectedTimeframe("Yearly");
    setTourOpen(false);
  };

  return { isTourOpen, openTour: () => setTourOpen(true), closeTour };
};
