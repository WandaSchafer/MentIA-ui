import { useCallback, useState } from "react";
import { useJourney } from "../context/JourneyContext";

/** Preferencia local de cómo se explican los juegos. No es un dato de salud: es una elección de lectura. */
export type ExplanationStyle = "brief" | "guided";
const KEY = "mentia_explanations_v1";

function stored(): ExplanationStyle | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === "brief" || value === "guided" ? value : null;
  } catch {
    return null;
  }
}

/**
 * Explicaciones paso a paso: más texto, letra más grande, ejemplo sin avance automático y una cuenta regresiva
 * antes de empezar. Vienen activadas para el perfil supervisado; cualquier persona las puede cambiar en su perfil.
 */
export function useGuidedExplanations() {
  const { role } = useJourney();
  const [choice, setChoice] = useState<ExplanationStyle | null>(stored);
  const style: ExplanationStyle = choice ?? (role === "SUPERVISED" ? "guided" : "brief");
  const setStyle = useCallback((next: ExplanationStyle) => {
    setChoice(next);
    try { localStorage.setItem(KEY, next); } catch { /* sin almacenamiento: vale para esta visita */ }
  }, []);
  return { guided: style === "guided", style, setStyle };
}
