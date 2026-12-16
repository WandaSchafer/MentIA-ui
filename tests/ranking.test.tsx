import { describe, expect, it } from "vitest";
import { lastWeekText, weekLabel } from "../src/screens/RankingScreen";

describe("ranking", () => {
  it("arma el rango de la semana en una línea", () => {
    expect(weekLabel("2026-12-14", "2026-12-20")).toBe("Semana del 14 al 20 de diciembre");
    expect(weekLabel("2026-12-28", "2027-01-03")).toBe("Semana del 28 de diciembre al 3 de enero");
  });
  it("cuenta cómo le fue la semana pasada sin tono de castigo", () => {
    const l = (name: string) => ({ tier: 1, name, visualKey: "x" });
    expect(lastWeekText({ from: l("Caracol"), to: l("Estrella de mar"), change: "UP" })).toBe("¡Subiste a la liga Estrella de mar!");
    expect(lastWeekText({ from: l("Tortuga"), to: l("Caballito de mar"), change: "DOWN" })).toMatch(/volvés a subir/);
    expect(lastWeekText(null)).toBeNull();
  });
});

describe("meta del grupo", () => {
  it("dice cuánto lleva el grupo y festeja cuando se cumple", async () => {
    const { goalText } = await import("../src/screens/GroupsView");
    expect(goalText({ target: 10, progress: 7, met: false })).toBe("7 de 10 sesiones entre todos");
    expect(goalText({ target: 1, progress: 1, met: true })).toBe("1 de 1 sesión entre todos. ¡Meta cumplida!");
  });
});
