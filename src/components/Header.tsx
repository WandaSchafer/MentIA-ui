import React from "react";
import { ChartNoAxesCombined, Flame, Moon, Sun, SunMoon, UserRound, Zap } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useJourney } from "../context/JourneyContext";
import { useTheme } from "../context/ThemeContext";
import type { ScreenTab } from "../types";
import { APP_NAME } from "../brand";
import { Chip, IconButton } from "../ui";
import { BrandLogo } from "./BrandLogo";

/** Nombre de cada pantalla en el header; las de la navegación usan la misma etiqueta que la navegación. */
const sections: Partial<Record<ScreenTab, string>> = {
  inicio: "Inicio",
  entrenar: "Entrenar",
  biblioteca: "Juegos",
  progreso: "Progreso",
  historial: "Progreso",
  logros: "Progreso",
  ranking: "Progreso",
  perfil: "Perfil",
  resultado: "Resultado",
  configuracion: "Preferencias",
  evaluacion: "Evaluación inicial",
  admin: "Panel admin",
  acompanar: "Acompañar",
};

const themeLabels = { light: "claro", dark: "oscuro", system: "del sistema" } as const;
const ThemeIcon = { light: Sun, dark: Moon, system: SunMoon } as const;

/**
 * Header único de las pantallas con sesión iniciada: marca y sección a la izquierda; racha, nivel, tema, panel
 * admin (solo admins) y perfil a la derecha, siempre en el mismo lugar.
 */
export const Header: React.FC = () => {
  const { currentTab, setCurrentTab, userStats } = useApp();
  const { isAdmin, isSupervisor, isSupervised } = useJourney();
  const { theme, toggleTheme } = useTheme();
  const section = sections[currentTab];
  const Icon = ThemeIcon[theme];

  return (
    <header className="app-header">
      <div className="app-header-bar">
        <button onClick={() => setCurrentTab(isSupervisor ? "acompanar" : "inicio")} aria-label="Ir al inicio" className="app-header-brand">
          <BrandLogo size="sm" />
          <span className="app-header-brand-text flex flex-col items-start min-w-0">
            <span className="font-display font-semibold text-[17px] leading-none">{APP_NAME}</span>
            {section && <span className="text-[13px] text-secondary leading-none mt-1">{section}</span>}
          </span>
        </button>

        <div className="flex items-center gap-2">
          {!isSupervisor && <div className="app-header-chips">
            <Chip icon={<Flame />} tone="success" label={`Racha de ${userStats.streakDays} ${userStats.streakDays === 1 ? "día" : "días"}`}>{userStats.streakDays}</Chip>
            {!isSupervised && <Chip icon={<Zap />} label={`Nivel ${userStats.level}`}>{userStats.level}</Chip>}
          </div>}
          <IconButton onClick={toggleTheme} label={`Cambiar tema (ahora: ${themeLabels[theme]})`} title="Cambiar tema" icon={<Icon />} />
          {isAdmin && (
            <IconButton onClick={() => setCurrentTab("admin")} label="Panel admin"
              aria-current={currentTab === "admin" ? "page" : undefined} icon={<ChartNoAxesCombined />} />
          )}
          <IconButton onClick={() => setCurrentTab("perfil")} label="Ir a mi perfil" title={userStats.username} variant="action"
            aria-current={currentTab === "perfil" ? "page" : undefined} icon={<UserRound />} />
        </div>
      </div>
    </header>
  );
};
