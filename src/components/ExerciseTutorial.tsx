import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { useSound } from "../hooks/useSound";
import type { SessionItem } from "../services/api";
import { guidedStepsFor, tutorialFor } from "../games/tutorials";

/** Cada cuánto avanza solo el ejemplo en el modo breve. En el modo paso a paso no avanza solo. */
const AUTOPLAY_MS = 4500;

export function ExerciseTutorial({ item, paused = false, guided = false, supervised = false, onSeenAll }: {
  item: SessionItem;
  paused?: boolean;
  /** Paso a paso: consigna en pasos numerados, ejemplo que avanza solo cuando la persona toca «Siguiente». */
  guided?: boolean;
  /** Perfil supervisado: la voz viene prendida por defecto y lee más pausado. */
  supervised?: boolean;
  /** Se llama una vez cuando la persona llegó al último paso del ejemplo. */
  onSeenAll?: () => void;
}) {
  const tutorial = useMemo(() => tutorialFor(item), [item]);
  const steps = useMemo(() => (guided ? guidedStepsFor(item) : []), [item, guided]);
  const [step, setStep] = useState(0);
  const [reduced, setReduced] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  const [playing, setPlaying] = useState(!reduced && !guided);
  const [hidden, setHidden] = useState(document.hidden);
  const last = tutorial.frames.length - 1;
  const sound = useSound(supervised);
  const canRead = guided && sound.voice && sound.voiceAvailable;
  const frame = tutorial.frames[step];

  useEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const update = () => { setReduced(!!media?.matches); if (media?.matches) setPlaying(false); };
    const visibility = () => setHidden(document.hidden);
    media?.addEventListener("change", update);
    document.addEventListener("visibilitychange", visibility);
    return () => { media?.removeEventListener("change", update); document.removeEventListener("visibilitychange", visibility); };
  }, []);

  useEffect(() => {
    if (!playing || paused || hidden) return;
    const timer = window.setTimeout(() => {
      if (step === last) setPlaying(false);
      else setStep((value) => value + 1);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [step, last, playing, paused, hidden]);

  useEffect(() => {
    if (step === last) onSeenAll?.();
  }, [step, last, onSeenAll]);

  // La voz se corta al salir de la explicación.
  useEffect(() => () => sound.stop(), [sound.stop]);

  function move(next: number) { setPlaying(false); setStep(next); }
  return (
    <section className="exercise-tutorial" aria-label="Cómo jugar" data-guided={guided || undefined}>
      {guided ? (
        <>
          <h3 className="tutorial-steps-title">Cómo se juega, paso a paso</h3>
          <ol className="tutorial-steps">
            {steps.map((text, i) => <li key={i}><span aria-hidden="true">{i + 1}</span><p>{text}</p></li>)}
          </ol>
          {canRead && (
            <button type="button" className="tutorial-listen" onClick={() => { void sound.say(steps.join(" ")); }}>
              <Volume2 size={20} aria-hidden="true" />Escuchar la explicación
            </button>
          )}
        </>
      ) : (
        <p className="tutorial-summary">{tutorial.summary}</p>
      )}
      <figure className="tutorial-demo" data-reduced-motion={reduced}>
        <div className="tutorial-demo-header"><span>Ejemplo guiado</span><span>{guided ? `Paso ${step + 1} de ${tutorial.frames.length}` : `${step + 1} / ${tutorial.frames.length}`}</span></div>
        <p className="tutorial-title">{frame.title}</p>
        <div key={step} className={`tutorial-board ${frame.grid ? "tutorial-grid" : ""}`} aria-hidden="true">
          {frame.tiles.map((tile, i) => <span key={i} className="tutorial-tile" data-selected={tile.selected || undefined} style={{ color: tile.color }}>{tile.text}{tile.selected && <small>✓</small>}</span>)}
        </div>
        <div className="tutorial-action" aria-hidden="true">{frame.action || "Observá el ejemplo"}</div>
        <figcaption aria-live={guided ? "polite" : undefined}>{frame.caption}</figcaption>
        {guided ? (
          <div className="tutorial-controls" data-guided="" aria-label="Controles del ejemplo">
            <button type="button" disabled={step === 0} onClick={() => move(step - 1)}><ChevronLeft size={20} aria-hidden="true" />Anterior</button>
            {step < last
              ? <button type="button" data-primary="" onClick={() => move(step + 1)}>Siguiente<ChevronRight size={20} aria-hidden="true" /></button>
              : <button type="button" onClick={() => move(0)}><RotateCcw size={18} aria-hidden="true" />Ver de nuevo</button>}
          </div>
        ) : (
          <div className="tutorial-controls" aria-label="Controles del ejemplo">
            <button type="button" aria-label="Paso anterior" disabled={step === 0} onClick={() => move(step - 1)}><ChevronLeft size={18} /></button>
            <button type="button" onClick={() => {
              if (playing) setPlaying(false);
              else { if (step === last) setStep(0); setPlaying(true); }
            }}>{playing ? <Pause size={16} /> : <Play size={16} />}{playing ? "Pausar" : "Reproducir"}</button>
            <button type="button" aria-label="Paso siguiente" disabled={step === last} onClick={() => move(step + 1)}><ChevronRight size={18} /></button>
            <button type="button" aria-label="Repetir ejemplo" onClick={() => { setStep(0); setPlaying(!reduced); }}><RotateCcw size={17} /></button>
          </div>
        )}
      </figure>
      <p className="tutorial-note">
        {guided
          ? "Es solo un ejemplo: no suma puntos y no corre el tiempo. Tomate el tiempo que necesites."
          : "Es solo un ejemplo. No suma puntos ni consume tiempo de juego. La cantidad de elementos y la velocidad pueden cambiar según tu nivel. Empezás cuando toques «Comenzar actividad»."}
      </p>
    </section>
  );
}
