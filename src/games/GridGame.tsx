import React, { useMemo, useState } from "react";
import { Button } from "../ui";
import { GameProps, modifierOf, num, roundLimitMs, seededRandom, useActiveClock, useCountdown } from "./common";
import { PhaseBanner, PhaseStage } from "./PhaseBanner";

/**
 * Cuadrícula (SPATIAL_GRID): se iluminan casillas y después hay que marcar las mismas.
 * Espejo: se marcan reflejadas de izquierda a derecha. Contrarreloj: la respuesta tiene tiempo límite y al llegar a 0
 * se confirma lo que haya marcado.
 */
export function GridGame({ item, paused, onDone }: GameProps) {
  const size = Math.max(2, num(item.params.gridSize, 3));
  const count = Math.min(num(item.params.cellsToRemember, 3), size * size - 1);
  const exposure = num(item.params.exposureMs, 2000);
  const color = typeof item.content.highlightColor === "string" ? item.content.highlightColor : undefined;
  const radius = item.content.cellShape === "circle" ? "9999px" : item.content.cellShape === "rounded" ? "12px" : "4px";
  const targets = useMemo(() => {
    const random = seededRandom(item.seed);
    return random.shuffle(Array.from({ length: size * size }, (_, i) => i)).slice(0, count);
  }, [item, size, count]);

  const mirror = modifierOf(item) === "MIRROR";
  const limit = roundLimitMs(item);
  // Con espejo, la respuesta correcta es cada casilla reflejada en su misma fila.
  const expected = useMemo(
    () => (mirror ? targets.map((cell) => Math.floor(cell / size) * size + (size - 1 - (cell % size))) : targets),
    [mirror, targets, size],
  );

  const [answering, setAnswering] = useState(false);
  const [marked, setMarked] = useState<number[]>([]);
  const remaining = useCountdown(exposure, !answering, paused, () => setAnswering(true));
  const clock = useActiveClock(answering, paused);
  const left = useCountdown(limit ?? 0, answering && limit != null, paused, () => confirm(), "respuesta");

  function confirm() {
    const hits = marked.filter((m) => expected.includes(m)).length;
    onDone({
      isCorrect: hits === count && marked.length === count,
      accuracy: hits / count,
      responseTimeMs: clock.current,
      response: { cells: marked },
      metrics: { hits, falseAlarms: marked.length - hits, gridSize: size },
    });
  }

  return (
    <PhaseStage phase={answering ? "answer" : "study"}>
      {answering
        ? <PhaseBanner tone="answer" label="Tu turno" showSeconds={limit != null} remainingMs={limit != null ? left : undefined} totalMs={limit ?? undefined} />
        : <PhaseBanner tone="study" label="Memorizá" remainingMs={remaining} totalMs={exposure} />}
      <p className="game-prompt">
        {answering
          ? mirror
            ? `Espejo: tocá las ${count} casillas reflejadas, lo de la izquierda va a la derecha (${marked.length} de ${count}).`
            : `Tocá las ${count} casillas que se encendieron (${marked.length} de ${count}).`
          : "Mirá bien qué casillas se encienden."}
      </p>
      <div className="grid gap-2 mx-auto w-full max-w-xs" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        aria-label={answering ? "Cuadrícula para responder" : "Cuadrícula para memorizar"}>
        {Array.from({ length: size * size }, (_, i) => {
          const lit = answering ? marked.includes(i) : targets.includes(i);
          return (
            <button key={i} aria-label={`Casilla ${i + 1}`} aria-pressed={answering ? lit : undefined}
              disabled={!answering || paused || (!lit && marked.length >= count)}
              className="game-tile aspect-square"
              data-lit={(!answering && lit) || undefined}
              style={{ borderRadius: radius, ...(color ? { "--lit": color } : {}) } as React.CSSProperties}
              onClick={() => setMarked((m) => (m.includes(i) ? m.filter((x) => x !== i) : [...m, i]))} />
          );
        })}
      </div>
      {answering && <Button block disabled={marked.length !== count || paused} onClick={confirm}>Confirmar</Button>}
    </PhaseStage>
  );
}
