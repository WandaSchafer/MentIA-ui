import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Game, type GameOutcome } from "../src/games";
import { pairsColumns } from "../src/games/MemoryPairsGame";
import { searchGrid } from "../src/games/SymbolSearchGame";
import { speedStream } from "../src/games/SpeedMatchGame";
import { guidedStepsFor, tutorialFor } from "../src/games/tutorials";
import type { ExerciseType, SessionItem } from "../src/services/api";

function item(exerciseType: ExerciseType, params: Record<string, unknown>, content: Record<string, unknown>): SessionItem {
  return {
    sessionItemId: "item-1", position: 1, exerciseCode: exerciseType, exerciseType, category: "ATENCION",
    modality: "VISUAL", difficultyLevel: 6, variantKey: "v", seed: 11, params, content, instructions: "",
  };
}
function play(game: SessionItem) {
  const done = vi.fn<(o: GameOutcome) => void>();
  render(<Game item={game} paused={false} onDone={done} />);
  return done;
}
const advance = (ms: number) => {
  for (let t = 0; t < ms; t += 100) act(() => vi.advanceTimersByTime(100));
};

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("Juegos nuevos (E2-20)", () => {
  it("tienen ejemplo y pasos guiados", () => {
    for (const type of ["MEMORY_PAIRS", "SYMBOL_SEARCH", "SPEED_MATCH"] as const) {
      expect(tutorialFor({ exerciseType: type, params: {} }).frames.length).toBeGreaterThan(0);
      expect(guidedStepsFor({ exerciseType: type, params: {} }).length).toBeGreaterThan(2);
    }
  });

  it("pares: con memoria perfecta, accuracy = pares / turnos y reporta las métricas acordadas", () => {
    vi.useFakeTimers();
    const symbols = ["🐶", "🐱", "🐭"];
    const done = play(item("MEMORY_PAIRS", { pairs: 3, flipMs: 500 }, { symbols }));
    const cards = () => screen.getAllByRole("button", { name: /^Carta/ });
    expect(cards()).toHaveLength(6);
    // Primer turno a ciegas: las dos primeras cartas (pueden o no ser par).
    fireEvent.click(cards()[0]);
    fireEvent.click(cards()[1]);
    advance(600);
    // Con lo que se vio, se juega perfecto: se busca la pareja de cada carta mirando las etiquetas.
    const symbolAt = (i: number) => { fireEvent.click(cards()[i]); return cards()[i].getAttribute("aria-label")!.split(": ")[1].split(",")[0]; };
    for (let guard = 0; guard < 10 && !done.mock.calls.length; guard++) {
      const closed = cards().map((c, i) => [c, i] as const).filter(([c]) => c.getAttribute("aria-label")!.endsWith("boca abajo"));
      if (!closed.length) break;
      const first = closed[0][1];
      const symbol = symbolAt(first);
      const twin = cards().findIndex((c, i) => i !== first && (c as HTMLButtonElement).dataset.state !== "found" && document.querySelectorAll(".pairs-card-front")[i].textContent === symbol);
      fireEvent.click(cards()[twin]);
      advance(600);
    }
    advance(800);
    const outcome = done.mock.calls[0][0];
    const { pairs, turns, mismatches } = outcome.metrics as { pairs: number; turns: number; mismatches: number };
    expect(pairs).toBe(3);
    expect(mismatches).toBe(turns - 3);
    expect(outcome.accuracy).toBeCloseTo(3 / turns);
    expect(Object.keys(outcome.metrics!).sort()).toEqual(["mismatches", "pairs", "turns"]);
  });

  it("buscar el símbolo: la grilla tiene justo los objetivos y los distractores no incluyen el objetivo", () => {
    const grid = searchGrid(5, 4, 3, "E", ["F", "B", "E"]);
    expect(grid).toHaveLength(16);
    expect(grid.filter((s) => s === "E")).toHaveLength(3);
    expect(searchGrid(5, 4, 3, "E", ["F", "B"])).toEqual(grid);
  });

  it("buscar el símbolo: tocar todos sin errores termina solo; un error resta", () => {
    vi.useFakeTimers();
    let done = play(item("SYMBOL_SEARCH", { gridSize: 4, targets: 3, timeLimitMs: 20000 }, { target: "E", symbols: ["F", "B"] }));
    advance(1000);
    for (const cell of screen.getAllByRole("button", { name: /: E$/ })) fireEvent.click(cell);
    expect(done).toHaveBeenCalledWith(expect.objectContaining({ isCorrect: true, accuracy: 1, metrics: { hits: 3, misses: 0, falseAlarms: 0 } }));
    cleanup();

    done = play(item("SYMBOL_SEARCH", { gridSize: 4, targets: 3, timeLimitMs: 20000 }, { target: "E", symbols: ["F", "B"] }));
    fireEvent.click(screen.getAllByRole("button", { name: /: [FB]$/ })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: /: E$/ })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Listo, no hay más" }));
    const outcome = done.mock.calls[0][0];
    expect(outcome.metrics).toEqual({ hits: 1, misses: 2, falseAlarms: 1 });
    expect(outcome.accuracy).toBe(0);
  });

  it("igual al anterior: muestra trials + 1 símbolos y puntúa solo los comparables", () => {
    const stream = speedStream(3, 10, 0.4, ["●", "■", "▲"]);
    expect(stream).toHaveLength(11);
    vi.useFakeTimers();
    const done = play(item("SPEED_MATCH", { trials: 4, stimulusMs: 1000, matchRatio: 0.5 }, { symbols: ["●", "■", "▲"] }));
    const seen: string[] = [];
    seen.push(screen.getByLabelText("Símbolo actual").textContent!);
    advance(1400);
    for (let i = 0; i < 4; i++) {
      const current = screen.getByLabelText("Símbolo actual").textContent!;
      fireEvent.click(screen.getByRole("button", { name: current === seen.at(-1) ? "Igual" : "Distinto" }));
      seen.push(current);
      advance(400);
    }
    const outcome = done.mock.calls[0][0];
    expect(outcome.accuracy).toBe(1);
    const m = outcome.metrics as Record<string, number>;
    expect(m.hits + m.misses + m.falseAlarms + m.correctRejections).toBe(4);
    expect(Object.keys(m).sort()).toEqual(["correctRejections", "falseAlarms", "hits", "misses"]);
  });

  it("pares: las columnas dejan filas parejas", () => {
    expect(pairsColumns(6)).toBe(3);
    expect(pairsColumns(12)).toBe(4);
    expect(pairsColumns(24)).toBe(6);
  });
});
