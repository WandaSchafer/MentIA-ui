import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { pathFor, routes, tabForPath } from "../src/context/routes";
import { useScreenNavigation } from "../src/context/useScreenNavigation";

describe("rutas", () => {
  it("cada pantalla tiene una dirección propia y se puede volver a leer", () => {
    const paths = Object.values(routes);
    expect(new Set(paths).size).toBe(paths.length);
    for (const [tab, path] of Object.entries(routes)) expect(tabForPath(path)).toBe(tab);
    expect(paths).not.toContain("/admin");
  });

  it("tolera la barra final y manda lo desconocido a la bienvenida", () => {
    expect(tabForPath("/progreso/logros/")).toBe("logros");
    expect(tabForPath("/no-existe")).toBe("landing");
  });

  it("al abrir una dirección arranca en esa pantalla y al navegar cambia la dirección", () => {
    window.history.replaceState(null, "", "/progreso/historial");
    const { result } = renderHook(() => useScreenNavigation());
    expect(result.current.currentTab).toBe("historial");
    act(() => result.current.setCurrentTab("biblioteca"));
    expect(window.location.pathname).toBe(pathFor("biblioteca"));
  });

  it("un juego no se reabre desde la dirección: vuelve a Entrenar", () => {
    window.history.replaceState(null, "", "/juego");
    const { result } = renderHook(() => useScreenNavigation());
    expect(result.current.currentTab).toBe("entrenar");
    expect(window.location.pathname).toBe("/entrenar");
  });
});
