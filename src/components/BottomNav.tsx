import React from "react";
import { ChartLine, HeartHandshake, House, Puzzle, UserRound, Zap, type LucideIcon } from "lucide-react";
import { useJourney } from "../context/JourneyContext";
import { useApp } from "../context/AppContext";
import type { ScreenTab } from "../types";
import { APP_NAME } from "../brand";
import { BrandLogo } from "./BrandLogo";

/** Pantallas que muestran la navegación principal. */
export const navigationTabs: ScreenTab[] = ["inicio", "entrenar", "biblioteca", "progreso", "perfil", "historial", "logros", "ranking", "resultado", "admin", "acompanar"];

const navItems: { tab: ScreenTab; label: string; Icon: LucideIcon; main?: boolean }[] = [
  { tab: "inicio", label: "Inicio", Icon: House },
  { tab: "biblioteca", label: "Juegos", Icon: Puzzle },
  { tab: "entrenar", label: "Entrenar", Icon: Zap, main: true },
  { tab: "progreso", label: "Progreso", Icon: ChartLine },
  { tab: "perfil", label: "Perfil", Icon: UserRound },
];

/** Supervisado: sin la biblioteca, para que el camino sea siempre el mismo. */
const simpleItems = navItems.filter((item) => item.tab !== "biblioteca");

/** El perfil acompañante no entrena: solo ve a quienes acompaña y su perfil. */
const supervisorItems: typeof navItems = [
  { tab: "acompanar", label: "Acompañar", Icon: HeartHandshake },
  { tab: "perfil", label: "Perfil", Icon: UserRound },
];

/**
 * Menú principal: barra de vidrio flotante abajo con Entrenar como botón central destacado; en pantallas anchas
 * pasa a una columna lateral de alto completo con la marca arriba (la del header se oculta).
 */
export const BottomNav: React.FC = () => {
  const { currentTab, setCurrentTab } = useApp();
  const { isSupervisor, isSupervised } = useJourney();
  const home: ScreenTab = isSupervisor ? "acompanar" : "inicio";
  if (!navigationTabs.includes(currentTab) || currentTab === "admin") return null;

  return (
    <nav aria-label="Navegación principal" className="app-navigation">
      <div className="navigation-dock">
        <button className="navigation-brand" onClick={() => setCurrentTab(home)} aria-label="Ir al inicio" tabIndex={-1}>
          <BrandLogo size="sm" />
          <span aria-hidden="true">{APP_NAME}</span>
        </button>
        {(isSupervisor ? supervisorItems : isSupervised ? simpleItems : navItems).map(({ tab, label, Icon, main }) => {
          const isActive = currentTab === tab || (tab === "progreso" && ["historial", "logros", "ranking", "resultado"].includes(currentTab));
          return (
            <button key={tab} aria-current={isActive ? "page" : undefined} onClick={() => setCurrentTab(tab)}
              className="navigation-item" data-main={main || undefined}>
              <span className="navigation-icon"><Icon aria-hidden="true" /></span>
              <span className="navigation-label">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
