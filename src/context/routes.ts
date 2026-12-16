import type { ScreenTab } from "../types";

/**
 * Dirección de cada pantalla. Permite abrir una pantalla desde un enlace o recargar sin volver al principio.
 * /admin queda libre para el panel de métricas de uso, que es una página aparte.
 */
export const routes: Record<ScreenTab, string> = {
  landing: "/",
  inicio: "/inicio",
  entrenar: "/entrenar",
  biblioteca: "/juegos",
  progreso: "/progreso",
  historial: "/progreso/historial",
  logros: "/progreso/logros",
  ranking: "/progreso/ranking",
  perfil: "/perfil",
  registro: "/registro",
  ingreso: "/ingreso",
  recuperacion: "/recuperar",
  configuracion: "/preferencias",
  evaluacion: "/evaluacion",
  juego: "/juego",
  resultado: "/resultado",
  admin: "/panel",
  acompanar: "/acompanar",
};

const byPath = new Map(Object.entries(routes).map(([tab, path]) => [path, tab as ScreenTab]));

export function pathFor(tab: ScreenTab): string {
  return routes[tab];
}

/** Pantalla de una dirección. Una dirección desconocida lleva a la bienvenida. */
export function tabForPath(pathname: string): ScreenTab {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return byPath.get(clean) ?? "landing";
}

export function isScreenTab(value: unknown): value is ScreenTab {
  return typeof value === "string" && value in routes;
}
