import React, { useCallback, useEffect, useState } from "react";
import { ArrowRight, Brain, CheckCircle2, Flag, FlipHorizontal2, Hourglass, Pause, Play, Timer, X } from "lucide-react";
import { categoryName, useJourney } from "../context/JourneyContext";
import { useApp } from "../context/AppContext";
import { exerciseNames, Game, levelHint, modifierHint, stageChallengeOf, type GameOutcome } from "../games";
import { ApiError } from "../services/api";
import { EncouragementNote } from "../components/EncouragementNote";
import { ExerciseTutorial } from "../components/ExerciseTutorial";
import { Mascot } from "../mascot";
import { Button, IconButton, Panel, ProgressBar } from "../ui";
import { useGuidedExplanations } from "../hooks/useGuidedExplanations";

/** Segundos de cuenta regresiva antes de empezar, en el modo paso a paso. */
const READY_SECONDS = 5;

/**
 * Ejecuta una sesión del servidor: muestra cada ítem con su mecánica, registra el intento y al final la cierra.
 * Al retomar una sesión (por ejemplo, después de recargar) saltea los ítems ya respondidos.
 * La mascota acompaña: saluda en las instrucciones y al terminar cada actividad festeja o se pone triste.
 */
export const GameSessionScreen: React.FC = () => {
  const { session, doneItems, recordAttempt, finish, abandon, assessment, categories, busy, role } = useJourney();
  const { setCurrentTab } = useApp();
  const pending = session ? session.items.filter((i) => !doneItems.includes(i.sessionItemId)) : [];
  const item = pending[0];
  const total = session?.items.length ?? 0;
  const done = total - pending.length;
  const { guided } = useGuidedExplanations();
  const [phase, setPhase] = useState<"intro" | "ready" | "play" | "saving" | "feedback">("intro");
  const [seenAll, setSeenAll] = useState(false);
  const [countdown, setCountdown] = useState(READY_SECONDS);
  const onSeenAll = useCallback(() => setSeenAll(true), []);
  const [last, setLast] = useState<GameOutcome | null>(null);
  const [paused, setPaused] = useState(false);
  const [exit, setExit] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const requestExit = () => setExit(true);
    window.addEventListener("mentia:leave-session", requestExit);
    return () => window.removeEventListener("mentia:leave-session", requestExit);
  }, []);

  const hidden = paused || exit;

  // Paso a paso: antes de cada actividad hay unos segundos para prepararse. Se detiene con la pausa.
  useEffect(() => {
    if (phase !== "ready" || hidden) return;
    if (countdown <= 0) { setPhase("play"); return; }
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [phase, countdown, hidden]);

  function start() {
    if (guided) { setCountdown(READY_SECONDS); setPhase("ready"); }
    else setPhase("play");
  }

  function nextActivity() {
    setSeenAll(false);
    setPhase("intro");
  }

  if (!session)
    return (
      <div className="result-page">
        <Panel tone="strong" className="session-card">
          <p>No hay una sesión en curso.</p>
          <Button block trailing={<ArrowRight />} onClick={() => setCurrentTab("entrenar")}>Preparar una sesión</Button>
        </Panel>
      </div>
    );

  async function onDone(outcome: GameOutcome) {
    if (!item) return;
    setPhase("saving");
    setError("");
    try {
      await recordAttempt(item, outcome);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No pudimos guardar el resultado. Probá de nuevo.");
    }
    setLast(outcome);
    setPhase("feedback");
  }

  async function retrySave() {
    if (last) await onDone(last);
  }

  // `item` ya avanzó al siguiente pendiente cuando el intento se guardó; el feedback es del anterior.
  const finished = !item && phase !== "saving";
  const phaseLabel = { intro: "Instrucciones", ready: "Preparate", play: "En juego", saving: "Guardando", feedback: "Resultado de la actividad" }[phase];
  const PhaseIcon = phase === "feedback" ? CheckCircle2 : phase === "play" ? Play : phase === "saving" || phase === "ready" ? Hourglass : Brain;
  return (
    <div className="session-screen" data-guided={guided || undefined}>
      <header className="session-header" aria-label="Controles del ejercicio">
        <div className="session-header-row">
          <IconButton size="sm" label="Salir" icon={<X />} onClick={() => setExit(true)} />
          <div className="session-title">
            <span className="session-kicker">{assessment ? "Evaluación inicial" : "Entrenamiento"}</span>
            <h1>{item ? exerciseNames[item.exerciseType] : "Sesión completa"}</h1>
            {item && <p>{categoryName(categories, item.category)} · Nivel {item.difficultyLevel}</p>}
          </div>
          <IconButton size="sm" label="Pausar" icon={<Pause />} onClick={() => setPaused(true)} />
        </div>
        <div className="session-count">
          <span>Actividad {Math.min(done + 1, total)} de {total}</span>
        </div>
        <ProgressBar value={done} max={total || 1} label="Avance de sesión" />
      </header>
      <div className="session-content">
        <div className="session-phase">
          <PhaseIcon aria-hidden="true" />
          {phaseLabel}
        </div>
        <Panel as="section" tone="strong" className="session-card" style={{ visibility: hidden ? "hidden" : "visible" }}>
          {phase === "intro" && item && (
            <>
              <Mascot className="session-mascot" greeting={done === 0 ? "saludar" : "ninguna"} />
              <h2>{exerciseNames[item.exerciseType]}</h2>
              <ExerciseTutorial key={item.sessionItemId} item={item} paused={hidden} guided={guided} supervised={role === "SUPERVISED"}
                onSeenAll={onSeenAll} />
              {item.instructions && (
                <details className="session-details" open={guided || undefined}>
                  <summary>Ver consigna de la actividad</summary>
                  <p>{item.instructions}</p>
                </details>
              )}
              {levelHint(item) && <p className="session-hint">{levelHint(item)}</p>}
              <ModifierNote item={item} area={categoryName(categories, item.category)} />
              <EncouragementNote seed={done} />
              {guided && !seenAll ? (
                <p className="session-guided-hint">Mirá el ejemplo hasta el último paso con «Siguiente». Después vas a poder empezar.</p>
              ) : (
                <Button block trailing={<ArrowRight />} onClick={start}>Comenzar actividad</Button>
              )}
            </>
          )}
          {phase === "ready" && item && (
            <div className="session-ready" aria-live="polite">
              <p>La actividad empieza en</p>
              <strong aria-label={`${countdown} segundos`}>{Math.max(countdown, 0)}</strong>
              <p>Tomate un momento. No hay apuro: si necesitás, podés pausar arriba.</p>
              <Button variant="secondary" onClick={() => setPhase("play")}>Empezar ahora</Button>
            </div>
          )}
          {phase === "play" && item && <Game key={item.sessionItemId} item={item} paused={hidden} onDone={onDone}
            supervised={role === "SUPERVISED"} />}
          {phase === "saving" && <p aria-live="polite">Guardando tu resultado…</p>}
          {phase === "feedback" && last && (
            <div className="session-feedback" aria-live="polite">
              <Mascot className="session-mascot" greeting={last.isCorrect ? "feliz" : "triste"} />
              <h2>{last.isCorrect ? "¡Muy bien!" : "Seguí practicando"}</h2>
              <p className="session-accuracy" data-correct={last.isCorrect || undefined}>
                {Math.round(last.accuracy * 100)}%<span className="sr-only"> de precisión</span>
              </p>
              <p>Precisión de esta actividad</p>
              {!last.isCorrect && (
                <EncouragementNote text="Equivocarte es normal: así se aprende. En la próxima actividad vas a tener otra oportunidad." />
              )}
              {error ? (
                <>
                  <p role="alert" className="session-error">{error}</p>
                  <Button block onClick={retrySave}>Reintentar</Button>
                </>
              ) : finished ? (
                <Button block trailing={<ArrowRight />} disabled={busy} onClick={finish}>Ver resultados</Button>
              ) : (
                <Button block trailing={<ArrowRight />} onClick={nextActivity}>Siguiente actividad</Button>
              )}
            </div>
          )}
          {phase === "intro" && !item && (
            <>
              <p>Ya respondiste todas las actividades de esta sesión.</p>
              <Button block trailing={<ArrowRight />} disabled={busy} onClick={finish}>Ver resultados</Button>
            </>
          )}
        </Panel>
      </div>
      {hidden && (
        <div className="session-dialog-backdrop" role="dialog" aria-modal="true" aria-labelledby="pause-title">
          <Panel tone="strong" className="session-dialog">
            <h2 id="pause-title">{exit ? "¿Abandonar la sesión?" : "Sesión pausada"}</h2>
            <p>
              {exit
                ? "Las actividades que ya respondiste quedan en tu historial, pero la sesión no suma XP ni cambia tu nivel."
                : "La actividad permanece oculta y el tiempo está detenido."}
            </p>
            <Button
              autoFocus
              block
              onClick={() => {
                setPaused(false);
                setExit(false);
              }}
            >
              Continuar sesión
            </Button>
            {exit && (
              <Button variant="ghost" className="self-center" disabled={busy} onClick={abandon}>
                Abandonar sesión
              </Button>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
};

/** Aviso del modificador de nivel (espejo o contrarreloj), arriba del botón para empezar. */
function ModifierNote({ item, area }: { item: Parameters<typeof modifierHint>[0]; area: string }) {
  const stage = stageChallengeOf(item);
  if (stage != null)
    return (
      <div className="session-modifier" data-kind="challenge" role="note" aria-label={`Desafío de etapa ${stage}`}>
        <span className="session-modifier-icon" aria-hidden="true"><Flag /></span>
        <div>
          <strong>Desafío de etapa {stage}</strong>
          <p>Esta actividad viene un nivel más arriba. Si te va bien en {area} durante esta sesión, cerrás la etapa y pasás a la siguiente. Si no, lo volvés a intentar más adelante.</p>
        </div>
      </div>
    );
  const hint = modifierHint(item);
  if (!hint) return null;
  const Icon = hint.kind === "MIRROR" ? FlipHorizontal2 : Timer;
  return (
    <div className="session-modifier" role="note" aria-label={`Modificador: ${hint.name}`}>
      <span className="session-modifier-icon" aria-hidden="true"><Icon /></span>
      <div>
        <strong>Modificador · {hint.name}</strong>
        <p>{hint.text}</p>
      </div>
    </div>
  );
}
