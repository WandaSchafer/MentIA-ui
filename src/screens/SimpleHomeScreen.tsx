import React from "react";
import { Flame, Play } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useJourney } from "../context/JourneyContext";
import { EncouragementNote } from "../components/EncouragementNote";
import { Mascot } from "../mascot";
import { Button, Panel, ProgressRing } from "../ui";
import { dailyTarget, lastSevenDays } from "./HomeScreen";

/**
 * Inicio simplificado del perfil supervisado (pensado para adultos mayores): un solo paso claro para entrenar,
 * la meta del día en palabras y la racha de la semana. Sin niveles, XP ni listas de áreas.
 */
export const SimpleHomeScreen: React.FC = () => {
  const { setCurrentTab, userStats } = useApp();
  const { history, minutes, canTrain, begin, busy, summary } = useJourney();
  const week = lastSevenDays(history);
  const goal = dailyTarget(summary?.dailyGoal, week[6].minutes, minutes);
  const reached = goal.done >= goal.target;
  const percent = goal.target ? Math.min(100, Math.round((100 * goal.done) / goal.target)) : 0;
  const streak = userStats.streakDays;
  const goalText = summary?.dailyGoal
    ? `Hiciste ${Math.min(goal.done, goal.target)} de ${goal.target} ${goal.target === 1 ? "sesión" : "sesiones"}`
    : `Entrenaste ${goal.done} de ${goal.target} minutos`;

  return (
    <div className="home-page simple-home">
      <header className="home-greeting">
        <div className="home-greeting-text">
          <h1 className="ui-title" data-level="2">Hola, {userStats.username}</h1>
          <p className="ui-subtitle">{reached ? "Ya cumpliste lo de hoy. ¡Muy bien!" : "Cuando quieras, empezamos."}</p>
        </div>
        <Mascot className="home-mascot" greeting={reached ? "feliz" : "saludar"} />
      </header>

      <div className="simple-home-grid">
        <Panel as="section" tone="highlight" aria-labelledby="simple-meta" className="simple-home-goal">
          <div className="simple-home-goal-top">
            <ProgressRing value={percent} label="Meta de hoy" size={104} thickness={11} tone={reached ? "success" : "default"} className="home-goal-ring" />
            <div>
              <h2 id="simple-meta">Tu meta de hoy</h2>
              <p>{goalText}</p>
            </div>
          </div>
          {canTrain ? (
            <Button block className="simple-home-start" icon={<Play aria-hidden="true" />} disabled={busy}
              onClick={() => begin("training")}>
              {busy ? "Preparando…" : reached ? "Hacer otra sesión" : "Empezar mi sesión"}
            </Button>
          ) : (
            <Button block className="simple-home-start" icon={<Play aria-hidden="true" />} onClick={() => setCurrentTab("evaluacion")}>
              Empezar la prueba inicial
            </Button>
          )}
        </Panel>

        <Panel as="section" aria-labelledby="simple-racha" className="simple-home-streak">
          <div className="simple-home-streak-top">
            <span className="simple-home-streak-icon" aria-hidden="true"><Flame /></span>
            <div>
              <h2 id="simple-racha">{streak} {streak === 1 ? "día seguido" : "días seguidos"}</h2>
              <p>{streak > 0 ? "Seguí así, un poquito cada día." : "Hoy podés empezar una racha nueva."}</p>
            </div>
          </div>
          <ol className="simple-home-week" aria-label="Días que entrenaste esta semana">
            {week.map((d) => (
              <li key={d.name} data-done={d.sessions > 0 || undefined} data-today={d.isToday || undefined}
                aria-label={`${d.isToday ? "Hoy" : d.name}: ${d.sessions > 0 ? "entrenaste" : "sin entrenar"}`}>
                <span aria-hidden="true">{d.letter}</span>
              </li>
            ))}
          </ol>
        </Panel>

        <EncouragementNote seed={new Date().getDate()} dismissKey="mentia.home-encouragement.dismissed" />
      </div>
    </div>
  );
};
