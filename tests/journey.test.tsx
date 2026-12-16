import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import App from "../src/App";
import { installFakeApi } from "./fakeApi";

const PASSWORD = "una-clave-larga";
let api: ReturnType<typeof installFakeApi>;

beforeEach(() => {
  api = installFakeApi();
  sessionStorage.clear();
});

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole("button", { name }));
}
async function clickWhenReady(name: string | RegExp) {
  fireEvent.click(await screen.findByRole("button", { name }, { timeout: 4000 }));
}
function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

async function register(alias = "explorador_01") {
  render(<App />);
  click("Comenzar");
  fill("Alias", alias);
  fill("Contraseña", PASSWORD);
  fill("Repetir contraseña", PASSWORD);
  click("Crear cuenta");
  expect(await screen.findByText("7KQ2M-X9PTD-4HBWE-RC6ZN")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Continuar" })).toBeDisabled();
  fireEvent.click(screen.getByLabelText("Ya guardé el código"));
  click("Continuar");
  expect(await screen.findByRole("heading", { name: "Tu entrenamiento" })).toBeInTheDocument();
}

async function login(alias: string, password = PASSWORD) {
  render(<App />);
  click("Ya tengo una cuenta");
  fill("Alias", alias);
  fill("Contraseña", password);
  click("Ingresar");
}

/** Las actividades simuladas son "Secuencia inversa" de dos elementos iguales ("A"). */
async function playSession() {
  for (let i = 0; i < 2; i++) {
    await clickWhenReady("Comenzar actividad");
    await clickWhenReady("Elegir A");
    click("Elegir A");
    click("Confirmar respuesta");
    if (i === 0) await clickWhenReady("Siguiente actividad");
  }
  await clickWhenReady("Ver resultados");
}

describe("Recorrido contra la API", () => {
  it("renueva al reabrir una sesión usada hace más de un día sin volver a pedir contraseña", async () => {
    api.users.set("persistente", {
      password: PASSWORD, role: "USER", hasLevels: true,
      profile: { ageRange: "18-24", sessionMinutes: 10, goals: [], onboardingCompleted: true, assessmentCompleted: true },
    });
    await login("persistente");
    await screen.findByText("Hola, persistente");
    cleanup();
    const previous = JSON.parse(localStorage.getItem("mentia_auth_v1")!);
    localStorage.setItem("mentia_auth_v1", JSON.stringify({ ...previous, renewedAt: Date.now() - 2 * 864e5 }));
    sessionStorage.clear();
    render(<App />);
    await screen.findByText("Hola, persistente");
    const renewed = JSON.parse(localStorage.getItem("mentia_auth_v1")!);
    expect(renewed.token).not.toBe(previous.token);
    expect(api.calls.filter((call) => call.path === "/auth/refresh")).toHaveLength(1);
    expect(api.calls.filter((call) => call.path === "/auth/login")).toHaveLength(1);
    expect(api.calls.some((call) => call.method === "DELETE" && call.path === "/notifications/push-subscription")).toBe(false);
  });

  it("una caída de red no borra el acceso ni la preferencia de avisos y reintenta al reconectar", async () => {
    api.users.set("sin_red", {
      password: PASSWORD, role: "USER", hasLevels: true,
      profile: { ageRange: "18-24", sessionMinutes: 10, goals: [], onboardingCompleted: true, assessmentCompleted: true },
    });
    await login("sin_red");
    await screen.findByText("Hola, sin_red");
    cleanup();
    const saved = localStorage.getItem("mentia_auth_v1");
    localStorage.setItem("mentia.push.enabled.sin_red", "1");
    api.fetchMock.mockImplementationOnce(async () => { throw new TypeError("Sin conexión"); });
    render(<App />);
    await screen.findByText(/Tu sesión sigue guardada/);
    // El aviso puede pintarse antes del finally que habilita los listeners de reconexión.
    await waitFor(() => expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "false"));
    expect(localStorage.getItem("mentia_auth_v1")).toBe(saved);
    expect(localStorage.getItem("mentia.push.enabled.sin_red")).toBe("1");
    fireEvent(window, new Event("online"));
    await waitFor(() => expect(screen.queryByText(/Tu sesión sigue guardada/)).not.toBeInTheDocument());
    expect(screen.getByText("Hola, sin_red")).toBeInTheDocument();
  });
  it("registra, configura, hace la evaluación y muestra resultado, historial y logros", async () => {
    await register();
    fireEvent.click(screen.getByRole("combobox", { name: "Duración preferida" }));
    fireEvent.click(screen.getByRole("option", { name: "15 minutos" }));
    click("Guardar y continuar");
    await clickWhenReady("Comenzar evaluación");
    expect(await screen.findByRole("banner", { name: "Controles del ejercicio" })).toBeInTheDocument();
    await playSession();

    expect(await screen.findByRole("heading", { name: "Evaluación completada" })).toBeInTheDocument();
    expect(screen.getByText("2/2")).toBeInTheDocument();
    expect(screen.getByText("+25")).toBeInTheDocument();
    expect(screen.getByText(/nivel 3 ↑ 5/)).toBeInTheDocument();
    expect(screen.getByText("★ Primer paso")).toBeInTheDocument();
    expect(api.calls.filter((c) => c.path.endsWith("/attempts"))).toHaveLength(2);
    expect(api.calls.find((c) => c.method === "PUT" && c.path === "/profile")?.body).toEqual({
      sessionMinutes: 15, goals: ["ATENCION", "MEMORIA_TRABAJO", "MEMORIA_VISUAL"], onboardingCompleted: true,
    });

    click("Continuar");
    expect(await screen.findByText("Hola, explorador_01")).toBeInTheDocument();
    click("Progreso");
    click("Historial");
    await clickWhenReady(/Evaluación inicial · Completada/);
    expect(await screen.findByRole("heading", { name: "Evaluación completada" })).toBeInTheDocument();
    click("Progreso");
    click("Logros");
    expect(await screen.findByText(/Obtenido/)).toBeInTheDocument();

    click("Perfil");
    expect(screen.getByText("15 min / sesión")).toBeInTheDocument();
    click("Cerrar sesión en este dispositivo");
    expect(await screen.findByRole("button", { name: "Comenzar" })).toBeInTheDocument();
    expect(localStorage.getItem("mentia_auth_v1")).toBeNull();
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(PASSWORD);
    expect(api.calls.some((c) => c.path === "/auth/logout")).toBe(true);
  });

  it("sin evaluación el servidor pide hacerla antes de entrenar", async () => {
    await register("sin_evaluar");
    click("Guardar y continuar");
    await clickWhenReady("Hacerla más tarde");
    expect(await screen.findByText("Hola, sin_evaluar")).toBeInTheDocument();
    click("Entrenar");
    await clickWhenReady("Comenzar sesión");
    expect(await screen.findByText("Antes de entrenar necesitás completar la evaluación inicial.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Evaluación inicial" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Saltear (admin)" })).not.toBeInTheDocument();
  });

  it("solo un admin puede saltear la evaluación", async () => {
    api.users.set("admin_01", {
      password: PASSWORD, role: "ADMIN", hasLevels: false,
      profile: { ageRange: "18-24", sessionMinutes: 10, goals: ["ATENCION"], onboardingCompleted: true, assessmentCompleted: false },
    });
    await login("admin_01");
    expect(await screen.findByText("Hola, admin_01")).toBeInTheDocument();
    click("Perfil");
    click("Hacer evaluación inicial");
    await clickWhenReady("Saltear (admin)");
    expect(await screen.findByText("Hola, admin_01")).toBeInTheDocument();
    expect(api.calls.some((c) => c.path === "/assessment/skip")).toBe(true);
  });

  it("solo un admin ve el panel con los datos agregados por constancia", async () => {
    api.users.set("admin_02", {
      password: PASSWORD, role: "ADMIN", hasLevels: true,
      profile: { ageRange: "18-24", sessionMinutes: 10, goals: ["ATENCION"], onboardingCompleted: true, assessmentCompleted: true },
    });
    await login("admin_02");
    await screen.findByText("Hola, admin_02");
    click("Panel admin");
    expect(await screen.findByRole("heading", { name: "Detalle por grupo" })).toBeInTheDocument();
    expect(screen.getByText("Sesiones completadas").previousSibling).toHaveTextContent("30");
    const row = screen.getAllByRole("row", { name: /4 a 7 días/ })[0];
    expect(row).toHaveTextContent("+15 pp");
    expect(row).toHaveTextContent("+1.25");
    expect(screen.getByRole("button", { name: "Descargar CSV" })).toBeInTheDocument();
  });

  it("un usuario común no tiene acceso al panel admin", async () => {
    api.users.set("comun_01", {
      password: PASSWORD, role: "USER", hasLevels: true,
      profile: { ageRange: "18-24", sessionMinutes: 10, goals: ["ATENCION"], onboardingCompleted: true, assessmentCompleted: true },
    });
    await login("comun_01");
    await screen.findByText("Hola, comun_01");
    expect(screen.queryByRole("button", { name: "Panel admin" })).not.toBeInTheDocument();
  });

  it("desde Juegos se juega un juego solo, se prueba uno bloqueado o se mezclan todos", async () => {
    api.users.set("por_juego", {
      password: PASSWORD, role: "USER", hasLevels: true,
      profile: { ageRange: "25-30", sessionMinutes: 10, goals: ["ATENCION"], onboardingCompleted: true, assessmentCompleted: true },
    });
    await login("por_juego");
    await screen.findByText("Hola, por_juego");
    click("Juegos");
    expect(await screen.findByText("2 de 3 juegos desbloqueados")).toBeInTheDocument();
    expect(screen.getByText("Se desbloquea en el nivel 5 de Atención.")).toBeInTheDocument();
    // Filtrar por área deja solo sus juegos.
    fireEvent.click(screen.getByRole("button", { name: "Memoria de trabajo" }));
    expect(screen.queryByRole("heading", { name: "El distinto" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Todos" }));

    await clickWhenReady("Jugar Secuencia inversa");
    await clickWhenReady("Comenzar actividad");
    expect(api.calls.find((c) => c.method === "POST" && c.path === "/sessions")?.body).toEqual({ exerciseCode: "REVERSE_SEQUENCE" });
    await clickWhenReady("Salir");
    click("Abandonar sesión");
    await screen.findByText(/Entrenamiento · Abandonada/);

    click("Juegos");
    await clickWhenReady("Probar una vez Color y palabra");
    await clickWhenReady("Comenzar actividad");
    expect(api.calls.some((c) => c.method === "POST" && c.path === "/unlocks/STROOP/trial")).toBe(true);
    await clickWhenReady("Salir");
    click("Abandonar sesión");
    await screen.findByText(/Prueba de un juego · Abandonada/);

    click("Juegos");
    await clickWhenReady("Jugar en mi nivel");
    await playSession();
    expect(api.calls.filter((c) => c.method === "POST" && c.path === "/sessions").at(-1)?.body).toBeUndefined();
    // El resultado muestra el nivel de cada juego, con su área de etiqueta.
    expect(await screen.findByRole("heading", { name: "Por juego" })).toBeInTheDocument();
    expect(await screen.findByText("El distinto")).toBeInTheDocument();
    expect(screen.getByText(/nivel 3 ↑ 5/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Por área" })).toBeNull();
  });

  it("en Ranking se ve la liga, se entra al mundial y se elige dónde aparecer", async () => {
    api.users.set("rankea", {
      password: PASSWORD, role: "USER", hasLevels: true,
      profile: { ageRange: "25-30", sessionMinutes: 10, goals: ["ATENCION"], onboardingCompleted: true, assessmentCompleted: true },
    });
    await login("rankea");
    await screen.findByText("Hola, rankea");
    click("Progreso");
    click("Ranking");
    expect(await screen.findByRole("heading", { name: "Liga Tortuga" })).toBeInTheDocument();
    expect(screen.getByText("¡Subiste a la liga Tortuga!")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Posiciones de tu liga" })).toHaveTextContent("otra_persona");

    fireEvent.click(screen.getByRole("tab", { name: "Mundial" }));
    await screen.findByRole("checkbox", { name: /Ligas/ });
    await clickWhenReady("Aparecer en el ranking mundial");
    expect(await screen.findByRole("list", { name: "Posiciones del ranking mundial" })).toHaveTextContent("la_primera");
    expect(screen.getByRole("list", { name: "Tu posición" })).toHaveTextContent("7");
    expect(api.calls.find((c) => c.method === "PUT" && c.path === "/rankings/preferences")?.body).toEqual({ global: true, leagues: true });

    fireEvent.click(screen.getByRole("checkbox", { name: /Ligas/ }));
    fireEvent.click(screen.getByRole("tab", { name: "Mi liga" }));
    expect(await screen.findByRole("button", { name: "Entrar a las ligas" })).toBeInTheDocument();
  });

  it("en Grupos se crea un grupo con meta, se invita con un código nuevo y se sale", async () => {
    api.users.set("arma_grupo", {
      password: PASSWORD, role: "USER", hasLevels: true,
      profile: { ageRange: "25-30", sessionMinutes: 10, goals: ["ATENCION"], onboardingCompleted: true, assessmentCompleted: true },
    });
    await login("arma_grupo");
    await screen.findByText("Hola, arma_grupo");
    click("Progreso");
    click("Ranking");
    fireEvent.click(await screen.findByRole("tab", { name: "Grupos" }));
    expect(await screen.findByRole("heading", { name: /Todavía no estás en un grupo/ })).toBeInTheDocument();
    fill("Código del grupo", "NO-EXISTE");
    click("Entrar al grupo");
    expect(await screen.findByText("Ese código no existe o ya se cambió.")).toBeInTheDocument();

    fill("Nombre del grupo", "Los de la facu");
    fill("Meta de sesiones por semana, entre todos", "12");
    click("Crear grupo");
    expect(await screen.findByRole("heading", { name: "Los de la facu" })).toBeInTheDocument();
    expect(api.calls.find((c) => c.method === "POST" && c.path === "/groups")?.body).toEqual({ name: "Los de la facu", weeklyGoal: 12 });
    expect(await screen.findByText(/^CODIGO\d+$/)).toBeInTheDocument();
    expect(screen.getAllByText("3 de 12 sesiones entre todos").length).toBeGreaterThan(0);
    expect(screen.getByRole("list", { name: "Ranking de Los de la facu" })).toHaveTextContent("3 sesiones");

    click("Ya lo pasé");
    click("Invitar con un código nuevo");
    expect(await screen.findByText(/^NUEVO\d+$/)).toBeInTheDocument();
    click("Ya lo pasé");
    click("Salir del grupo");
    click("Sí, salir de Los de la facu");
    expect(await screen.findByRole("heading", { name: /Todavía no estás en un grupo/ })).toBeInTheDocument();
  });

  it("el supervisado no ve el ranking", async () => {
    api.users.set("sin_ranking", {
      password: PASSWORD, role: "SUPERVISED", hasLevels: true,
      profile: { ageRange: "60+", sessionMinutes: 10, goals: ["ATENCION"], onboardingCompleted: true, assessmentCompleted: true },
    });
    await login("sin_ranking");
    await clickWhenReady("Progreso");
    expect(await screen.findByRole("navigation", { name: "Secciones de progreso" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ranking" })).toBeNull();
  });

  it("abandonar una sesión la deja en el historial sin resultado", async () => {
    api.users.set("entrena", {
      password: PASSWORD, role: "USER", hasLevels: true,
      profile: { ageRange: "25-30", sessionMinutes: 10, goals: ["ATENCION"], onboardingCompleted: true, assessmentCompleted: true },
    });
    await login("entrena");
    await screen.findByText("Hola, entrena");
    click("Entrenar");
    await clickWhenReady("Comenzar sesión");
    await clickWhenReady("Salir");
    click("Abandonar sesión");
    expect(await screen.findByText(/Entrenamiento · Abandonada/)).toBeInTheDocument();
    expect(api.calls.some((c) => c.method === "POST" && /\/sessions\/.+\/abandon$/.test(c.path))).toBe(true);
  });

  it("muestra el error del servidor con credenciales inválidas", async () => {
    await login("nadie", "otra-clave-larga");
    expect(await screen.findByRole("alert")).toHaveTextContent("El nombre de usuario o la contraseña no son correctos.");
  });

  it("recupera el acceso con el código y muestra el nuevo una sola vez", async () => {
    api.users.set("olvido", {
      password: "clave-vieja-123", role: "USER", hasLevels: true,
      profile: { ageRange: "18-24", sessionMinutes: 10, goals: [], onboardingCompleted: true, assessmentCompleted: true },
    });
    render(<App />);
    click("Ya tengo una cuenta");
    click("Olvidé mi contraseña");
    fill("Alias", "olvido");
    fill("Código de recuperación", "7KQ2M-X9PTD-4HBWE-RC6ZN");
    fill("Nueva contraseña", PASSWORD);
    fill("Repetir contraseña", PASSWORD);
    click("Restablecer contraseña");
    expect(await screen.findByText("ABCDE-FGHJK-LMNPQ-RSTUV")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Ya guardé el código"));
    click("Continuar");
    expect(await screen.findByText("Hola, olvido")).toBeInTheDocument();
  });

  it("al reabrir restaura la sesión persistente, y si el token venció vuelve al ingreso", async () => {
    api.users.set("recarga", {
      password: PASSWORD, role: "USER", hasLevels: true,
      profile: { ageRange: "18-24", sessionMinutes: 20, goals: ["ATENCION"], onboardingCompleted: true, assessmentCompleted: true },
    });
    await login("recarga");
    await screen.findByText("Hola, recarga");

    // Reabrir: cerrar la pestaña borra sessionStorage pero conserva la sesión del dispositivo.
    expect(localStorage.getItem("mentia_auth_v1")).not.toBeNull();
    cleanup();
    sessionStorage.clear();
    render(<App />);
    expect(await screen.findByText("Hola, recarga")).toBeInTheDocument();

    // El token deja de valer (por ejemplo, venció): la próxima request devuelve 401.
    api.fetchMock.mockImplementationOnce(async () =>
      new Response(JSON.stringify({ status: 401, code: "UNAUTHORIZED", title: "No autenticado" }), { status: 401 }));
    click("Progreso");
    expect(await screen.findByText(/Tu sesión se cerró o venció/)).toBeInTheDocument();
    await waitFor(() => expect(localStorage.getItem("mentia_auth_v1")).toBeNull());
  });
});
