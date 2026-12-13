import React from "react";
import { ChartLine, House, Puzzle, UserRound, Zap, type LucideIcon } from "lucide-react";
import { useApp } from "../context/AppContext";
import type { ScreenTab } from "../types";

/** Pantallas que muestran la navegación principal. */
export const navigationTabs: ScreenTab[] = ["inicio", "entrenar", "biblioteca", "progreso", "perfil", "historial", "logros", "resultado", "admin"];

const navItems: { tab: ScreenTab; label: string; Icon: LucideIcon }[] = [
  { tab: "inicio", label: "Inicio", Icon: House },
  { tab: "entrenar", label: "Entrenar", Icon: Zap },
  { tab: "biblioteca", label: "Juegos", Icon: Puzzle },
  { tab: "progreso", label: "Progreso", Icon: ChartLine },
  { tab: "perfil", label: "Perfil", Icon: UserRound },
];

/** Menú principal: píldora de vidrio flotante abajo en el celular y columna lateral en pantallas anchas. */
export const BottomNav: React.FC = () => {
  const { currentTab, setCurrentTab } = useApp();
  if (!navigationTabs.includes(currentTab) || currentTab === "admin") return null;

  return (
    <nav aria-label="Navegación principal" className="app-navigation">
      <div className="navigation-dock">
        {navItems.map(({ tab, label, Icon }) => {
          const isActive = currentTab === tab || (tab === "progreso" && ["historial", "logros", "resultado"].includes(currentTab));
          return (
            <button key={tab} aria-current={isActive ? "page" : undefined} onClick={() => setCurrentTab(tab)} className="navigation-item">
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
