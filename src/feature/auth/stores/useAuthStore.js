import { create } from "zustand";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithPopup,
  GoogleAuthProvider,
} from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../../../lib/firebase";

const googleProvider = new GoogleAuthProvider();

let unsubscribeAdmin = null;

const unwatchAdmin = () => {
  if (unsubscribeAdmin) unsubscribeAdmin();
  unsubscribeAdmin = null;
};

// Akun admin = akun yang punya dokumen admins/{uid} (dibuat lewat Firebase Console)
const watchAdmin = (uid) => {
  unwatchAdmin();
  unsubscribeAdmin = onSnapshot(
    doc(db, "admins", uid),
    (snapshot) => useAuthStore.setState({ isAdmin: snapshot.exists() }),
    (error) => {
      console.error("Error checking admin role:", error);
      useAuthStore.setState({ isAdmin: false });
    }
  );
};

export const useAuthStore = create((set, get) => ({
  user: null,
  isVerified: false,
  isAdmin: false,
  isLoading: true,
  error: null,

  // Setup auth listener
  initializeAuth: () =>
    onAuthStateChanged(auth, (user) => {
      unwatchAdmin();
      set({
        user,
        isVerified: Boolean(user?.emailVerified),
        isAdmin: false,
        isLoading: false,
      });
      if (user?.emailVerified) watchAdmin(user.uid);
    }),

  sendVerification: async (language) => {
    auth.languageCode = language;
    await sendEmailVerification(auth.currentUser);
  },

  /** Menanyakan status verifikasi terbaru ke server. */
  refreshVerification: async () => {
    const user = auth.currentUser;
    if (!user) return false;
    await user.reload();
    if (!user.emailVerified) return false;
    // Firestore rules membaca status dari token, jadi tokennya harus ikut baru
    await user.getIdToken(true);
    if (!get().isVerified) {
      set({ isVerified: true });
      watchAdmin(user.uid);
    }
    return true;
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  loginWithGoogle: async () => {
    set({ isLoading: true, error: null });
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    set({ isLoading: true, error: null });
    try {
      await signOut(auth);
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  // Tidak memakai isLoading: App akan memuat ulang halaman login dan pesannya hilang
  resetPassword: async (email) => {
    set({ error: null });
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error) {
      // Jangan beri tahu email mana yang terdaftar
      if (error.code === "auth/user-not-found") return;
      set({ error: error.message });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));
