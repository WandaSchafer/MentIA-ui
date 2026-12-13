import React from "react";
import { ChartLine, House, Puzzle, UserRound, Zap, type LucideIcon } from "lucide-react";
import { useApp } from "../context/AppContext";
import type { ScreenTab } from "../types";

/** Pantallas que muestran la navegación principal. */
export const navigationTabs: ScreenTab[] = ["inicio", "entrenar", "biblioteca", "progreso", "perfil", "historial", "logros", "resultado", "admin"];

const navItems: { tab: ScreenTab; label: string; Icon: LucideIcon; main?: boolean }[] = [
  { tab: "inicio", label: "Inicio", Icon: House },
  { tab: "biblioteca", label: "Juegos", Icon: Puzzle },
  { tab: "entrenar", label: "Entrenar", Icon: Zap, main: true },
  { tab: "progreso", label: "Progreso", Icon: ChartLine },
  { tab: "perfil", label: "Perfil", Icon: UserRound },
];

/**
 * Menú principal: barra de vidrio flotante abajo con Entrenar como botón central destacado; en pantallas anchas
 * pasa a una columna lateral.
 */
export const BottomNav: React.FC = () => {
  const { currentTab, setCurrentTab } = useApp();
  if (!navigationTabs.includes(currentTab) || currentTab === "admin") return null;

  return (
    <nav aria-label="Navegación principal" className="app-navigation">
      <div className="navigation-dock">
        {navItems.map(({ tab, label, Icon, main }) => {
          const isActive = currentTab === tab || (tab === "progreso" && ["historial", "logros", "resultado"].includes(currentTab));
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
