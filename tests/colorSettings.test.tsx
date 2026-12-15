import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, mentiaApi, type Profile } from "../src/services/api";
import { ColorSettings } from "../src/components/ColorSettings";

vi.mock("../src/context/JourneyContext", () => ({ useJourney: () => ({ token: "token-1" }) }));

function mockProfile(overrides: Partial<Profile> = {}) {
  return vi.spyOn(mentiaApi, "profile").mockResolvedValue({ colorPalette: "DEFAULT", hideColorGames: false, ...overrides } as Profile);
}

afterEach(() => vi.restoreAllMocks());

describe("ColorSettings", () => {
  it("muestra la paleta y la opción de esconder guardadas en el perfil", async () => {
    mockProfile({ colorPalette: "HIGH_CONTRAST", hideColorGames: true });
    render(<ColorSettings />);
    await waitFor(() => expect(screen.getByRole("radio", { name: /Alto contraste/ })).toBeChecked());
    expect(screen.getByRole("checkbox", { name: /Esconder los juegos de colores/ })).toBeChecked();
  });

  it("guarda la paleta elegida en el perfil", async () => {
    mockProfile();
    const update = vi.spyOn(mentiaApi, "updateProfile").mockResolvedValue({} as Profile);
    render(<ColorSettings />);
    const option = await screen.findByRole("radio", { name: /Sin rojo y verde juntos/ });
    await waitFor(() => expect(option).toBeEnabled());
    fireEvent.click(option);
    await screen.findByText(/Se aplica desde tu próxima sesión/);
    expect(update).toHaveBeenCalledWith("token-1", { colorPalette: "RED_GREEN_SAFE" });
    expect(option).toBeChecked();
  });

  it("vuelve atrás y avisa si no se pudo guardar", async () => {
    mockProfile();
    vi.spyOn(mentiaApi, "updateProfile").mockRejectedValue(new ApiError(500, "SERVER_ERROR", "Algo falló"));
    render(<ColorSettings />);
    const hide = await screen.findByRole("checkbox", { name: /Esconder los juegos de colores/ });
    await waitFor(() => expect(hide).toBeEnabled());
    fireEvent.click(hide);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(hide).not.toBeChecked();
  });
});
