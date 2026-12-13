import { Select } from "../components/Select";
import { LevelProgress, progressChange } from "../components/LevelProgress";
import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { categoryName, useJourney } from "../context/JourneyContext";
import { mentiaApi, type SessionSummary } from "../services/api";
import { useApiData } from "../hooks/useApiData";
import { Mascot, type MascotGreeting } from "../mascot";
import { ArrowRight } from "lucide-react";
import { Button, Chip, Panel as UiPanel } from "../ui";
export function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flow-page">
      <h1 className="font-space text-2xl font-bold mb-4">{title}</h1>
      {children}
    </div>
  );
}
/**
 * Cómo reacciona la mascota al terminar: festeja si subiste de nivel, desbloqueaste un logro
 * o acertaste 6 de cada 10; si no, saluda. Nunca se pone triste en el resultado.
 */
export function resultReaction(result: {
  accuracy: number;
  gamification?: { leveledUp: boolean; unlockedAchievements: unknown[] } | null;
}): MascotGreeting {
  const g = result.gamification;
  return g?.leveledUp || (g?.unlockedAchievements.length ?? 0) > 0 || result.accuracy >= 0.6 ? "feliz" : "saludar";
}
export function ResultsScreen() {
  const { result, categories } = useJourney();
  const { setCurrentTab } = useApp();
  if (!result)
    return (
      <Panel title="Resultados">
        <p>Todavía no seleccionaste una sesión.</p>
      </Panel>
    );
  const delta = result.comparison ? Math.round(result.comparison.accuracyDelta * 100) : null;
  const assessmentResult = result.type === "INITIAL_ASSESSMENT";
  const g = result.gamification;
  return (
    <div className="result-page">
      <UiPanel as="section" tone="highlight" className="result-hero" aria-labelledby="resultado-titulo">
        <Mascot className="result-mascot" greeting={resultReaction(result)} />
        <h1 id="resultado-titulo" className="ui-title" data-level="2">
          {assessmentResult ? "Evaluación completada" : "Resultado de sesión"}
        </h1>
        {g?.leveledUp ? (
          <p className="ui-subtitle">¡Subiste al nivel {g.level} de MentIA!</p>
        ) : delta !== null ? (
          <p className="ui-subtitle">
            Respecto de tu sesión anterior: {delta === 0 ? "misma precisión" : `${delta > 0 ? "+" : ""}${delta} puntos de precisión`}.
          </p>
        ) : (
          <p className="ui-subtitle">{assessmentResult ? "Ya tenemos tu punto de partida para armar tus sesiones." : "Buen trabajo. Tu nivel se ajusta con cada sesión."}</p>
        )}
      </UiPanel>
      {g?.leveledUp && delta !== null && (
        <p className="text-secondary text-center text-sm">
          Respecto de tu sesión anterior: {delta === 0 ? "misma precisión" : `${delta > 0 ? "+" : ""}${delta} puntos de precisión`}.
        </p>
      )}
      <dl className="result-stats">
        <div><dt>Aciertos</dt><dd>{`${result.correctCount}/${result.itemsCompleted}`}</dd></div>
        <div><dt>Precisión</dt><dd>{`${Math.round(result.accuracy * 100)}%`}</dd></div>
        <div><dt>Tiempo</dt><dd>{`${Math.round(result.totalTimeMs / 1000)} s`}</dd></div>
        {g && <div><dt>XP</dt><dd data-tone="success">{`+${g.xpEarned}`}</dd></div>}
      </dl>
      {result.categories.length > 0 && (
        <UiPanel as="section" aria-labelledby="resultado-areas">
          <h2 id="resultado-areas" className="font-semibold mb-1">{assessmentResult ? "Tu punto de partida por área" : "Por área"}</h2>
          <div className="result-areas">
            {result.categories.map((c) => {
              const arrow = c.difficultyLevelAfter > c.difficultyLevelBefore ? "↑" : c.difficultyLevelAfter < c.difficultyLevelBefore ? "↓" : "→";
              const name = categoryName(categories, c.category);
              const change = result.type === "TRAINING"
                ? progressChange(c.difficultyLevelBefore, c.difficultyLevelAfter, c.levelProgressBefore, c.levelProgressAfter)
                : null;
              return (
                <div key={c.category} className="result-area">
                  <div className="result-area-row">
                    <span className="font-semibold">{name}</span>
                    <span>{Math.round(c.accuracy * 100)}% · nivel {c.difficultyLevelBefore} {arrow} {c.difficultyLevelAfter}</span>
                  </div>
                  {c.levelProgressAfter != null && <LevelProgress value={c.levelProgressAfter} label={`Progreso en el nivel de ${name}`} />}
                  {change && <p>{change}</p>}
                </div>
              );
            })}
          </div>
        </UiPanel>
      )}
      {!!g?.unlockedAchievements.length && (
        <UiPanel as="section" aria-labelledby="resultado-logros">
          <h2 id="resultado-logros" className="font-semibold mb-3">Logros desbloqueados</h2>
          <div className="result-achievements">
            {g.unlockedAchievements.map((a) => <Chip key={a.code} tone="success">★ {a.name}</Chip>)}
          </div>
        </UiPanel>
      )}
      <Button block trailing={<ArrowRight />} onClick={() => setCurrentTab("inicio")}>Continuar</Button>
      <Button variant="ghost" className="self-center" onClick={() => setCurrentTab("historial")}>Ver historial</Button>
    </div>
  );
}
const statusLabel: Record<string, string> = {
  COMPLETED: "Completada",
  ABANDONED: "Abandonada",
  GENERATED: "Sin empezar",
  IN_PROGRESS: "En curso",
};
export function HistoryScreen() {
  const { history, openResult, token } = useJourney();
  const [filter, setFilter] = useState("ALL");
  const [extra, setExtra] = useState<SessionSummary[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(history.length >= 30);
  const all = [...history, ...extra.filter((e) => !history.some((h) => h.id === e.id))];
  const visible = all.filter((r) => filter === "ALL" || r.status === filter);
  async function loadMore() {
    if (!token) return;
    const next = await mentiaApi.sessions(token, page + 1, 30);
    setExtra((p) => [...p, ...next.items]);
    setPage(page + 1);
    setHasMore((page + 2) * 30 < next.totalElements);
  }
  return (
    <Panel title="Historial">
      <label>
        Mostrar
        <Select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="ALL">Todas las sesiones</option>
          <option value="COMPLETED">Completadas</option>
          <option value="ABANDONED">Abandonadas</option>
        </Select>
      </label>
      <div className="history-grid mt-4 space-y-3">
        {!visible.length && (
          <p className="flow-card">
            No hay sesiones para este filtro. Comenzá desde Entrenar.
          </p>
        )}
        {visible.map((r) => {
          const complete = r.status === "COMPLETED";
          const when = r.finishedAt ? new Date(r.finishedAt).toLocaleString("es-AR") : "Sin finalizar";
          const content = <>
            <div className="flex items-start justify-between gap-3 mb-3">
              <span className="history-icon material-symbols-outlined" aria-hidden="true">{complete ? "task_alt" : "pause_circle"}</span>
              <span className={`status-badge ${complete ? "completed" : "abandoned"}`}>{statusLabel[r.status]}</span>
            </div>
            <strong className="block font-space">{r.type === "INITIAL_ASSESSMENT" ? "Evaluación inicial" : "Entrenamiento"} · {statusLabel[r.status]}</strong>
            <span className="block text-sm mt-2 text-slate-500 dark:text-slate-400">
              {when} · {r.itemsCompleted} actividades
            </span>
            {complete ? <span className="flex justify-between items-center mt-4 pt-3 border-t border-slate-200 dark:border-white/10 flow-link">
              Ver resultado · {Math.round((r.accuracy ?? 0) * 100)}%<span aria-hidden="true">→</span>
            </span> : <span className="block text-sm mt-3 text-slate-500 dark:text-slate-400">Sesión sin completar · sin XP</span>}
          </>;
          return complete ? <button className="flow-card history-card w-full text-left" key={r.id} onClick={() => openResult(r.id)}>{content}</button>
            : <article className="flow-card w-full text-left" key={r.id}>{content}</article>;
        })}
      </div>
      {hasMore && <button className="flow-link mt-4" onClick={loadMore}>Ver más sesiones</button>}
    </Panel>
  );
}
export function AchievementsScreen() {
  const { data, error, loading } = useApiData(mentiaApi.achievements);
  return (
    <Panel title="Tus logros">
      <p className="mb-4">Logros por usar MentIA con constancia. Se desbloquean al completar sesiones.</p>
      {loading && <p>Cargando logros…</p>}
      {error && <p role="alert">{error}</p>}
      <div className="achievements-grid space-y-3">
        {data?.map((a) => (
          <section className="flow-card" key={a.code}>
            <strong>
              {a.unlocked ? "★" : "☆"} {a.name}
            </strong>
            <p className="text-sm mt-2">{a.description}</p>
            <span className="text-accent text-sm">
              {a.unlocked ? `Obtenido${a.unlockedAt ? ` el ${new Date(a.unlockedAt).toLocaleDateString("es-AR")}` : ""}` : "Por descubrir"}
            </span>
          </section>
        ))}
      </div>
    </Panel>
  );
}
