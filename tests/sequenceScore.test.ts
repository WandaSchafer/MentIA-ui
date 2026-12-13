import { describe, expect, it } from "vitest";
import { scoreSequence } from "../src/games/sequenceScore";

const score = (expected: string, answer: string) => scoreSequence([...expected], [...answer]);
const sum = (s: ReturnType<typeof score>) => s.substitutions + s.omissions + s.insertions + s.transpositions;

describe("Puntaje parcial de las secuencias (ejemplos del contrato con el back)", () => {
  it("respuesta exacta: accuracy 1 y sin errores", () => {
    expect(score("123456", "123456")).toMatchObject({ distance: 0, accuracy: 1, length: 6, correctPositions: 6, substitutions: 0 });
  });

  it("un elemento cambiado es una sustitución", () => {
    const s = score("123456", "123856");
    expect(s).toMatchObject({ distance: 1, substitutions: 1, transpositions: 0 });
    expect(s.accuracy).toBeCloseTo(5 / 6);
  });

  it("dos vecinos invertidos son una transposición, no dos errores", () => {
    const s = score("123456", "123546");
    expect(s).toMatchObject({ distance: 1, transpositions: 1, substitutions: 0 });
    expect(s.accuracy).toBeCloseTo(5 / 6);
  });

  it("un elemento perdido y otro agregado al final son una omisión y una inserción", () => {
    const s = score("123456", "123567");
    expect(s).toMatchObject({ distance: 2, omissions: 1, insertions: 1 });
    expect(s.accuracy).toBeCloseTo(4 / 6);
  });

  it("una respuesta muy lejos puntúa bajo", () => {
    const s = score("123456", "231987");
    expect(s.distance).toBe(5);
    expect(s.accuracy).toBeCloseTo(1 / 6);
  });

  it("la suma de los errores siempre es la distancia, y accuracy cierra con la fórmula del back", () => {
    for (const [a, b] of [["123456", "654321"], ["ABCD", "BADC"], ["1212", "2121"], ["9", "8"], ["12345", "13245"]]) {
      const s = score(a, b);
      expect(sum(s)).toBe(s.distance);
      expect(s.accuracy).toBeCloseTo(Math.max(0, 1 - sum(s) / a.length), 10);
    }
  });
});
