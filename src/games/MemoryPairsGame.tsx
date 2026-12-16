import React, { useEffect, useMemo, useRef, useState } from "react";
import { GameProps, num, seededRandom, strings, useActiveClock } from "./common";

const FALLBACK = ["◆", "●", "★", "▲", "■", "✚", "☾", "☀", "♣", "♠", "♥", "♦"];

/** Columnas de la mesa según la cantidad de cartas: filas parejas y cartas que no queden chicas en el celular. */
export function pairsColumns(cards: number) {
  if (cards <= 6) return 3;
  if (cards <= 16) return 4;
  if (cards <= 20) return 5;
  return 6;
}

/**
 * Pares (MEMORY_PAIRS): cartas boca abajo; se dan vuelta dos por turno y hay que encontrar todos los pares con la
 * menor cantidad de turnos. No tiene tiempo para responder. Con más nivel hay más pares y las cartas se ven menos.
 */
export function MemoryPairsGame({ item, paused, onDone }: GameProps) {
  const pairs = Math.max(2, Math.min(12, num(item.params.pairs, 3)));
  const flipMs = Math.max(300, num(item.params.flipMs, 1200));
  const deck = useMemo(() => {
    const random = seededRandom(item.seed);
    const symbols = strings(item.content.symbols);
    const pool = symbols.length >= pairs ? symbols : FALLBACK;
    const chosen = random.shuffle(pool).slice(0, pairs);
    return random.shuffle([...chosen, ...chosen]);
  }, [item, pairs]);

  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [turns, setTurns] = useState(0);
  const [lastMatch, setLastMatch] = useState<number | null>(null);
  const done = found.size === deck.length;
  const clock = useActiveClock(!done, paused);
  const finished = useRef(false);
  const report = useRef(onDone);
  report.current = onDone;

  // Dos cartas distintas quedan a la vista `flipMs` y vuelven a taparse.
  useEffect(() => {
    if (open.length !== 2 || paused) return;
    const timer = setTimeout(() => setOpen([]), flipMs);
    return () => clearTimeout(timer);
  }, [open, flipMs, paused]);

  useEffect(() => {
    if (!done || finished.current) return;
    finished.current = true;
    const mismatches = turns - pairs;
    const accuracy = turns ? pairs / turns : 0;
    // Un tiempo de pausa para ver la mesa completa antes de seguir.
    const timer = setTimeout(() => report.current({
      // Sin recordar nada se necesitan cerca del doble de turnos que de pares: hasta ahí cuenta como bien.
      isCorrect: accuracy >= 0.5,
      accuracy,
      responseTimeMs: Math.round(clock.current / Math.max(1, turns)),
      metrics: { pairs, turns, mismatches },
    }), 700);
    return () => clearTimeout(timer);
  }, [done, turns, pairs, clock]);

  function flip(index: number) {
    if (paused || done || found.has(index) || open.includes(index) || open.length === 2) return;
    if (open.length === 0) {
      setOpen([index]);
      return;
    }
    const first = open[0];
    setTurns((t) => t + 1);
    if (deck[first] === deck[index]) {
      setFound((f) => new Set([...f, first, index]));
      setLastMatch(index);
      setOpen([]);
    } else {
      setOpen([first, index]);
    }
  }

  return (
    <div className="phase-stage">
      <div className="flex items-center justify-between text-sm">
        <span>Pares: {found.size / 2} de {pairs}</span>
        <span>Turnos: {turns}</span>
      </div>
      <p className="game-prompt"><strong>Dá vuelta dos cartas por turno y encontrá los pares.</strong></p>
      <div className="pairs-board" style={{ gridTemplateColumns: `repeat(${pairsColumns(deck.length)}, minmax(0, 1fr))` }}>
        {deck.map((symbol, i) => {
          const shown = found.has(i) || open.includes(i);
          const state = found.has(i) ? "found" : shown ? "open" : "closed";
          return (
            <button key={i} className="pairs-card" data-state={state} data-pop={(lastMatch !== null && found.has(i) && deck[lastMatch] === symbol) || undefined}
              disabled={paused || found.has(i)} onClick={() => flip(i)}
              aria-label={shown ? `Carta ${i + 1}: ${symbol}${found.has(i) ? ", par encontrado" : ""}` : `Carta ${i + 1}, boca abajo`}>
              <span className="pairs-card-inner" aria-hidden="true">
                <span className="pairs-card-back" />
                <span className="pairs-card-front">{symbol}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
