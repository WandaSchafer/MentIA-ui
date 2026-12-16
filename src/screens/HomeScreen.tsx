import React from "react";
import { ArrowRight, ChartLine, Flame, Zap } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useJourney } from "../context/JourneyContext";
import { EncouragementNote } from "../components/EncouragementNote";
import { ReminderCard } from "../components/ReminderCard";
import { useApiData } from "../hooks/useApiData";
import { mentiaApi, type SessionSummary } from "../services/api";
import { Mascot } from "../mascot";
import { ActionRow, Button, Chip, Panel, ProgressBar, ProgressRing, Stat } from "../ui";

const dayLetters = ["D", "L", "M", "X", "J", "V", "S"];

/** Minutos entrenados en cada uno de los últimos 7 días (el último es hoy). */
export function lastSevenDays(history: SessionSummary[], now = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now);
    date.setDate(date.getDate() - 6 + i);
    const sessions = history.filter(
      (r) => r.status === "COMPLETED" && !!r.finishedAt && new Date(r.finishedAt).toDateString() === date.toDateString(),
    );
    return {
      letter: dayLetters[date.getDay()],
      name: date.toLocaleDateString("es-AR", { weekday: "long" }),
      minutes: Math.round(sessions.reduce((s, r) => s + r.totalTimeMs, 0) / 60000),
      sessions: sessions.length,
      isToday: i === 6,
    };
  });
}

/**
 * Meta del día: la del servidor si la hay (sesiones), y si no, los minutos de hoy contra la duración elegida.
 */
export function dailyTarget(
  goal: { target: number; completedToday: number } | null | undefined,
  minutesToday: number,
  sessionMinutes: number,
) {
  if (goal && goal.target > 0) {
    return { done: goal.completedToday, target: goal.target, unit: `/${goal.target}`, label: goal.completedToday === 1 ? "sesión hecha" : "sesiones hechas" };
  }
  return { done: minutesToday, target: sessionMinutes, unit: ` de ${sessionMinutes} min`, label: "entrenados hoy" };
}

