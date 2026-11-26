import React, { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import { Trash2 } from "lucide-react";
import { db } from "../../../lib/firebase";
import { useLanguageStore } from "../stores/useLanguageStore";
import { LoadingState } from "./LoadingState";

const MAX_ITEMS = 200;

// Hanya dirender untuk admin; akses datanya tetap dijaga oleh Firestore rules
export const FeedbackInbox = () => {
  const language = useLanguageStore((state) => state.language);
  const isEn = language === "en";
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const q = query(collection(db, "feedback"), orderBy("timestamp", "desc"), limit(MAX_ITEMS));
    return onSnapshot(
      q,
      (snapshot) =>
        setItems(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }))),
      (err) => {
        console.error("Error fetching feedback:", err);
        setError(err.message);
      }
    );
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm(isEn ? "Delete this feedback?" : "Hapus feedback ini?")) return;
    try {
      await deleteDoc(doc(db, "feedback", id));
    } catch (err) {
      console.error("Error deleting feedback:", err);
      setError(err.message);
    }
  };

  if (!items && !error) {
    return <LoadingState message={isEn ? "Loading feedback..." : "Memuat feedback..."} />;
  }

  return (
    <section className="flex flex-col gap-4 max-w-3xl mx-auto w-full">
      <h2 className="text-xl font-black text-white">
        {isEn ? "Feedback Inbox" : "Kotak Feedback"}{" "}
        <span className="text-sm text-lime-300">({items?.length || 0})</span>
      </h2>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {items?.length === 0 && (
        <p className="py-16 text-center text-sm text-gray-500 border border-dashed border-white/10 rounded-3xl">
          {isEn ? "No feedback yet." : "Belum ada feedback."}
        </p>
      )}

      {items?.map((item) => (
        <article key={item.id} className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm text-white whitespace-pre-wrap break-words min-w-0">
              {item.content}
            </p>
            <button
              type="button"
              onClick={() => handleDelete(item.id)}
              aria-label={isEn ? "Delete" : "Hapus"}
              className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-all shrink-0"
            >
              <Trash2 size={14} />
            </button>
          </div>
          <p className="mt-3 text-[10px] text-gray-500 break-words">
            {item.timestamp?.toDate?.().toLocaleString(isEn ? "en-US" : "id-ID") || "-"}
            {" · "}
            {String(item.deviceInfo || "-")}
          </p>
        </article>
      ))}
    </section>
  );
};
