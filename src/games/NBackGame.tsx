import React, { useMemo, useRef, useState } from "react";
import { Button } from "../ui";
import { GameProps, num, pickAvoiding, seededRandom, strings, TICK_MS, useCountdown } from "./common";

const GAP_MS = 350;

/** La pregunta de cada estímulo, en palabras: "el anterior" en vez de "1 posición atrás". */
export function nBackQuestion(n: number) {
  return n === 1 ? "¿Es igual al símbolo anterior?" : `¿Es igual al de ${n} símbolos atrás?`;
}

/**
 * N-back (N_BACK): aparecen elementos de a uno; hay que tocar "Coincide" cuando el actual es igual al que apareció
 * N posiciones antes.
 */
export function NBackGame({ item, paused, onDone }: GameProps) {
  const n = Math.max(1, num(item.params.n, 1));
  const trials = Math.max(n + 1, num(item.params.trials, 20));
  const stimulusMs = num(item.params.stimulusMs, 2000);
  const matchRatio = num(item.params.matchRatio, 0.3);
  const stream = useMemo(() => {
    const symbols = strings(item.content.symbols);
    const pool = symbols.length >= 2 ? symbols : ["A", "B", "C", "D"];
    const random = seededRandom(item.seed);
    const list: string[] = [];
    for (let i = 0; i < trials; i++) {
      if (i >= n && random.next() < matchRatio) list.push(list[i - n]);
      else {
        // Un símbolo nuevo no puede ser el de N atrás (sería una coincidencia) y, si hay de dónde elegir, tampoco
        // el inmediato anterior: dos símbolos iguales seguidos parecería que la pantalla no cambió.
        const avoid = [i >= n ? list[i - n] : undefined, i > 0 && pool.length > 2 ? list[i - 1] : undefined];
        list.push(pickAvoiding(random, pool, avoid));
      }
    }
    return list;
  }, [item, n, trials, matchRatio]);

  const [index, setIndex] = useState(0);
  const pressed = useRef<Set<number>>(new Set());
  const times = useRef<number[]>([]);
  const [flash, setFlash] = useState(false);
  const remaining = useCountdown(stimulusMs, index < trials, paused, advance, index);

  function press() {
    if (pressed.current.has(index)) return;
    pressed.current.add(index);
    if (index >= n && stream[index] === stream[index - n]) times.current.push(stimulusMs - remaining + TICK_MS);
    setFlash(true);
  }

  function advance() {
    setFlash(false);
    if (index + 1 < trials) {
      setIndex(index + 1);
      return;
    }
    let hits = 0, falseAlarms = 0, correctRejections = 0, misses = 0;
    for (let i = n; i < trials; i++) {
      const match = stream[i] === stream[i - n];
      const tapped = pressed.current.has(i);
      if (match && tapped) hits++;
      else if (match) misses++;
      else if (tapped) falseAlarms++;
      else correctRejections++;
    }
    const scored = trials - n;
    const accuracy = (hits + correctRejections) / scored;
    onDone({
      isCorrect: accuracy >= 0.8,
      accuracy,
      responseTimeMs: Math.round(times.current.length ? times.current.reduce((a, b) => a + b, 0) / times.current.length : stimulusMs),
      metrics: { n, hits, misses, falseAlarms, correctRejections },
    });
  }

  if (index >= trials) return null;
  // Al final de cada estímulo la pantalla queda vacía un momento: así se nota el cambio aunque se repita el símbolo.
  const visible = remaining > Math.min(GAP_MS, stimulusMs / 4);
  return (
    <div className="phase-stage">
      <p className="game-prompt"><strong>{nBackQuestion(n)}</strong></p>
      <div className="nback-dots" aria-label={`Símbolo ${index + 1} de ${trials}`}>
        {Array.from({ length: trials }, (_, i) => (
          <span key={i} data-state={i < index ? "done" : i === index ? "current" : "next"} />
        ))}
      </div>
      <div className="nback-stage">
        {visible && <span key={index} className="nback-symbol" aria-label="Elemento actual">{stream[index]}</span>}
      </div>
      {index < n ? (
        <p className="game-prompt">Memorizá {n === 1 ? "este símbolo" : `los primeros ${n} símbolos`}: todavía no hay con qué comparar.</p>
      ) : (
        <p className="game-prompt">Si es igual, tocá «Coincide». Si no, esperá el siguiente.</p>
      )}
      <Button block disabled={paused || index < n || flash} onClick={press}>
        {flash ? "Marcado ✓" : "Coincide"}
      </Button>
    </div>
  );
}