export const HomeScreen: React.FC = () => {
  const { setCurrentTab, userStats } = useApp();
  const { history, minutes, categories, canTrain, begin, busy, gamification, summary } = useJourney();
  const performance = useApiData(mentiaApi.performance);
  const week = lastSevenDays(history);
  const today = week[6];
  const goal = dailyTarget(summary?.dailyGoal, today.minutes, minutes);
  const goalPercent = goal.target ? Math.min(100, Math.round((100 * goal.done) / goal.target)) : 0;
  const goalReached = goal.done >= goal.target;
  const maxMinutes = Math.max(minutes, ...week.map((d) => d.minutes));
  const levelOf = (code: string) => performance.data?.categories.find((c) => c.category === code);
  const streak = userStats.streakDays;

  return (
    <div className="home-page">
      <header className="home-greeting">
        <div className="home-greeting-text">
          <h1 className="ui-title" data-level="2">Hola, {userStats.username}</h1>
          <p className="ui-subtitle">{goalReached ? "Cumpliste la meta de hoy. ¡Bien ahí!" : "¿Entrenamos un rato hoy?"}</p>
        </div>
        <Mascot className="home-mascot" greeting={goalReached ? "feliz" : "saludar"} />
      </header>

      <div className="home-grid">
        <div className="home-column">
          <Panel as="section" tone="highlight" aria-labelledby="meta-dia" className="home-goal">
            <div className="home-goal-top">
              <div className="flex flex-col gap-5">
                <h2 id="meta-dia" className="text-secondary font-semibold">Meta del día</h2>
                <Stat animate value={goal.done} unit={goal.unit} label={goal.label} />
              </div>
              <ProgressRing value={goalPercent} label="Meta del día" size={112} thickness={11} tone={goalReached ? "success" : "default"} className="home-goal-ring" />
            </div>
            {canTrain ? (
              <Button variant="secondary" block trailing={<ArrowRight />} onClick={() => setCurrentTab("entrenar")}>
                {goalReached ? "Entrenar un poco más" : "Empezar sesión"}
              </Button>
            ) : (
              <Button variant="secondary" block trailing={<ArrowRight />} onClick={() => setCurrentTab("evaluacion")}>
                Hacer la evaluación inicial
              </Button>
            )}
          </Panel>

          <div className="home-stats">
            <Panel as="section" size="md" aria-label="Racha" className="flex flex-col gap-4">
              <Chip icon={<Flame />} tone="success">Racha</Chip>
              <Stat animate size="md" value={streak} unit={streak === 1 ? " día" : " días"} />
              <ol className="home-week-dots" aria-label="Días entrenados esta semana">
                {week.map((d) => (
                  <li key={d.name} data-done={d.sessions > 0 || undefined} data-today={d.isToday || undefined}
                    aria-label={`${d.name}: ${d.sessions > 0 ? "entrenaste" : "sin entrenar"}`}>
                    <span aria-hidden="true">{d.letter}</span>
                  </li>
                ))}
              </ol>
            </Panel>
            <Panel as="section" size="md" aria-label="Nivel" className="flex flex-col gap-4">
              <Chip icon={<Zap />}>Nivel</Chip>
              <Stat animate size="md" value={userStats.level} />
              {gamification ? (
                <div className="flex flex-col gap-2">
                  <ProgressBar tone="xp" label={`XP del nivel ${gamification.level}`} value={gamification.xpIntoLevel}
                    max={gamification.xpForNextLevel} valueText={`${gamification.xpIntoLevel} de ${gamification.xpForNextLevel} XP`} />
                  <p className="text-sm text-secondary">
                    Te faltan {Math.max(0, gamification.xpForNextLevel - gamification.xpIntoLevel)} XP para el nivel {gamification.level + 1}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-secondary">{userStats.xp} XP</p>
              )}
            </Panel>
          </div>
        </div>

        <div className="home-column">
          <section aria-labelledby="tus-areas" className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="tus-areas" className="ui-title" data-level="3">Tus áreas</h2>
              <button className="home-link" onClick={() => setCurrentTab("biblioteca")}>Ver todos los juegos</button>
            </div>
            {categories.filter((c) => c.mvp).map((c) => {
              const level = levelOf(c.code);
              return (
                <ActionRow
                  key={c.code}
                  title={c.name}
                  aria-label={`Entrenar ${c.name}`}
                  meta={level ? [`Nivel ${level.level}`, level.challengeReady ? "Desafío de etapa listo" : `${level.progress}/100 en este nivel`] : ["Sin evaluar"]}
                  disabled={!canTrain || busy}
                  onClick={() => begin("training", { category: c.code })}
                />
              );
            })}
          </section>

          <Panel as="section" tone="inverse" aria-labelledby="tu-semana" className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <h2 id="tu-semana" className="ui-title" data-level="3">Tu semana</h2>
              <span className="text-sm text-secondary">{userStats.weeklySessions} {userStats.weeklySessions === 1 ? "sesión" : "sesiones"}</span>
            </div>
            <ol className="home-week-bars" aria-label="Minutos entrenados por día">
              {week.map((d) => (
                <li key={d.name} data-today={d.isToday || undefined} aria-label={`${d.name}: ${d.minutes} min`}>
                  <span className="home-week-bar" aria-hidden="true">
                    <span style={{ height: `${d.minutes ? Math.max(8, Math.round((100 * d.minutes) / maxMinutes)) : 0}%` }} />
                  </span>
                  <span aria-hidden="true">{d.letter}</span>
                </li>
              ))}
            </ol>
            <Button variant="ghost" icon={<ChartLine aria-hidden="true" />} onClick={() => setCurrentTab("progreso")} className="self-start">
              Ver mi evolución
            </Button>
          </Panel>

          {userStats.completedActivities > 0 && <ReminderCard variant="prompt" />}
          <EncouragementNote seed={new Date().getDate()} dismissKey="mentia.home-encouragement.dismissed" />
        </div>
      </div>
    </div>
  );
};
