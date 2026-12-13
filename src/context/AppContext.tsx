import React, { createContext, useCallback, useContext, useState } from "react";
import { ScreenTab, UserStats } from "../types";
import { useScreenNavigation } from "./useScreenNavigation";

interface AppContextType {
  currentTab: ScreenTab;
  setCurrentTab: (tab: ScreenTab) => void;
  /** Resumen para Inicio y Perfil; lo completa JourneyContext con datos del servidor. */
  userStats: UserStats;
  updateUser: (stats: Partial<UserStats>) => void;
}

const initialStats: UserStats = {
  name: "",
  username: "",
  title: "En entrenamiento",
  level: 1,
  xp: 0,
  streakDays: 0,
  accuracy: 0,
  completedActivities: 0,
  weeklySessions: 0,
  totalPlayTime: "0 min",
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentTab, setCurrentTab } = useScreenNavigation();
  const [userStats, setUserStats] = useState<UserStats>(initialStats);
  // Estable: JourneyContext lo usa como dependencia de un efecto.
  const updateUser = useCallback(
    (stats: Partial<UserStats>) => setUserStats((prev) => ({ ...prev, ...stats })),
    [],
  );

  return (
    <AppContext.Provider value={{ currentTab, setCurrentTab, userStats, updateUser }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};
