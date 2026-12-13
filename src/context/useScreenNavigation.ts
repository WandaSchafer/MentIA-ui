import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { ScreenTab } from "../types";
import { isScreenTab, pathFor, tabForPath } from "./routes";

/**
 * Pantalla con la que arranca la app según la dirección. Un juego no se retoma desde la dirección: se vuelve a
 * Entrenar, que retoma la sesión abierta si la hay.
 */
function initialTab(): ScreenTab {
  const tab = tabForPath(window.location.pathname);
  return tab === "juego" ? "entrenar" : tab;
}

export function useScreenNavigation() {
  const [currentTab, updateTab] = useState<ScreenTab>(initialTab);
  const current = useRef<ScreenTab>(currentTab);
  const restoring = useRef(false);
  useLayoutEffect(() => {
    // El historial guarda solo la pantalla; nunca credenciales.
    window.history.replaceState({ mentiaTab: current.current }, "", pathFor(current.current) + window.location.search);
    function onPop(event: PopStateEvent) {
      if (restoring.current) { restoring.current = false; return; }
      if (current.current === "juego") {
        restoring.current = true;
        window.history.go(1);
        window.dispatchEvent(new Event("mentia:leave-session"));
        return;
      }
      const requested = event.state?.mentiaTab;
      let target: ScreenTab = isScreenTab(requested) ? requested : tabForPath(window.location.pathname);
      // Un juego terminado o abandonado no se reinicia al volver a su entrada.
      if (target === "juego") {
        target = "entrenar";
        window.history.replaceState({ mentiaTab: target }, "", pathFor(target));
      }
      current.current = target;
      updateTab(target);
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const setCurrentTab = useCallback((tab: ScreenTab) => {
    if (current.current === tab) return;
    window.history.pushState({ mentiaTab: tab }, "", pathFor(tab));
    current.current = tab;
    updateTab(tab);
  }, []);
  return { currentTab, setCurrentTab };
}
