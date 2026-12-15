import React from "react";
import type { ExerciseType, SessionItem } from "../services/api";
import { modifierOf, num, roundLimitMs, type Modifier, type GameProps } from "./common";
import { GridGame } from "./GridGame";
import { MemoryPairsGame } from "./MemoryPairsGame";
import { SpeedMatchGame } from "./SpeedMatchGame";
import { SymbolSearchGame } from "./SymbolSearchGame";
import { NBackGame } from "./NBackGame";
import { OddOneOutGame } from "./OddOneOutGame";
import { RecognitionGame } from "./RecognitionGame";
import { SequenceGame } from "./SequenceGame";
import { StroopGame } from "./StroopGame";

/** Un componente por mecánica (`exerciseType` del backend). */
const games: Record<ExerciseType, React.FC<GameProps>> = {
  VISUAL_RECOGNITION: RecognitionGame,
  SPATIAL_GRID: GridGame,
  ODD_ONE_OUT: OddOneOutGame,
  STROOP: StroopGame,
  REVERSE_SEQUENCE: SequenceGame,
  N_BACK: NBackGame,
  AUDITORY_SEQUENCE: SequenceGame,
  MEMORY_PAIRS: MemoryPairsGame,
  SYMBOL_SEARCH: SymbolSearchGame,
  SPEED_MATCH: SpeedMatchGame,
};

export const exerciseNames: Record<ExerciseType, string> = {
  VISUAL_RECOGNITION: "Reconocimiento visual",
  SPATIAL_GRID: "Cuadrícula",
  ODD_ONE_OUT: "Elemento diferente",
  STROOP: "Color y palabra",
  REVERSE_SEQUENCE: "Secuencia inversa",
  N_BACK: "N-back",
  AUDITORY_SEQUENCE: "Secuencia de sonidos",
  MEMORY_PAIRS: "Pares",
  SYMBOL_SEARCH: "Buscar el símbolo",
  SPEED_MATCH: "¿Igual al anterior?",
};

export function Game(props: GameProps) {
  const Component = games[props.item.exerciseType] ?? SequenceGame;
  return <Component {...props} />;
}

/** Dato del nivel que completa la consigna del servidor, o null si la consigna alcanza sola. */
export function levelHint(item: SessionItem): string | null {
  if (item.exerciseType !== "N_BACK") return null;
  const n = Math.max(1, num(item.params.n, 1));
  return n === 1 ? "En este nivel comparás cada símbolo con el anterior." : `En este nivel comparás cada símbolo con el de ${n} lugares atrás.`;
}

/** Aviso del modificador de nivel para la pantalla de instrucciones, o null si el ítem no lleva. */
export function modifierHint(item: SessionItem): { name: string; text: string; kind: Modifier } | null {
  const modifier = modifierOf(item);
  if (modifier === "COUNTDOWN") {
    const seconds = Math.round((roundLimitMs(item) ?? 0) / 1000);
    return { kind: modifier, name: "Contrarreloj", text: `Tenés ${seconds} segundos para responder toda la ronda. Cuando se termina el tiempo, se envía lo que hayas respondido hasta ahí.` };
  }
  if (modifier === "MIRROR") {
    if (item.exerciseType === "SPATIAL_GRID")
      return { kind: modifier, name: "Espejo", text: "Respondé reflejado: cada casilla que se encienda a la izquierda la marcás a la derecha, en la misma fila, y al revés." };
    return { kind: modifier, name: "Espejo", text: item.exerciseType === "REVERSE_SEQUENCE"
      ? "Esta vez respondé en el mismo orden en que aparece la secuencia, no al revés."
      : "Esta vez respondé al revés: empezá por el último que viste." };
  }
  return null;
}

/** Etapa que el ítem intenta cerrar si es parte de un desafío de etapa (E2-11), o null. */
export function stageChallengeOf(item: Pick<SessionItem, "params">): number | null {
  const value = item.params.stageChallenge as { stage?: unknown } | null | undefined;
  const stage = value && typeof value === "object" ? num(value.stage, 0) : 0;
  return stage >= 1 ? stage : null;
}

export type { GameOutcome, GameProps, Modifier } from "./common";
