import { useEffect, useState } from "react";
import GoalPlannerFeature from "./feature/bookshelf/GoalPlannerFeature";
import { AuthFeature } from "./feature/auth/AuthFeature";
import { LandingPage } from "./feature/landing/LandingPage";
import { useAuthStore } from "./feature/auth/stores/useAuthStore";
import { useGoalStore } from "./feature/bookshelf/stores/useGoalStore";
import { usePomodoroStore } from "./feature/bookshelf/stores/usePomodoroStore";
import { useRoutineStore } from "./feature/bookshelf/stores/useRoutineStore";
import { useLanguageStore } from "./feature/bookshelf/stores/useLanguageStore";
import { useThemeStore } from "./feature/bookshelf/stores/useThemeStore";
import { LoadingState } from "./feature/bookshelf/components/LoadingState";
import "./App.css";

function App() {
  const { user, isLoading, initializeAuth } = useAuthStore();
  const { t } = useLanguageStore();
  // Untuk pengunjung yang belum login: null = landing page, selain itu halaman auth
  const [authMode, setAuthMode] = useState(null);
  const initializeTheme = useThemeStore((state) => state.initializeTheme);

  useEffect(() => {
    initializeTheme();
  }, [initializeTheme]);

  useEffect(() => {
    const unsubscribe = initializeAuth();
    return () => unsubscribe();
  }, [initializeAuth]);

  useEffect(() => {
    if (user) {
      useGoalStore.getState().initializeGoals();
      useGoalStore.getState().initializeCategories();
      usePomodoroStore.getState().initializeSessions();
      useRoutineStore.getState().initializeRoutines();
    } else {
      useGoalStore.getState().clearGoals();
      usePomodoroStore.getState().clearSessions();
      useRoutineStore.getState().clearRoutines();
    }
  }, [user]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0b0b0b] flex items-center justify-center text-lime-300">
        <LoadingState message={t("app.loading")} />
      </div>
    );
  }

  const openAuth = (mode) => {
    useAuthStore.getState().clearError();
    window.scrollTo(0, 0);
    setAuthMode(mode);
  };

  if (user) return <GoalPlannerFeature />;

  if (!authMode) {
    return (
      <LandingPage
        onLogin={() => openAuth("login")}
        onRegister={() => openAuth("register")}
      />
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
