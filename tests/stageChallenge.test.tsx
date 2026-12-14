import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { stageChallengeOf } from "../src/games";
import { ResultsScreen, resultReaction } from "../src/screens/FlowScreens";

const journey = vi.hoisted(() => ({ result: null as unknown }));
vi.mock("../src/context/AppContext", () => ({ useApp: () => ({ setCurrentTab: vi.fn() }) }));
vi.mock("../src/context/JourneyContext", async (original) => ({
  ...await original<typeof import("../src/context/JourneyContext")>(),
  useJourney: () => ({ result: journey.result, categories: [{ code: "ATENCION", name: "Atención", mvp: true }] }),
}));

const area = (stageChallenge: unknown) => ({
  category: "ATENCION", itemsCompleted: 3, accuracy: 0.9, difficultyLevelBefore: 10, difficultyLevelAfter: 11,
  levelProgressBefore: 100, levelProgressAfter: 0, stageChallenge,
});
const result = (stageChallenge: unknown) => ({
  sessionId: "s", type: "TRAINING", status: "COMPLETED", itemsTotal: 3, itemsCompleted: 3, correctCount: 1, errorCount: 2,
  accuracy: 0.4, totalTimeMs: 60000, categories: [area(stageChallenge)], gamification: null, comparison: null,
});

describe("Desafío de etapa", () => {
  it("reconoce los ítems que son parte del desafío", () => {
    expect(stageChallengeOf({ params: { stageChallenge: { stage: 2 } } })).toBe(2);
    expect(stageChallengeOf({ params: {} })).toBeNull();
    expect(stageChallengeOf({ params: { stageChallenge: { stage: 0 } } })).toBeNull();
  });

  it("al pasarlo, el resultado lo festeja y muestra la insignia", () => {
    journey.result = result({ stage: 1, passed: true });
    render(<ResultsScreen />);
    expect(screen.getByText("¡Cerraste la etapa 1 de Atención!")).toBeInTheDocument();
    expect(screen.getByText(/ganaste la insignia de la etapa 1/)).toBeInTheDocument();
    expect(resultReaction(journey.result as Parameters<typeof resultReaction>[0])).toBe("feliz");
  });

  it("si no alcanza, avisa que se reintenta sin festejar", () => {
    journey.result = result({ stage: 1, passed: false });
    render(<ResultsScreen />);
    expect(screen.queryByText(/Cerraste la etapa/)).not.toBeInTheDocument();
    expect(screen.getByText(/esta vez no alcanzó/)).toBeInTheDocument();
  });
});
