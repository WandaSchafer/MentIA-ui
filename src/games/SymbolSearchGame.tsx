import React, { useMemo, useRef, useState } from "react";
import { Button } from "../ui";
import { GameProps, num, seededRandom, strings, TICK_MS, useCountdown } from "./common";

/** Grilla de la búsqueda: `targets` casillas con el objetivo y el resto con distractores, siempre igual para un seed. */
export function searchGrid(seed: number, size: number, targets: number, target: string, distractors: string[]) {
  const random = seededRandom(seed);
  const cells = size * size;
  const count = Math.max(1, Math.min(targets, cells - 1));
  const pool = distractors.filter((s) => s !== target);
  const others = pool.length ? pool : ["·"];
  const positions = new Set(random.shuffle(Array.from({ length: cells }, (_, i) => i)).slice(0, count));
  return Array.from({ length: cells }, (_, i) => (positions.has(i) ? target : random.pick(others)));
}

/**
 * Buscar el símbolo (SYMBOL_SEARCH): hay que tocar todas las veces que aparece el símbolo pedido antes de que se
 * termine el tiempo. Tocar uno que no es cuenta en contra.
 */
export function SymbolSearchGame({ item, paused, onDone }: GameProps) {
  const size = Math.max(3, Math.min(8, num(item.params.gridSize, 4)));
  const limit = num(item.params.timeLimitMs, 20000);
  const target = typeof item.content.target === "string" && item.content.target ? item.content.target : "★";
  const grid = useMemo(
    () => searchGrid(item.seed, size, num(item.params.targets, 3), target, strings(item.content.symbols)),
    [item, size, target],
  );
  const targets = grid.filter((s) => s === target).length;
  const [tapped, setTapped] = useState<Set<number>>(new Set());
  const finished = useRef(false);
  const remaining = useCountdown(limit, !finished.current, paused, () => finish(tapped));

  function finish(marks: Set<number>) {
    if (finished.current) return;
    finished.current = true;
    const hits = [...marks].filter((i) => grid[i] === target).length;
    const falseAlarms = marks.size - hits;
    const misses = targets - hits;
    onDone({
      isCorrect: misses === 0 && falseAlarms === 0,
      accuracy: Math.max(0, (hits - falseAlarms) / targets),
      responseTimeMs: Math.round(Math.min(limit, limit - remaining + TICK_MS)),
      metrics: { hits, misses, falseAlarms },
    });
  }

  function tap(index: number) {
    if (paused || finished.current || tapped.has(index)) return;
    const next = new Set(tapped).add(index);
    setTapped(next);
    // Al encontrar todos sin errores termina solo: no hace falta tocar «Listo».
    if ([...next].filter((i) => grid[i] === target).length === targets && [...next].every((i) => grid[i] === target)) finish(next);
  }

  const found = [...tapped].filter((i) => grid[i] === target).length;
  return (
    <div className="phase-stage">
      <div className="search-header">
        <span className="search-target" aria-label={`Buscá: ${target}`}><span aria-hidden="true">{target}</span></span>
        <div className="flex flex-col gap-1 min-w-0">
          <strong>Tocá todos los {target}</strong>
          <span className="text-sm text-secondary">Encontraste {found} de {targets}</span>
        </div>
        <span className="game-timer ml-auto" aria-label="Tiempo restante">{Math.ceil(remaining / 1000)} s</span>
      </div>
      <div className="search-grid" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }} data-size={size}>
        {grid.map((symbol, i) => {
          const mark = tapped.has(i) ? (symbol === target ? "hit" : "miss") : undefined;
          return (
            <button key={i} className="search-cell" data-mark={mark} disabled={paused} onClick={() => tap(i)}
              aria-pressed={tapped.has(i)} aria-label={`Casilla ${i + 1}: ${symbol}`}>
              <span aria-hidden="true">{symbol}</span>
            </button>
          );
        })}
      </div>
      <Button variant="secondary" block disabled={paused} onClick={() => finish(tapped)}>Listo, no hay más</Button>
    </div>
  );
}
