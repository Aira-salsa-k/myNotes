import { useCallback, useState, useSyncExternalStore } from "react";

const STORAGE_KEY = "collapsedColumns";
// Di bawah 1024px kolom papan tersusun ke bawah, jadi perlu bisa ditutup
const compactQuery = window.matchMedia("(max-width: 1023px)");

const subscribe = (onChange) => {
  compactQuery.addEventListener("change", onChange);
  return () => compactQuery.removeEventListener("change", onChange);
};

const readCollapsed = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
};

/** Kolom papan yang ditutup, diingat di browser ini. Hanya berlaku di layar sempit. */
export const useCollapsedColumns = () => {
  const isCompact = useSyncExternalStore(subscribe, () => compactQuery.matches);
  const [collapsed, setCollapsed] = useState(readCollapsed);

  const setColumns = useCallback((keys, isCollapsed) => {
    setCollapsed((previous) => {
      const next = new Set(previous);
      keys.forEach((key) => (isCollapsed ? next.add(key) : next.delete(key)));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        // tanpa localStorage, pilihan hanya berlaku sampai halaman dimuat ulang
      }
      return next;
    });
  }, []);

  return { isCompact, collapsed, setColumns };
};
