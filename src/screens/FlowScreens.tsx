import { LevelProgress, progressChange } from "../components/LevelProgress";
import { Celebration } from "../components/Celebration";
import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { categoryName, useJourney } from "../context/JourneyContext";
import { mentiaApi, type SessionResult, type SessionSummary } from "../services/api";
import { useApiData } from "../hooks/useApiData";
import { Mascot, type MascotGreeting } from "../mascot";
import { ArrowRight, Award, CheckCircle2, ChevronRight, Lock, PauseCircle } from "lucide-react";
import { Button, Chip, Panel as UiPanel, Tabs } from "../ui";
/** Página interna con título grande. `subtitle` va debajo del título. */
export function Panel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="screen-page">
      <header className="screen-header">
        <h1 className="ui-title" data-level="2">{title}</h1>
        {subtitle && <p className="ui-subtitle">{subtitle}</p>}
      </header>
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
  categories?: { stageChallenge?: { passed: boolean } | null }[];
  games?: { stageChallenge?: { passed: boolean } | null }[] | null;
}): MascotGreeting {
  const g = result.gamification;
  return [...(result.categories ?? []), ...(result.games ?? [])].some((c) => c.stageChallenge?.passed) || g?.leveledUp || (g?.unlockedAchievements.length ?? 0) > 0 || result.accuracy >= 0.6 ? "feliz" : "saludar";
}
/** Nombre de cada juego según la biblioteca (/unlocks), por código. */
function useGameNames(): Record<string, string> {
  const unlocks = useApiData(mentiaApi.unlocks);
  const names: Record<string, string> = {};
  for (const c of unlocks.data?.categories ?? []) for (const g of c.games) names[g.exerciseCode] = g.name;
  return names;
}

