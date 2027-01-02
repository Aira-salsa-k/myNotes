import { useCallback, useEffect, useState } from "react";
import GoalPlannerFeature from "./feature/bookshelf/GoalPlannerFeature";
import { AuthFeature } from "./feature/auth/AuthFeature";
import { VerifyEmail } from "./feature/auth/VerifyEmail";
import { LandingPage } from "./feature/landing/LandingPage";
import { useAuthStore } from "./feature/auth/stores/useAuthStore";
import { forgetAccountDeleted, wasAccountDeleted } from "./feature/auth/deleteAccount";
import { startUserData, stopUserData } from "./feature/bookshelf/stores/userData";
import { useLanguageStore } from "./feature/bookshelf/stores/useLanguageStore";
import { useThemeStore } from "./feature/bookshelf/stores/useThemeStore";
import { Notification } from "./components/ui/notification";
import { LoadingState } from "./feature/bookshelf/components/LoadingState";
import "./App.css";

function App() {
  const { user, isVerified, isLoading, initializeAuth } = useAuthStore();
  const { t } = useLanguageStore();
  // Untuk pengunjung yang belum login: null = landing page, selain itu halaman auth
  const [authMode, setAuthMode] = useState(null);
  const [isAccountDeleted, setIsAccountDeleted] = useState(wasAccountDeleted);
  const hideAccountDeleted = useCallback(() => setIsAccountDeleted(false), []);
  const initializeTheme = useThemeStore((state) => state.initializeTheme);

  // Pesannya cukup tampil sekali setelah halaman dimuat ulang
  useEffect(() => {
    forgetAccountDeleted();
  }, []);

  useEffect(() => {
    initializeTheme();
  }, [initializeTheme]);

  useEffect(() => {
    const unsubscribe = initializeAuth();
    return () => unsubscribe();
  }, [initializeAuth]);

  useEffect(() => {
    if (user && isVerified) {
      startUserData();
    } else {
      stopUserData();
    }
  }, [user, isVerified]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#141416] flex items-center justify-center text-lime-300">
        <LoadingState message={t("app.loading")} />
      </div>
    );
  }

  const openAuth = (mode) => {
    useAuthStore.getState().clearError();
    window.scrollTo(0, 0);
    setAuthMode(mode);
  };

  if (user) return isVerified ? <GoalPlannerFeature /> : <VerifyEmail />;

  if (!authMode) {
    return (
      <>
        <LandingPage
          onLogin={() => openAuth("login")}
          onRegister={() => openAuth("register")}
        />
        {isAccountDeleted && (
          <Notification
            message={t("app.account_deleted")}
            duration={8000}
            onClose={hideAccountDeleted}
          />
        )}
      </>
    );
  }

  return (
    <AuthFeature
      initialMode={authMode}
      onBack={() => openAuth(null)}
    />
  );
}

export default App;
