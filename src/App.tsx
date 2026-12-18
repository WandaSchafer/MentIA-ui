import { useVisibleViewport } from "./hooks/useVisibleViewport";
import { InstallAppProvider } from "./components/InstallApp";
import { AdminMetricsScreen } from "./screens/AdminMetricsScreen";
import { LibraryScreen } from "./screens/LibraryScreen";
import { SupervisorScreen } from "./screens/SupervisorScreen";
import { SimpleHomeScreen } from "./screens/SimpleHomeScreen";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { AppProvider, useApp } from "./context/AppContext";
import { Header } from "./components/Header";
import { BottomNav, navigationTabs } from "./components/BottomNav";
import { AppBackground } from "./ui";
import { BarChart3, History, Award, Trophy } from "lucide-react";
import { RankingScreen } from "./screens/RankingScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { GameSessionScreen } from "./screens/GameSessionScreen";
import { ProgressScreen } from "./screens/ProgressScreen";
import { JourneyProvider, supervisorTabs, useJourney } from "./context/JourneyContext";
import { AuthScreen, ConfigurationScreen, TrainingScreen, WelcomeScreen } from "./screens/AccessScreens";
import {
  ResultsScreen,
  HistoryScreen,
  AchievementsScreen,
} from "./screens/FlowScreens";
import { ProfileScreen } from "./screens/ProfileScreen";
import { AdminScreen } from "./screens/AdminScreen";

const MainLayout: React.FC = () => {
  useVisibleViewport();
  const { currentTab, setCurrentTab } = useApp();
  const journey = useJourney();
  const publicTabs = ["landing", "registro", "ingreso", "recuperacion"];
  React.useEffect(() => {
    if (!journey.ready) return;
    if (!journey.username && !publicTabs.includes(currentTab))
      setCurrentTab("ingreso");
    else if (journey.username && journey.isSupervisor && !supervisorTabs.includes(currentTab))
      setCurrentTab("acompanar");
    else if (journey.username && !journey.isSupervisor && currentTab === "acompanar")
      setCurrentTab("inicio");
    else if (
      journey.username &&
      journey.profile &&
      !journey.configured &&
      ![...publicTabs, "configuracion"].includes(currentTab)
    )
      setCurrentTab("configuracion");
    else if (journey.username && currentTab === "juego" && !journey.session)
      setCurrentTab("entrenar");
  }, [currentTab, journey.ready, journey.username, journey.profile, journey.configured, journey.session, journey.isSupervisor]);
  const { isDark } = useTheme();
  // La versión simplificada del supervisado agranda todo un poco, también lo que se abre por encima de la app.
  React.useEffect(() => {
    const root = document.documentElement;
    if (journey.isSupervised) root.dataset.simple = "";
    else delete root.dataset.simple;
    return () => { delete root.dataset.simple; };
  }, [journey.isSupervised]);

  const renderActiveScreen = () => {
    switch (currentTab) {
      case "landing":
        return <WelcomeScreen />;
      case "inicio":
        return journey.isSupervised ? <SimpleHomeScreen /> : <HomeScreen />;
      case "biblioteca":
        return <LibraryScreen />;
      case "entrenar":
      case "evaluacion":
        return <TrainingScreen />;
      case "juego":
        return <GameSessionScreen />;
      case "registro":
      case "ingreso":
      case "recuperacion":
        return <AuthScreen key={currentTab} mode={currentTab} />;
      case "configuracion":
        return <ConfigurationScreen />;
      case "resultado":
        return <ResultsScreen />;
      case "historial":
        return <HistoryScreen />;
      case "logros":
        return <AchievementsScreen />;
      case "ranking":
        return <RankingScreen />;
      case "progreso":
        return <ProgressScreen />;
      case "perfil":
        return <ProfileScreen />;
      case "admin":
        return <AdminScreen />;
      case "acompanar":
        return <SupervisorScreen />;
      default:
        return <HomeScreen />;
    }
  };

  return (
    <div data-theme={isDark ? "dark" : "light"} className={`app-root w-full flex flex-col items-center justify-start ${isDark ? "dark" : "light"}`}>
      <AppBackground />
      {/* Main Container */}
      <div className="app-workspace">
        <div
          id="phone-frame-container"
          data-screen={currentTab}
          data-navigation={navigationTabs.includes(currentTab) && currentTab !== "admin"}
          data-theme={isDark ? "dark" : "light"}
          className={`app-frame ${isDark ? "dark" : "light"}`}
        >
          {/* Screen Top Header (except on landing onboarding screen) */}
          {!publicTabs.includes(currentTab) && currentTab !== "juego" && (
            <Header />
          )}

          {journey.notice && (
            <div role="alert" className="app-notice">
              <span>{journey.notice}</span>
              <button className="flow-link shrink-0" onClick={journey.clearNotice}>Cerrar</button>
            </div>
          )}
          {journey.username && ["progreso", "historial", "logros", "ranking"].includes(currentTab) && (
            <div className="progress-navigation-frame">
              <nav aria-label="Secciones de progreso" className="section-nav">
                {([
                  ["progreso", "Evolución", BarChart3],
                  ["historial", "Historial", History],
                  ["logros", "Logros", Award],
                  ...(journey.isSupervised ? [] : [["ranking", "Ranking", Trophy]] as const),
                ] as const).map(([tab, label, Icon]) => (
                  <button key={tab} aria-current={currentTab === tab ? "page" : undefined} onClick={() => setCurrentTab(tab)}>
                    <Icon aria-hidden="true" />{label}
                  </button>
                ))}
              </nav>
            </div>
          )}
          {/* Screen View */}
          <main className="app-content" key={currentTab} id="app-content" tabIndex={-1} aria-busy={!journey.ready}>
            {!journey.ready ? (
              <p className="flow-page" role="status">Cargando tu perfil…</p>
            ) : (
              (journey.username || publicTabs.includes(currentTab)) && renderActiveScreen()
            )}
          </main>

          {/* Bottom Dock Navigation */}
          <BottomNav />

        </div>
      </div>
    </div>
  );
};

/** Página aparte de métricas de uso: no pasa por el marco de la app, así que pone su propio tema y fondo. */
function AdminMetricsPage() {
  const { isDark } = useTheme();
  return (
    <div className="admin-root" data-theme={isDark ? "dark" : "light"}>
      <AppBackground />
      <AdminMetricsScreen />
    </div>
  );
}

export default function App() {
  if (window.location.pathname.replace(/\/$/, "") === "/admin") {
    return <ThemeProvider><AdminMetricsPage /></ThemeProvider>;
  }
  return (
    <ThemeProvider>
      <AppProvider>
        <JourneyProvider>
          <InstallAppProvider><MainLayout /></InstallAppProvider>
        </JourneyProvider>
      </AppProvider>
    </ThemeProvider>
  );
}
