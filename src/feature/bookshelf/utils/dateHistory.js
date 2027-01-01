import {
  collection,
  onSnapshot,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { toDateKey } from "./goalPeriodUtils";

/** Menjalankan `write(batch, item)` untuk semua item, di bawah batas 500 per batch. */
export const writeInBatches = async (items, write) => {
  for (let i = 0; i < items.length; i += 450) {
    const batch = writeBatch(db);
    items.slice(i, i + 450).forEach((item) => write(batch, item));
    await batch.commit();
  }
};

/**
 * Riwayat bertanggal yang dimuat seperlunya: awalnya hanya bulan ini dan bulan
 * lalu, lalu `ensure(tanggal)` memuat bulan yang lebih lama saat dibuka.
 * Tiap rentang punya listener sendiri, jadi data lama tetap realtime tanpa
 * membaca ulang rentang yang sudah ada.
 *
 * @param {object} options
 * @param {string} options.name Nama koleksi; dokumennya punya `userId` dan `date`
 * @param {(dateKey: string) => string} [options.toBound] Batas dalam format field `date`
 * @param {(docSnap: object) => object} options.mapDoc
 * @param {(updater: (list: object[]) => object[]) => void} options.update
 * @param {(isLoading: boolean) => void} options.onLoading
 */
export const createDateHistory = ({
  name,
  toBound = (key) => key,
  mapDoc,
  update,
  onLoading,
}) => {
  let uid = null;
  let from = null;
  let chunks = [];

  const covers = (chunk, date) =>
    chunk.isAll ||
    (typeof date === "string" &&
      date >= chunk.lower &&
      (!chunk.upper || date < chunk.upper));

  const notify = () => onLoading(chunks.some((c) => !c.isSettled));

  const subscribe = (chunk) => {
    chunks.push(chunk);
    notify();
    const filters = [where("userId", "==", uid)];
    if (!chunk.isAll) filters.push(where("date", ">=", chunk.lower));
    if (chunk.upper) filters.push(where("date", "<", chunk.upper));
    chunk.unsubscribe = onSnapshot(
      query(collection(db, name), ...filters),
      (snapshot) => {
        const docs = snapshot.docs.map(mapDoc);
        update((list) => [
          ...list.filter((item) => !covers(chunk, item.date)),
          ...docs,
        ]);
        chunk.isReady = true;
        chunk.isSettled = true;
        notify();
      },
      (error) => {
        console.error(`Error loading ${name}:`, error);
        // Indeks belum dipasang: muat semuanya seperti dulu daripada kosong
        if (error.code === "failed-precondition" && !chunk.isAll) {
          if (chunks.some((c) => c.isAll)) return;
          chunks.forEach((c) => c.unsubscribe?.());
          chunks = [];
          subscribe({ isAll: true });
          return;
        }
        chunk.isSettled = true;
        notify();
      }
    );
  };

  const ensure = (dateKey) => {
    if (!uid || !/^\d{4}-\d{2}/.test(dateKey || "")) return;
    if (chunks.some((c) => c.isAll)) return;
    const start = `${dateKey.slice(0, 7)}-01`;
    if (from && start >= from) return;
    const upper = from ? toBound(from) : null;
    from = start;
    subscribe({ lower: toBound(start), upper });
  };

  const stop = () => {
    chunks.forEach((c) => c.unsubscribe?.());
    chunks = [];
    uid = null;
    from = null;
  };

  return {
    start: (userId) => {
      stop();
      uid = userId;
      const now = new Date();
      ensure(toDateKey(new Date(now.getFullYear(), now.getMonth() - 1, 1)));
    },
    ensure,
    stop,
    /** Apakah dokumen bertanggal ini sudah dijaga oleh sebuah listener? */
    isCovered: (date) => chunks.some((c) => covers(c, date)),
    /** Apakah data untuk tanggal ini sudah selesai dimuat? */
    isReady: (date) => chunks.some((c) => c.isReady && covers(c, date)),
  };
};