/** Resultado por juego (E2-22): cada juego tiene su nivel, con el área como etiqueta. */
function GameResults({ result, assessment, names }: { result: SessionResult; assessment: boolean; names: Record<string, string> }) {
  const { categories } = useJourney();
  return (
    <UiPanel as="section" aria-labelledby="resultado-juegos">
      <h2 id="resultado-juegos" className="font-semibold mb-1">{assessment ? "Tu punto de partida por juego" : "Por juego"}</h2>
      <div className="result-areas">
        {(result.games ?? []).map((game) => {
          const arrow = game.difficultyLevelAfter > game.difficultyLevelBefore ? "↑" : game.difficultyLevelAfter < game.difficultyLevelBefore ? "↓" : "→";
          const name = names[game.exerciseCode] ?? "Juego";
          const change = result.type === "TRAINING"
            ? progressChange(game.difficultyLevelBefore, game.difficultyLevelAfter, game.levelProgressBefore ?? null, game.levelProgressAfter ?? null)
            : null;
          return (
            <div key={game.exerciseCode} className="result-area">
              <div className="result-area-row">
                <span className="result-game-name">
                  <span className="font-semibold">{name}</span>
                  <span className="library-tag">{categoryName(categories, game.category)}</span>
                </span>
                <span>{Math.round(game.accuracy * 100)}% · nivel {game.difficultyLevelBefore} {arrow} {game.difficultyLevelAfter}</span>
              </div>
              {game.levelProgressAfter != null && <LevelProgress value={game.levelProgressAfter} label={`Progreso en el nivel de ${name}`} />}
              {change && <p>{change}</p>}
              {game.stageChallenge && (
                <p className="result-stage" data-passed={game.stageChallenge.passed || undefined}>
                  {game.stageChallenge.passed
                    ? `Desafío superado: ganaste la insignia de la etapa ${game.stageChallenge.stage}.`
                    : `Desafío de etapa ${game.stageChallenge.stage}: esta vez no alcanzó. Lo vas a volver a intentar cuando completes otra vez el nivel.`}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </UiPanel>
  );
}

export function ResultsScreen() {
  const { result, categories } = useJourney();
  const gameNames = useGameNames();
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
  const passed = [...(result.games ?? []), ...result.categories].find((c) => c.stageChallenge?.passed);
  const perGame = !!result.games?.length;
  return (
    <div className="result-page">
      <UiPanel as="section" tone="highlight" className="result-hero" aria-labelledby="resultado-titulo">
        {(g?.leveledUp || passed || !!g?.unlockedAchievements.length || result.accuracy >= 0.9) && <Celebration />}
        <Mascot className="result-mascot" greeting={resultReaction(result)} />
        <h1 id="resultado-titulo" className="ui-title" data-level="2">
          {assessmentResult ? "Evaluación completada" : result.type === "TRIAL" ? "Terminaste la prueba" : "Resultado de sesión"}
        </h1>
        {result.type === "TRIAL" ? (
          <p className="ui-subtitle">Fue solo para conocerlo: no cambia tu nivel, tu XP ni tu racha.</p>
        ) : passed?.stageChallenge ? (
          <p className="ui-subtitle">¡Cerraste la etapa {passed.stageChallenge.stage} de {"exerciseCode" in passed ? gameNames[passed.exerciseCode] ?? categoryName(categories, passed.category) : categoryName(categories, passed.category)}!</p>
        ) : g?.leveledUp ? (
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
      {perGame && <GameResults result={result} assessment={assessmentResult} names={gameNames} />}
      {!perGame && result.categories.length > 0 && (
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
                  {c.stageChallenge && (
                    <p className="result-stage" data-passed={c.stageChallenge.passed || undefined}>
                      {c.stageChallenge.passed
                        ? `Desafío superado: ganaste la insignia de la etapa ${c.stageChallenge.stage}.`
                        : `Desafío de etapa ${c.stageChallenge.stage}: esta vez no alcanzó. Lo vas a volver a intentar cuando completes otra vez el nivel.`}
                    </p>
                  )}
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
const historyFilters = [
  { value: "ALL", label: "Todas" },
  { value: "COMPLETED", label: "Completadas" },
  { value: "ABANDONED", label: "Abandonadas" },
];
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
    <Panel title="Historial" subtitle="Tus sesiones, de la más reciente a la más vieja.">
      <Tabs label="Mostrar" options={historyFilters} value={filter} onChange={setFilter} className="self-start" />
      <div className="history-list">
        {!visible.length && <UiPanel size="md"><p className="text-secondary">No hay sesiones para este filtro. Comenzá desde Entrenar.</p></UiPanel>}
        {visible.map((r) => {
          const complete = r.status === "COMPLETED";
          const when = r.finishedAt ? new Date(r.finishedAt).toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short" }) : "Sin finalizar";
          const content = (
            <>
              <span className="history-icon" data-tone={complete ? "done" : undefined} aria-hidden="true">
                {complete ? <CheckCircle2 /> : <PauseCircle />}
              </span>
              <span className="history-text">
                <strong>{r.type === "INITIAL_ASSESSMENT" ? "Evaluación inicial" : r.type === "TRIAL" ? "Prueba de un juego" : "Entrenamiento"} · {statusLabel[r.status]}</strong>
                <span>{when} · {r.itemsCompleted} actividades</span>
                {!complete && <span>Sesión sin completar · sin XP</span>}
              </span>
              {complete && (
                <span className="history-end">
                  {Math.round((r.accuracy ?? 0) * 100)}%<ChevronRight aria-hidden="true" />
                </span>
              )}
            </>
          );
          return complete ? (
            <button className="history-item" key={r.id} onClick={() => openResult(r.id)}>
              {content}
            </button>
          ) : (
            <article className="history-item" key={r.id}>{content}</article>
          );
        })}
      </div>
      {hasMore && <Button variant="secondary" className="self-center" onClick={loadMore}>Ver más sesiones</Button>}
    </Panel>
  );
}
export function AchievementsScreen() {
  const { data, error, loading } = useApiData(mentiaApi.achievements);
  const unlocked = data?.filter((a) => a.unlocked).length ?? 0;
  return (
    <Panel title="Tus logros" subtitle="Logros por usar MentIA con constancia. Se desbloquean al completar sesiones.">
      {data && <Chip tone="success" icon={<Award />} className="self-start">{unlocked} de {data.length} obtenidos</Chip>}
      {loading && <p>Cargando logros…</p>}
      {error && <p role="alert">{error}</p>}
      <div className="achievement-list">
        {data?.map((a) => (
          <section className="achievement" data-unlocked={a.unlocked || undefined} key={a.code} aria-label={a.name}>
            <span className="achievement-icon" aria-hidden="true">{a.unlocked ? <Award /> : <Lock />}</span>
            <div className="achievement-text">
              <strong>{a.name}</strong>
              <p>{a.description}</p>
              <span>{a.unlocked ? `Obtenido${a.unlockedAt ? ` el ${new Date(a.unlockedAt).toLocaleDateString("es-AR")}` : ""}` : "Por descubrir"}</span>
            </div>
          </section>
        ))}
      </div>
    </Panel>
  );
}
