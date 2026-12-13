import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Game, modifierHint, type GameOutcome } from "../src/games";
import { modifierOf, roundLimitMs } from "../src/games/common";
import type { ExerciseType, SessionItem } from "../src/services/api";

function item(exerciseType: ExerciseType, params: Record<string, unknown>, content: Record<string, unknown> = {}): SessionItem {
  return {
    sessionItemId: "item-1", position: 1, exerciseCode: exerciseType, exerciseType, category: "ATENCION",
    modality: "VISUAL", difficultyLevel: 12, variantKey: "v", seed: 7, params, content, instructions: "",
  };
}
function play(game: SessionItem) {
  const done = vi.fn<(o: GameOutcome) => void>();
  render(<Game item={game} paused={false} onDone={done} />);
  return done;
}
const advance = (ms: number) => { for (let t = 0; t < ms; t += 100) act(() => vi.advanceTimersByTime(100)); };

afterEach(() => vi.useRealTimers());

describe("Modificadores de nivel", () => {
  it("solo se aplican en los juegos que los admiten", () => {
    expect(modifierOf(item("SPATIAL_GRID", { modifier: "MIRROR" }))).toBe("MIRROR");
    expect(modifierOf(item("VISUAL_RECOGNITION", { modifier: "MIRROR" }))).toBeNull();
    expect(modifierOf(item("STROOP", { modifier: "COUNTDOWN", roundLimitMs: 9000 }))).toBeNull();
    expect(roundLimitMs(item("REVERSE_SEQUENCE", { modifier: "COUNTDOWN", roundLimitMs: 9000 }))).toBe(9000);
    // Sin tiempo válido no hay contrarreloj, y un valor desconocido se ignora.
    expect(modifierOf(item("SPATIAL_GRID", { modifier: "COUNTDOWN" }))).toBeNull();
    expect(modifierOf(item("SPATIAL_GRID", { modifier: "OTRO" }))).toBeNull();
  });

  it("explica el modificador antes de empezar", () => {
    expect(modifierHint(item("VISUAL_RECOGNITION", { modifier: "COUNTDOWN", roundLimitMs: 12000 }))?.text).toContain("12 segundos");
    expect(modifierHint(item("REVERSE_SEQUENCE", { modifier: "MIRROR" }))?.text).toContain("mismo orden");
    expect(modifierHint(item("AUDITORY_SEQUENCE", { modifier: "MIRROR" }))?.text).toContain("al revés");
    expect(modifierHint(item("SPATIAL_GRID", {}))).toBeNull();
  });

  it("espejo en secuencia inversa: se responde en el mismo orden en que apareció", () => {
    vi.useFakeTimers();
    const done = play(item("REVERSE_SEQUENCE", { sequenceLength: 2, itemDisplayMs: 500, modifier: "MIRROR" }, { symbols: ["A", "B"] }));
    const shown: string[] = [];
    for (let i = 0; i < 2; i++) { shown.push(screen.getByLabelText("Elemento de la secuencia").textContent!); advance(500); }
    shown.forEach((s) => fireEvent.click(screen.getByRole("button", { name: `Elegir ${s}` })));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar respuesta" }));
    expect(done.mock.calls[0][0]).toMatchObject({ isCorrect: true, accuracy: 1 });
  });

  it("espejo en la cuadrícula: se marca la casilla reflejada en la misma fila", () => {
    vi.useFakeTimers();
    const done = play(item("SPATIAL_GRID", { gridSize: 3, cellsToRemember: 1, exposureMs: 500, modifier: "MIRROR" }));
    const lit = screen.getAllByRole("button").findIndex((b) => b.hasAttribute("data-lit"));
    const mirrored = Math.floor(lit / 3) * 3 + (2 - (lit % 3));
    advance(600);
    fireEvent.click(screen.getByRole("button", { name: `Casilla ${mirrored + 1}` }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));
    expect(done.mock.calls[0][0]).toMatchObject({ isCorrect: true, accuracy: 1 });
  });

  it("contrarreloj: al terminarse el tiempo envía lo que haya armado, y lo que falta cuenta como omisión", () => {
    vi.useFakeTimers();
    const done = play(item("REVERSE_SEQUENCE", { sequenceLength: 3, itemDisplayMs: 500, modifier: "COUNTDOWN", roundLimitMs: 2000 }, { symbols: ["A", "B"] }));
    advance(1500);
    expect(screen.getByRole("status")).toHaveTextContent("Tu turno · 2 s");
    fireEvent.click(screen.getByRole("button", { name: "Elegir A" }));
    expect(done).not.toHaveBeenCalled();
    advance(2100);
    expect(done).toHaveBeenCalledTimes(1);
    const outcome = done.mock.calls[0][0];
    expect(outcome.isCorrect).toBe(false);
    expect(outcome.metrics).toMatchObject({ length: 3, omissions: 2 });
  });

  it("contrarreloj en reconocimiento: se confirma solo al llegar a 0, una sola vez", () => {
    vi.useFakeTimers();
    const done = play(item("VISUAL_RECOGNITION", { itemsToMemorize: 2, distractors: 2, exposureMsPerItem: 500, modifier: "COUNTDOWN", roundLimitMs: 1000 },
      { items: ["🍎", "🚲", "🌵", "🎈", "🐙"] }));
    advance(1100);
    advance(1500);
    expect(done).toHaveBeenCalledTimes(1);
    expect(done.mock.calls[0][0]).toMatchObject({ isCorrect: false, accuracy: 0 });
  });
});
