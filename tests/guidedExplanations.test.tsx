import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GameSessionScreen } from "../src/screens/GameSessionScreen";

const journey = vi.hoisted(() => ({ role: "SUPERVISED" as string }));
vi.mock("../src/context/AppContext", () => ({ useApp: () => ({ setCurrentTab: vi.fn() }) }));
vi.mock("../src/context/JourneyContext", () => ({
  categoryName: () => "Atención",
  useJourney: () => ({
    role: journey.role,
    session: { items: [{ sessionItemId: "first", exerciseType: "STROOP", category: "ATENCION", difficultyLevel: 1, params: {}, instructions: "Consigna original" }] },
    doneItems: [], recordAttempt: vi.fn(), categories: [], assessment: false, busy: false,
  }),
}));
vi.mock("../src/games", async (original) => ({
  ...await original<typeof import("../src/games")>(),
  Game: () => <p>Juego real iniciado</p>,
}));

beforeEach(() => { localStorage.clear(); journey.role = "SUPERVISED"; });
afterEach(() => vi.useRealTimers());

it("el perfil supervisado ve los pasos numerados y el ejemplo no avanza solo", () => {
  vi.useFakeTimers();
  render(<GameSessionScreen />);
  expect(screen.getByRole("heading", { name: "Cómo se juega, paso a paso" })).toBeInTheDocument();
  expect(screen.getAllByRole("listitem").length).toBeGreaterThanOrEqual(4);
  expect(screen.getByText("Paso 1 de 3")).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(20000));
  expect(screen.getByText("Paso 1 de 3")).toBeInTheDocument();
  // Hasta ver el ejemplo completo no aparece el botón para empezar.
  expect(screen.queryByRole("button", { name: "Comenzar actividad" })).not.toBeInTheDocument();
});

it("después del ejemplo hay una cuenta regresiva antes de jugar", () => {
  vi.useFakeTimers();
  render(<GameSessionScreen />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Comenzar actividad" }));
  expect(screen.getByText("La actividad empieza en")).toBeInTheDocument();
  expect(screen.queryByText("Juego real iniciado")).not.toBeInTheDocument();
  for (let i = 0; i < 6; i++) act(() => vi.advanceTimersByTime(1000));
  expect(screen.getByText("Juego real iniciado")).toBeInTheDocument();
});

it("la cuenta regresiva se puede saltear", () => {
  render(<GameSessionScreen />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Comenzar actividad" }));
  fireEvent.click(screen.getByRole("button", { name: "Empezar ahora" }));
  expect(screen.getByText("Juego real iniciado")).toBeInTheDocument();
});

it("un usuario común ve la explicación breve, salvo que elija paso a paso en su perfil", () => {
  journey.role = "USER";
  const { unmount } = render(<GameSessionScreen />);
  expect(screen.queryByRole("heading", { name: "Cómo se juega, paso a paso" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Comenzar actividad" })).toBeInTheDocument();
  unmount();

  localStorage.setItem("mentia_explanations_v1", "guided");
  render(<GameSessionScreen />);
  expect(screen.getByRole("heading", { name: "Cómo se juega, paso a paso" })).toBeInTheDocument();
});
