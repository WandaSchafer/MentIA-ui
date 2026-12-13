import React from "react";
import { ChartNoAxesCombined, Flame, Moon, Sun, SunMoon, UserRound, Zap } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useJourney } from "../context/JourneyContext";
import { useTheme } from "../context/ThemeContext";
import type { ScreenTab } from "../types";
import { APP_NAME } from "../brand";
import { Chip } from "../ui";
import { BrandLogo } from "./BrandLogo";

/** Nombre de cada pantalla en el header; las de la navegación usan la misma etiqueta que la navegación. */
const sections: Partial<Record<ScreenTab, string>> = {
  inicio: "Inicio",
  entrenar: "Entrenar",
  biblioteca: "Juegos",
  progreso: "Progreso",
  historial: "Progreso",
  logros: "Progreso",
  perfil: "Perfil",
  resultado: "Resultado",
  configuracion: "Preferencias",
  evaluacion: "Evaluación inicial",
  admin: "Panel admin",
};

const themeLabels = { light: "claro", dark: "oscuro", system: "del sistema" } as const;
const ThemeIcon = { light: Sun, dark: Moon, system: SunMoon } as const;

/**
 * Header único de las pantallas con sesión iniciada: marca y sección a la izquierda; racha, nivel, tema, panel
 * admin (solo admins) y perfil a la derecha, siempre en el mismo lugar.
 */
export const Header: React.FC = () => {
  const { currentTab, setCurrentTab, userStats } = useApp();
  const { isAdmin } = useJourney();
  const { theme, toggleTheme } = useTheme();
  const section = sections[currentTab];
  const Icon = ThemeIcon[theme];

  return (
    <header className="app-header">
      <div className="app-header-bar">
        <button onClick={() => setCurrentTab("inicio")} aria-label="Ir al inicio" className="app-header-brand">
          <BrandLogo size="sm" />
          <span className="app-header-brand-text flex flex-col items-start min-w-0">
            <span className="font-display font-semibold text-[17px] leading-none">{APP_NAME}</span>
            {section && <span className="text-[13px] text-secondary leading-none mt-1">{section}</span>}
          </span>
        </button>

        <div className="flex items-center gap-2">
          <div className="app-header-chips">
            <Chip icon={<Flame />} label={`Racha de ${userStats.streakDays} ${userStats.streakDays === 1 ? "día" : "días"}`}>{userStats.streakDays}</Chip>
            <Chip icon={<Zap />} label={`Nivel ${userStats.level}`}>{userStats.level}</Chip>
          </div>
          <button onClick={toggleTheme} aria-label={`Cambiar tema (ahora: ${themeLabels[theme]})`} title="Cambiar tema" className="app-icon-button">
            <Icon aria-hidden="true" />
          </button>
          {isAdmin && (
            <button onClick={() => setCurrentTab("admin")} aria-label="Panel admin" title="Panel admin"
              aria-current={currentTab === "admin" ? "page" : undefined} className="app-icon-button">
              <ChartNoAxesCombined aria-hidden="true" />
            </button>
          )}
          <button onClick={() => setCurrentTab("perfil")} aria-label="Ir a mi perfil" title={userStats.username}
            aria-current={currentTab === "perfil" ? "page" : undefined} className="app-icon-button app-avatar">
            <UserRound aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
};
