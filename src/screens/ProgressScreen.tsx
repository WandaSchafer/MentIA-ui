import React, { useState } from "react";
import { ArrowRight, Award, ChevronLeft, ChevronRight, Flag } from "lucide-react";
import { ProgressLineChart, type ProgressMetric } from "../components/ProgressLineChart";
import { argentinaToday, movePeriod, progressPeriod, periodLabel, type ProgressView } from "../utils/progressPeriods";
import { useApp } from "../context/AppContext";
import { categoryName, useJourney } from "../context/JourneyContext";
import { Panel } from "./FlowScreens";
import { useApiData } from "../hooks/useApiData";
import { mentiaApi } from "../services/api";
import { Button, Chip, IconButton, Panel as UiPanel, ProgressBar, Stat, Tabs } from "../ui";

const views: { value: ProgressView; label: string }[] = [
  { value: "week", label: "Semana" },
  { value: "month", label: "Mes" },
  { value: "history", label: "Histórico" },
];
const metrics: { value: ProgressMetric; label: string }[] = [
  { value: "accuracy", label: "Precisión" },
  { value: "difficulty", label: "Dificultad" },
];

export const ProgressScreen: React.FC = () => {
  const { setCurrentTab } = useApp();
  const { summary, gamification, categories } = useJourney();
  const [view, setView] = useState<ProgressView>("week");
  const [anchor, setAnchor] = useState(argentinaToday);
  const [metric, setMetric] = useState<ProgressMetric>("accuracy");
  const today = argentinaToday();
  const period = progressPeriod(view, view === "history" ? today : anchor);
  const queryEnd = period.to < today ? period.to : today;
  const currentPeriod = progressPeriod(view, today);
  const performance = useApiData(mentiaApi.performance);
  const evolution = useApiData((t) => mentiaApi.categoryProgress(t, period.granularity, period.from, queryEnd), [period.granularity, period.from, queryEnd]);

  return (
    <Panel title="Tu progreso" subtitle="Cómo venís en MentIA, comparado solo con vos.">
      <div className="screen-grid">
        <UiPanel as="section" tone="highlight" className="progress-level" aria-labelledby="nivel-mentia">
          <div className="progress-level-top">
            <div className="flex flex-col gap-3">
              <h2 id="nivel-mentia" className="text-secondary font-semibold">Nivel de MentIA</h2>
              <Stat value={gamification?.level ?? 1} label={`${gamification?.xp ?? 0} XP en total`} />
            </div>
          </div>
          {gamification && (
            <div className="flex flex-col gap-2">
              <ProgressBar
                value={gamification.xpIntoLevel}
                max={gamification.xpForNextLevel}
                label="Avance al próximo nivel"
                valueText={`${gamification.xpIntoLevel} de ${gamification.xpForNextLevel} XP`}
              />
              <p className="text-secondary text-sm">{gamification.xpForNextLevel - gamification.xpIntoLevel} XP para el nivel {gamification.level + 1}</p>
            </div>
          )}
          <div className="progress-stats">
            <div><strong>{summary?.sessionsCompleted ?? 0}</strong><span>Sesiones</span></div>
            <div><strong>{summary?.activeDaysLast30 ?? 0}</strong><span>Días activos (30)</span></div>
            <div><strong>{summary?.currentStreakDays ?? 0}</strong><span>Días de racha</span></div>
          </div>
        </UiPanel>

        <UiPanel as="section" className="screen-section" aria-labelledby="desempeno-area">
          <h2 id="desempeno-area">Desempeño por área</h2>
          {performance.loading && <p>Cargando…</p>}
          {performance.error && <p role="alert">{performance.error}</p>}
          {performance.data && !performance.data.categories.length && (
            <p className="text-secondary text-sm">Completá la evaluación inicial para ver tu punto de partida en cada área.</p>
          )}
          <div>
            {performance.data?.categories.map((c) => {
              const name = categoryName(categories, c.category);
              return (
                <div className="area-row" key={c.category}>
                  <div className="area-row-top">
                    <span>{name}</span>
                    <Chip>Nivel {c.level}</Chip>
                  </div>
                  <ProgressBar value={c.score} label={`Desempeño en ${name}`} valueText={`Desempeño ${Math.round(c.score)} de 100`} />
                  {(c.challengeReady || !!c.stageBadges?.length) && (
                    <div className="area-row-badges">
                      {c.challengeReady && <Chip icon={<Flag size={14} />}>Desafío de etapa listo</Chip>}
                      {c.stageBadges?.map((stage) => (
                        <Chip key={stage} tone="success" icon={<Award size={14} />} label={`Insignia de la etapa ${stage}`}>Etapa {stage}</Chip>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <p className="screen-note">Describe tu desempeño dentro de MentIA (0 a 100) y el nivel con el que seguís en cada área.</p>
        </UiPanel>

        <UiPanel as="section" className="screen-section" data-wide aria-labelledby="evolucion-area">
          <h2 id="evolucion-area">Evolución por área</h2>
          <div className="evolution-controls">
            <Tabs label="Período" options={views} value={view} onChange={(v) => { setView(v); setAnchor(today); }} />
            <Tabs label="Dato del gráfico" options={metrics} value={metric} onChange={setMetric} />
          </div>
          <div className="evolution-period">
            {view !== "history" && (
              <IconButton size="sm" label="Período anterior" icon={<ChevronLeft />} onClick={() => setAnchor(movePeriod(view, anchor, -1))} />
            )}
            <strong aria-live="polite">{period.label}</strong>
            {view !== "history" && (
              <IconButton size="sm" label="Período siguiente" icon={<ChevronRight />} disabled={period.from >= currentPeriod.from}
                onClick={() => setAnchor(movePeriod(view, anchor, 1))} />
            )}
          </div>
          <p className="screen-note">{view === "history" ? "Cada punto resume una semana de lunes a domingo." : view === "month" ? "Cada punto resume un mes. El mes seleccionado queda en el centro y los meses futuros quedan vacíos." : "Cada punto resume un día de entrenamiento."} Se usan los ejercicios de sesiones completadas, según la fecha de Argentina. Los días sin actividad quedan sin punto. El período actual se actualiza al completar sesiones.</p>
          {evolution.loading && <p>Cargando…</p>}
          {evolution.error && <p role="alert">{evolution.error}</p>}
          {!evolution.loading && !evolution.error && evolution.data && !evolution.data.length && <p className="text-secondary">No hay sesiones completadas en este período. Podés consultar períodos anteriores.</p>}
          {!evolution.loading && !evolution.error && evolution.data?.map((c) => (
            <div key={c.category} className="evolution-chart">
              <h3>{categoryName(categories, c.category)}</h3>
              <ProgressLineChart points={c.points} name={categoryName(categories, c.category)} granularity={period.granularity} from={period.from} to={period.to} metric={metric} />
              <details>
                <summary>Ver valores</summary>
                <ul>
                  {c.points.map((p) => (
                    <li key={p.periodStart}>
                      {periodLabel(p.periodStart, period.granularity)}: {Math.round(p.accuracy * 100)}% de precisión · dificultad promedio {p.avgDifficultyLevel.toFixed(1)} · {p.sessions} {p.sessions === 1 ? "sesión" : "sesiones"}
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          ))}
        </UiPanel>
      </div>
      <Button block trailing={<ArrowRight />} onClick={() => setCurrentTab("entrenar")}>Preparar una sesión</Button>
    </Panel>
  );
};
