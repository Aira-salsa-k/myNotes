import { create } from "zustand";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithPopup,
  GoogleAuthProvider,
} from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../../../lib/firebase";

const googleProvider = new GoogleAuthProvider();

export const useAuthStore = create((set) => ({
  user: null,
  isAdmin: false,
  isLoading: true,
  error: null,

  // Setup auth listener
  initializeAuth: () => {
    let unsubscribeAdmin = null;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (unsubscribeAdmin) unsubscribeAdmin();
      unsubscribeAdmin = null;
      set({ user, isAdmin: false, isLoading: false });

      if (!user) return;
      // Akun admin = akun yang punya dokumen admins/{uid} (dibuat lewat Firebase Console)
      unsubscribeAdmin = onSnapshot(
        doc(db, "admins", user.uid),
        (snapshot) => set({ isAdmin: snapshot.exists() }),
        (error) => {
          console.error("Error checking admin role:", error);
          set({ isAdmin: false });
        }
      );
    });
    return () => {
      if (unsubscribeAdmin) unsubscribeAdmin();
      unsubscribe();
    };
  },

  register: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      // User will be automatically picked up by onAuthStateChanged
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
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

  resetPassword: async (email) => {
    set({ isLoading: true, error: null });
    try {
      await sendPasswordResetEmail(auth, email);
      set({ isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));
