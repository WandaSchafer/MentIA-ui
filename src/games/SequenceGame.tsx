import React, { useMemo, useState } from "react";
import { Button } from "../ui";
import { GameProps, modifierOf, num, pickAvoiding, roundLimitMs, seededRandom, strings, useActiveClock, useCountdown } from "./common";
import { PhaseBanner, PhaseStage } from "./PhaseBanner";
import { scoreSequence } from "./sequenceScore";

const GAP_MS = 250;

/**
 * Secuencias (REVERSE_SEQUENCE; AUDITORY_SEQUENCE se muestra visual hasta tener audio).
 * Se muestra un elemento por vez y después se repite la secuencia: al revés en "Secuencia inversa".
 * Espejo: se responde en el orden contrario al normal del juego. Contrarreloj: la respuesta tiene tiempo límite y al
 * llegar a 0 se confirma lo que haya armado (lo que falte cuenta como omisión).
 */
export function SequenceGame({ item, paused, onDone }: GameProps) {
  const mirror = modifierOf(item) === "MIRROR";
  const limit = roundLimitMs(item);
  const reverse = (item.exerciseType === "REVERSE_SEQUENCE") !== mirror;
  const length = num(item.params.sequenceLength ?? item.params.length, 4);
  const displayMs = num(item.params.itemDisplayMs ?? item.params.itemIntervalMs, 900);
  const palette = useMemo(() => {
    const symbols = strings(item.content.symbols);
    return symbols.length ? symbols : ["◆", "▲", "●", "■", "★", "✚"];
  }, [item]);
  const target = useMemo(() => {
    const random = seededRandom(item.seed);
    // Un mismo elemento no se muestra dos veces seguidas (se confundiría con que la pantalla no cambió).
    const picks: string[] = [];
    for (let i = 0; i < length; i++) picks.push(pickAvoiding(random, palette, [picks[i - 1]]));
    return picks;
  }, [item, length, palette]);
  const expected = reverse ? [...target].reverse() : target;

  const [shown, setShown] = useState(0);
  const [answer, setAnswer] = useState<string[]>([]);
  const answering = shown >= length;
  const remaining = useCountdown(displayMs, !answering, paused, () => setShown((s) => s + 1), shown);
  const clock = useActiveClock(answering, paused);
  const left = useCountdown(limit ?? 0, answering && limit != null, paused, () => confirm(), "respuesta");

  function confirm() {
    // Puntaje parcial: un elemento cambiado o dos vecinos invertidos pesan menos que perder el orden.
    const { distance, accuracy, ...metrics } = scoreSequence(expected, answer);
    onDone({
      isCorrect: distance === 0,
      accuracy,
      responseTimeMs: clock.current,
      response: { sequence: answer },
      metrics,
    });
  }

  // Al final de cada elemento el escenario queda vacío un momento: así se nota cuando el siguiente es igual.
  const visible = remaining > Math.min(GAP_MS, displayMs / 4);
  if (!answering)
    return (
      <PhaseStage phase="study">
        <PhaseBanner tone="study" label="Mirá con atención" />
        <div className="text-center" aria-live="polite">
          <p className="game-prompt mb-2">Elemento {shown + 1} de {length}</p>
          <div className="nback-stage">
            {visible && <span key={shown} className="nback-symbol" aria-label="Elemento de la secuencia">{target[shown]}</span>}
          </div>
        </div>
      </PhaseStage>
    );
  return (
    <PhaseStage phase="answer">
      <PhaseBanner tone="answer" label="Tu turno" showSeconds={limit != null} remainingMs={limit != null ? left : undefined} totalMs={limit ?? undefined} />
      <p className="game-prompt">
        {mirror && "Espejo: "}
        {reverse ? "Ahora armala al revés: empezá por el último que viste." : "Ahora repetila en el mismo orden en que apareció."}
      </p>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(length, 6)}, minmax(0, 1fr))` }} aria-label="Tu respuesta">
        {Array.from({ length }, (_, i) => (
          <span key={i} className="game-slot" data-filled={answer[i] ? true : undefined}>{answer[i] || "·"}</span>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {palette.map((s) => (
          <button key={s} aria-label={`Elegir ${s}`} disabled={answer.length === length || paused}
            className="game-choice" data-symbol
            onClick={() => setAnswer((a) => [...a, s])}>{s}</button>
        ))}
      </div>
      <Button variant="ghost" className="self-center" disabled={!answer.length} onClick={() => setAnswer((a) => a.slice(0, -1))}>Deshacer</Button>
      <Button block disabled={answer.length !== length || paused} onClick={confirm}>Confirmar respuesta</Button>
    </PhaseStage>
  );
}
