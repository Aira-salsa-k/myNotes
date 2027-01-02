import { collection, doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { auth, db } from "./firebase";

/**
 * Mengirim masukan ke kotak admin. Firestore rules mewajibkan pembaruan `feedbackLimits`
 * dalam batch yang sama dan menolak kiriman berikutnya selama 25 detik.
 */
export const sendFeedback = async (content) => {
  const feedbackRef = doc(collection(db, "feedback"));
  const batch = writeBatch(db);
  batch.set(feedbackRef, {
    content,
    timestamp: serverTimestamp(),
    deviceInfo: navigator.userAgent.slice(0, 500),
  });
  batch.set(doc(db, "feedbackLimits", auth.currentUser.uid), {
    lastId: feedbackRef.id,
    lastAt: serverTimestamp(),
  });
  await batch.commit();
};

/** Ditolak server karena dikirim terlalu cepat setelah masukan sebelumnya. */
export const isSentTooSoon = (error) => error?.code === "permission-denied";
