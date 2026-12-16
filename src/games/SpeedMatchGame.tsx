import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Equal, EqualNot } from "lucide-react";
import { GameProps, num, pickAvoiding, seededRandom, strings, TICK_MS, useCountdown } from "./common";

const FEEDBACK_MS = 260;

/** `trials + 1` símbolos: el primero solo se memoriza; en cada uno de los demás, ~`matchRatio` son iguales al anterior. */
export function speedStream(seed: number, trials: number, matchRatio: number, symbols: string[]) {
  const pool = symbols.length >= 2 ? symbols : ["●", "■", "▲", "◆"];
  const random = seededRandom(seed);
  const list = [random.pick(pool)];
  for (let i = 1; i <= trials; i++) list.push(random.next() < matchRatio ? list[i - 1] : pickAvoiding(random, pool, [list[i - 1]]));
  return list;
}

/**
 * ¿Igual al anterior? (SPEED_MATCH): aparecen símbolos de a uno y hay que decir rápido si cada uno es igual al
 * anterior o distinto. Si no se responde a tiempo cuenta como «Distinto». También se juega con las flechas.
 */
export function SpeedMatchGame({ item, paused, onDone }: GameProps) {
  const trials = Math.max(2, num(item.params.trials, 20));
  const stimulusMs = Math.max(400, num(item.params.stimulusMs, 2000));
  const matchRatio = num(item.params.matchRatio, 0.4);
  const stream = useMemo(() => speedStream(item.seed, trials, matchRatio, strings(item.content.symbols)), [item, trials, matchRatio]);

  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<"ok" | "bad" | null>(null);
  const answers = useRef<(boolean | null)[]>([]);
  const times = useRef<number[]>([]);
  const total = stream.length;
  const report = useRef(onDone);
  report.current = onDone;
  const remaining = useCountdown(stimulusMs, index < total && !feedback, paused, () => answer(null), index);

  const answer = useCallback((same: boolean | null) => {
    if (feedback || index >= total) return;
    if (index > 0) {
      answers.current[index] = same;
      if (same !== null) times.current.push(stimulusMs - remaining + TICK_MS);
      const right = (same ?? false) === (stream[index] === stream[index - 1]);
      setFeedback(right ? "ok" : "bad");
    } else {
      setFeedback("ok");
    }
  }, [feedback, index, total, stimulusMs, remaining, stream]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => {
      setFeedback(null);
      if (index + 1 < total) { setIndex(index + 1); return; }
      let hits = 0, misses = 0, falseAlarms = 0, correctRejections = 0;
      for (let i = 1; i < total; i++) {
        const match = stream[i] === stream[i - 1];
        const same = answers.current[i] === true;
        if (match && same) hits++;
        else if (match) misses++;
        else if (same) falseAlarms++;
        else correctRejections++;
      }
      const accuracy = (hits + correctRejections) / trials;
      report.current({
        isCorrect: accuracy >= 0.8,
        accuracy,
        responseTimeMs: Math.round(times.current.length ? times.current.reduce((a, b) => a + b, 0) / times.current.length : stimulusMs),
        metrics: { hits, misses, falseAlarms, correctRejections },
      });
      setIndex(total);
    }, FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [feedback, index, total, stream, trials, stimulusMs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (paused || index === 0) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); answer(false); }
      if (e.key === "ArrowRight") { e.preventDefault(); answer(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, paused, index]);

  if (index >= total) return null;
  const first = index === 0;
  return (
    <div className="phase-stage">
      <p className="game-prompt"><strong>{first ? "Memorizá este símbolo." : "¿Es igual al anterior?"}</strong></p>
      <div className="speed-progress" aria-label={`Símbolo ${index + 1} de ${total}`}>
        <span style={{ width: `${(100 * index) / (total - 1)}%` }} />
      </div>
      <div className="speed-stage" data-feedback={feedback ?? undefined}>
        <span key={index} className="speed-symbol" aria-label="Símbolo actual">{stream[index]}</span>
        <span className="speed-timer" aria-hidden="true"><span style={{ width: `${(100 * remaining) / stimulusMs}%` }} /></span>
      </div>
      {first ? (
        <p className="game-prompt">El próximo lo vas a comparar con este. Si no llegás a responder, cuenta como «Distinto».</p>
      ) : (
        <div className="speed-answers">
          <button className="game-choice speed-answer" disabled={paused || !!feedback} onClick={() => answer(false)}>
            <EqualNot aria-hidden="true" />Distinto
          </button>
          <button className="game-choice speed-answer" data-same disabled={paused || !!feedback} onClick={() => answer(true)}>
            <Equal aria-hidden="true" />Igual
          </button>
        </div>
      )}
    </div>
  );
}
