import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import App from "../src/App";
import { daysAgo } from "../src/screens/SupervisorScreen";
import { installFakeApi } from "./fakeApi";

const PASSWORD = "una-clave-larga";
let api: ReturnType<typeof installFakeApi>;

beforeEach(() => {
  api = installFakeApi();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/");
  api.users.set("acompa", {
    password: PASSWORD, role: "USER", hasLevels: true,
    profile: { ageRange: "25-30", sessionMinutes: 10, goals: [], onboardingCompleted: true, assessmentCompleted: true },
  });
});

async function login() {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Ya tengo una cuenta" }));
  fireEvent.change(screen.getByLabelText("Alias"), { target: { value: "acompa" } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: PASSWORD } });
  fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));
  await screen.findByText("Hola, acompa");
}

describe("Perfil acompañante", () => {
  it("activa el perfil, vincula con un código, ve el resumen y vuelve a entrenar", async () => {
    api.invites.set("7KQ2M-X9PTD", "abuela_rosa");
    await login();
    fireEvent.click(screen.getByRole("button", { name: "Ir a mi perfil" }));
    fireEvent.click(await screen.findByRole("button", { name: "Activar perfil acompañante" }));

    expect(await screen.findByRole("heading", { name: "Acompañar" })).toBeInTheDocument();
    expect(api.calls.some((c) => c.path === "/auth/profiles/supervisor")).toBe(true);
    expect(JSON.parse(localStorage.getItem("mentia_auth_v1")!).role).toBe("SUPERVISOR");
    expect(await screen.findByText(/Todavía no acompañás a nadie/)).toBeInTheDocument();
    // La navegación del acompañante no ofrece entrenar.
    const nav = screen.getByRole("navigation", { name: "Navegación principal" });
    expect(within(nav).queryByRole("button", { name: /Entrenar/ })).toBeNull();

    fireEvent.change(screen.getByLabelText("Código de invitación"), { target: { value: "7kq2m-x9ptd" } });
    fireEvent.click(screen.getByRole("button", { name: "Vincular" }));
    expect(await screen.findByText("Listo, ahora acompañás a abuela_rosa.")).toBeInTheDocument();
    expect(await screen.findByText("Días activos en el último mes")).toBeInTheDocument();
    expect(screen.getByText(/Logros · 1 de 2/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Dejar de acompañar" }));
    fireEvent.click(screen.getByRole("button", { name: "Sí, dejar de acompañar" }));
    expect(await screen.findByText(/Todavía no acompañás a nadie/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Volver a entrenar" }));
    expect(await screen.findByText("Hola, acompa")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("mentia_auth_v1")!).role).toBe("USER");
  });

  it("avisa si el código no sirve o si ya acompaña a esa persona", async () => {
    api.users.get("acompa")!.supervisor = true;
    api.invites.set("AAAAA-BBBBB", "abuela_rosa");
    await login();
    fireEvent.click(screen.getByRole("button", { name: "Ir a mi perfil" }));
    fireEvent.click(await screen.findByRole("button", { name: "Cambiar a acompañante" }));
    await screen.findByRole("heading", { name: "Acompañar" });
    expect(api.calls.some((c) => c.path === "/auth/profiles/supervisor")).toBe(false);

    fireEvent.change(screen.getByLabelText("Código de invitación"), { target: { value: "ZZZZZ" } });
    fireEvent.click(screen.getByRole("button", { name: "Vincular" }));
    expect(await screen.findByText("El código no es válido o ya venció.")).toBeInTheDocument();
  });

  it("al recargar en el perfil acompañante no pide datos de entrenamiento", async () => {
    await login();
    fireEvent.click(screen.getByRole("button", { name: "Ir a mi perfil" }));
    fireEvent.click(await screen.findByRole("button", { name: "Activar perfil acompañante" }));
    await screen.findByRole("heading", { name: "Acompañar" });
    api.calls.length = 0;
    document.body.innerHTML = "";
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Acompañar" })).toBeInTheDocument();
    await waitFor(() => expect(api.calls.some((c) => c.path === "/supervision/supervised")).toBe(true));
    expect(api.calls.some((c) => ["/profile", "/sessions", "/progress/summary"].includes(c.path))).toBe(false);
  });
});

describe("daysAgo", () => {
  const now = new Date(2026, 11, 15, 10);
  it("cuenta días de calendario", () => {
    expect(daysAgo(new Date(2026, 11, 15, 1).toISOString(), now)).toBe("hoy");
    expect(daysAgo(new Date(2026, 11, 14, 23).toISOString(), now)).toBe("ayer");
    expect(daysAgo(new Date(2026, 11, 10, 12).toISOString(), now)).toBe("hace 5 días");
  });
});

describe("Perfil supervisado", () => {
  beforeEach(() => {
    api.users.set("rosa", {
      password: PASSWORD, role: "SUPERVISED", hasLevels: true,
      profile: { ageRange: "41+", sessionMinutes: 10, goals: [], onboardingCompleted: true, assessmentCompleted: true },
    });
    api.supervised.set("nieta", [{ linkId: "link-a", username: "rosa", since: "2026-12-01T12:00:00Z" }]);
  });

  async function loginRosa() {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Ya tengo una cuenta" }));
    fireEvent.change(screen.getByLabelText("Alias"), { target: { value: "rosa" } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: PASSWORD } });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));
    await screen.findByText("Hola, rosa");
  }

  it("ve el inicio simplificado, sin biblioteca ni nivel, y todo más grande", async () => {
    await loginRosa();
    expect(screen.getByRole("heading", { name: "Tu meta de hoy" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Empezar mi sesión" })).toBeInTheDocument();
    expect(screen.queryByText("Tus áreas")).toBeNull();
    const nav = screen.getByRole("navigation", { name: "Navegación principal" });
    expect(within(nav).queryByRole("button", { name: /Juegos/ })).toBeNull();
    expect(screen.queryByLabelText(/^Nivel /)).toBeNull();
    expect(document.documentElement.hasAttribute("data-simple")).toBe(true);
  });

  it("invita con un código, ve quién la acompaña y puede quitarlo", async () => {
    await loginRosa();
    fireEvent.click(screen.getByRole("button", { name: "Ir a mi perfil" }));
    expect(await screen.findByText("nieta")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /acompañante/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Sumar a otra persona" }));
    expect(await screen.findByText(/^INV\d+-ABCDE$/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Quitar a nieta" }));
    fireEvent.click(screen.getByRole("button", { name: "Sí, quitar a nieta" }));
    expect(await screen.findByText("Todavía no te acompaña nadie.")).toBeInTheDocument();
    expect(api.supervised.get("nieta")).toHaveLength(0);
  });
});
