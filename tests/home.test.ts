import { describe, expect, it } from "vitest";
import { dailyTarget, lastSevenDays } from "../src/screens/HomeScreen";
import type { SessionSummary } from "../src/services/api";

const session = (finishedAt: string, minutes: number, status: SessionSummary["status"] = "COMPLETED"): SessionSummary =>
  ({ id: finishedAt, type: "TRAINING", status, finishedAt, accuracy: 1, itemsCompleted: 3, totalTimeMs: minutes * 60000 });

describe("Inicio", () => {
  it("suma los minutos completados de cada uno de los últimos 7 días, terminando hoy", () => {
    const now = new Date(2026, 11, 13, 12);
    const week = lastSevenDays([
      session(new Date(2026, 11, 13, 9).toISOString(), 6),
      session(new Date(2026, 11, 13, 10).toISOString(), 4),
      session(new Date(2026, 11, 11, 9).toISOString(), 8),
      session(new Date(2026, 11, 12, 9).toISOString(), 5, "ABANDONED"),
      session(new Date(2026, 11, 1, 9).toISOString(), 9),
    ], now);
    expect(week).toHaveLength(7);
    expect(week[6]).toMatchObject({ isToday: true, minutes: 10, sessions: 2, letter: "D" });
    expect(week[5]).toMatchObject({ minutes: 0, sessions: 0 });
    expect(week[4]).toMatchObject({ minutes: 8, sessions: 1 });
  });

  it("usa la meta de sesiones del servidor y, si no hay, los minutos de hoy", () => {
    expect(dailyTarget({ target: 3, completedToday: 2 }, 12, 10)).toMatchObject({ done: 2, target: 3, unit: "/3", label: "sesiones hechas" });
    expect(dailyTarget({ target: 3, completedToday: 1 }, 0, 10).label).toBe("sesión hecha");
    expect(dailyTarget(null, 4, 15)).toMatchObject({ done: 4, target: 15, unit: " de 15 min" });
    expect(dailyTarget({ target: 0, completedToday: 0 }, 4, 15).target).toBe(15);
  });
});
