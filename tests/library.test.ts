import { describe, expect, it } from "vitest";
import { libraryGames } from "../src/screens/LibraryScreen";

const game = (code: string, unlocked: boolean) => ({
  exerciseCode: code, exerciseType: code, name: code, description: "", unlocked, trialAvailable: !unlocked,
});

describe("libraryGames", () => {
  it("pone primero los desbloqueados, respeta el orden por área y suma el área y su nivel a cada juego", () => {
    const list = libraryGames([
      { category: "ATENCION", level: 3, games: [game("A1", false), game("A2", true)] },
      { category: "MEMORIA_TRABAJO", level: 7, games: [game("M1", true), game("M2", false)] },
    ]);
    expect(list.map((g) => g.exerciseCode)).toEqual(["A2", "M1", "A1", "M2"]);
    expect(list[1]).toMatchObject({ category: "MEMORIA_TRABAJO", areaLevel: 7 });
  });
});
