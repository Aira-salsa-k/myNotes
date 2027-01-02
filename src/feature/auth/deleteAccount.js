import {
  EmailAuthProvider,
  GoogleAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
} from "firebase/auth";
import {
  clearIndexedDbPersistence,
  collection,
  deleteDoc,
  doc,
  getDocsFromServer,
  query,
  terminate,
  where,
} from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import { useNotificationStore } from "../bookshelf/stores/useNotificationStore";
import { startUserData, stopUserData } from "../bookshelf/stores/userData";
import { writeInBatches } from "../bookshelf/utils/dateHistory";

// Semua koleksi yang dokumennya punya `userId`. Koleksi baru wajib ditambahkan di sini.
const USER_COLLECTIONS = [
  "routineLogs",
  "pomodoroSessions",
  "routines",
  "goals",
  "goalCategories",
];
const DELETED_FLAG = "accountDeleted";

export const hasPassword = (user) =>
  Boolean(user?.providerData.some((p) => p.providerId === EmailAuthProvider.PROVIDER_ID));

const clearLocalData = async (uid) => {
  try {
    // Kunci per akun selalu berakhiran `:<uid>`; milik akun lain di browser ini dibiarkan
    Object.keys(localStorage)
      .filter((key) => key.endsWith(`:${uid}`))
      .forEach((key) => localStorage.removeItem(key));
    useNotificationStore.setState((state) => ({
      items: state.items.filter((item) => item.uid !== uid),
      toasts: [],
    }));
    sessionStorage.setItem(DELETED_FLAG, "1");
    await terminate(db);
    await clearIndexedDbPersistence(db);
  } catch (error) {
    // Misalnya masih ada tab lain yang terbuka. Akunnya sendiri sudah terhapus.
    console.warn("Local data was not fully cleared:", error);
  }
};

/**
 * Menghapus semua data lalu akun yang sedang login, kemudian memuat ulang halaman.
 * Akun dihapus paling akhir: kalau gagal di tengah, pengguna masih bisa masuk dan mengulang.
 *
 * @param {object} options
 * @param {string} options.password Hanya untuk akun yang punya password
 * @param {() => void} options.onDeleting Dipanggil setelah identitas terkonfirmasi
 */
export const deleteAccount = async ({ password, onDeleting }) => {
  const user = auth.currentUser;
  if (hasPassword(user)) {
    await reauthenticateWithCredential(
      user,
      EmailAuthProvider.credential(user.email, password)
    );
  } else {
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
  }

  onDeleting();
  // Listener kategori membuat ulang kategori bawaan saat kosong, jadi harus berhenti dulu
  stopUserData();
  try {
    for (const name of USER_COLLECTIONS) {
      const snapshot = await getDocsFromServer(
        query(collection(db, name), where("userId", "==", user.uid))
      );
      await writeInBatches(snapshot.docs, (batch, docSnap) => batch.delete(docSnap.ref));
    }
    // Ditolak kalau masukan terakhir baru saja dikirim; isinya hanya waktu kirim
    await deleteDoc(doc(db, "feedbackLimits", user.uid)).catch((error) =>
      console.warn("Feedback limit was not deleted:", error)
    );
    await deleteUser(user);
  } catch (error) {
    startUserData();
    throw error;
  }

  await clearLocalData(user.uid);
  window.location.replace("/");
};

export const wasAccountDeleted = () => {
  try {
    return sessionStorage.getItem(DELETED_FLAG) === "1";
  } catch {
    return false;
  }
};

export const forgetAccountDeleted = () => {
  try {
    sessionStorage.removeItem(DELETED_FLAG);
  } catch {
    // tanpa sessionStorage, pesannya memang tidak pernah muncul
  }
};
