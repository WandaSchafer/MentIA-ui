import React, { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "../ui";
import { useSound } from "../hooks/useSound";
import { GameProps, num, pickAvoiding, seededRandom, strings, TICK_MS, useCountdown } from "./common";

const GAP_MS = 350;

/** La pregunta de cada estímulo, en palabras: "el anterior" en vez de "1 posición atrás". */
export function nBackQuestion(n: number, byCategory = false) {
  if (byCategory) {
    return n === 1 ? "¿Es del mismo tipo que el anterior?" : `¿Es del mismo tipo que el de ${n} lugares atrás?`;
  }
  return n === 1 ? "¿Es igual al símbolo anterior?" : `¿Es igual al de ${n} símbolos atrás?`;
}

function stringMap(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(Object.entries(value as Record<string, unknown>)
    .filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}

/**
 * N-back (N_BACK): aparecen elementos de a uno; hay que tocar "Coincide" cuando el actual es igual al que apareció
 * N posiciones antes. Con {@code matchBy: "category"} coincide si es del mismo tipo (perro y gato son animales), y con
 * {@code help} hay un botón que muestra los anteriores. Si la variante trae nombres y la voz está prendida, se lee el
 * nombre de cada elemento.
 */
export function NBackGame({ item, paused, onDone, supervised = false }: GameProps) {
  const n = Math.max(1, num(item.params.n, 1));
  const trials = Math.max(n + 1, num(item.params.trials, 20));
  const stimulusMs = num(item.params.stimulusMs, 2000);
  const matchRatio = num(item.params.matchRatio, 0.3);
  const categories = useMemo(() => stringMap(item.content.categories), [item]);
  const names = useMemo(() => stringMap(item.content.names), [item]);
  // Por categoría solo si la variante trae al menos dos categorías; si no, se juega por elemento.
  const byCategory = item.params.matchBy === "category" && new Set(Object.values(categories)).size >= 2;
  const help = item.params.help === true;
  const sound = useSound(supervised);
  const stream = useMemo(() => {
    const symbols = strings(item.content.symbols);
    const pool = symbols.length >= 2 ? symbols : ["A", "B", "C", "D"];
    const random = seededRandom(item.seed);
    const list: string[] = [];
    for (let i = 0; i < trials; i++) {
      if (byCategory) {
        const kind = i >= n ? categories[list[i - n]] : undefined;
        const same = pool.filter((symbol) => categories[symbol] === kind);
        const other = pool.filter((symbol) => categories[symbol] !== kind);
        if (i >= n && random.next() < matchRatio && same.length) {
          // Otro elemento del mismo tipo si hay: la gracia es reconocer el tipo, no el elemento.
          list.push(pickAvoiding(random, same, [list[i - n], list[i - 1]]));
        } else {
          list.push(pickAvoiding(random, other.length ? other : pool, [i > 0 ? list[i - 1] : undefined]));
        }
      } else if (i >= n && random.next() < matchRatio) list.push(list[i - n]);
      else {
        // Un símbolo nuevo no puede ser el de N atrás (sería una coincidencia) y, si hay de dónde elegir, tampoco
        // el inmediato anterior: dos símbolos iguales seguidos parecería que la pantalla no cambió.
        const avoid = [i >= n ? list[i - n] : undefined, i > 0 && pool.length > 2 ? list[i - 1] : undefined];
        list.push(pickAvoiding(random, pool, avoid));
      }
    }
    return list;
  }, [item, n, trials, matchRatio, byCategory, categories]);
  const matches = (i: number) => i >= n && (byCategory
    ? categories[stream[i]] === categories[stream[i - n]]
    : stream[i] === stream[i - n]);

  const [index, setIndex] = useState(0);
  const pressed = useRef<Set<number>>(new Set());
  const times = useRef<number[]>([]);
  const [flash, setFlash] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const remaining = useCountdown(stimulusMs, index < trials, paused, advance, index);
  const { say, stop } = sound;

  useEffect(() => {
    const name = names[stream[index]];
    if (name && !paused && index < trials) void say(name);
  }, [index, names, stream, paused, trials, say]);
  useEffect(() => () => stop(), [stop]);

  function press() {
    if (pressed.current.has(index)) return;
    pressed.current.add(index);
    if (matches(index)) times.current.push(stimulusMs - remaining + TICK_MS);
    setFlash(true);
  }

  function advance() {
    setFlash(false);
    setShowHelp(false);
    if (index + 1 < trials) {
      setIndex(index + 1);
      return;
    }
    let hits = 0, falseAlarms = 0, correctRejections = 0, misses = 0;
    for (let i = n; i < trials; i++) {
      const match = matches(i);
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
      <p className="game-prompt"><strong>{nBackQuestion(n, byCategory)}</strong></p>
      <div className="nback-dots" aria-label={`Símbolo ${index + 1} de ${trials}`}>
        {Array.from({ length: trials }, (_, i) => (
          <span key={i} data-state={i < index ? "done" : i === index ? "current" : "next"} />
        ))}
      </div>
      <div className="nback-stage">
        {visible && <span key={index} className="nback-symbol" aria-label="Elemento actual">{stream[index]}</span>}
      </div>
      {names[stream[index]] && <p className="nback-name">{names[stream[index]]}</p>}
      {help && index >= n && (
        showHelp ? (
          <div className="nback-help" aria-label="Los anteriores">
            {stream.slice(index - n, index).map((symbol, i) => <span key={i}>{symbol}</span>)}
          </div>
        ) : (
          <Button size="sm" variant="secondary" disabled={paused} onClick={() => setShowHelp(true)}>Ver los anteriores</Button>
        )
      )}
      {index < n ? (
        <p className="game-prompt">Memorizá {n === 1 ? "este símbolo" : `los primeros ${n} símbolos`}: todavía no hay con qué comparar.</p>
      ) : (
        <p className="game-prompt">{byCategory ? "Si es del mismo tipo" : "Si es igual"}, tocá «Coincide». Si no, esperá el siguiente.</p>
      )}
      <Button block disabled={paused || index < n || flash} onClick={press}>
        {flash ? "Marcado ✓" : "Coincide"}
      </Button>
    </div>
  );
}
