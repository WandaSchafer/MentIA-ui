import { type CSSProperties, forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { Minti, type MintiMode } from "./engine";
import baseImage from "./minti-base.webp";

/** Reacciones que se le pueden pedir a la mascota desde una pantalla. */
export interface MascotHandle {
  feliz(): void;
  saludar(): void;
  triste(): void;
  sorprendido(): void;
  dormir(): void;
  despertar(): void;
  mirar(el: Element | null): void;
  empezarJuego(): void;
}

/** Reacción que hace una sola vez al aparecer. */
export type MascotGreeting = "saludar" | "feliz" | "sorprendido" | "triste" | "ninguna";

export interface MascotProps {
  /** Ancho máximo (cualquier medida CSS). Por defecto 18rem. */
  width?: string;
  mode?: MintiMode;
  /** La mirada sigue al puntero. */
  follow?: boolean;
  /** Reacción al aparecer. Por defecto saluda. */
  greeting?: MascotGreeting;
  className?: string;
}

/**
 * Minti, el pulpito. Es decorativo (aria-hidden): lo que dice la pantalla nunca depende de él.
 * Con "prefers-reduced-motion" no salta ni se mueve, solo cambia de cara.
 */
export const Mascot = forwardRef<MascotHandle, MascotProps>(function Mascot(
  { width, mode = "tranquilo", follow = true, greeting = "saludar", className },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mintiRef = useRef<Minti | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const minti = new Minti(host, { imagen: baseImage, modo: mode, seguir: follow });
    mintiRef.current = minti;
    if (greeting !== "ninguna") minti[greeting]();
    return () => {
      minti.destruir();
      mintiRef.current = null;
    };
    // La reacción inicial es solo al montar (greeting no está en las dependencias a propósito).
  }, [mode, follow]);

  useImperativeHandle(
    ref,
    () => ({
      feliz: () => mintiRef.current?.feliz(),
      saludar: () => mintiRef.current?.saludar(),
      triste: () => mintiRef.current?.triste(),
      sorprendido: () => mintiRef.current?.sorprendido(),
      dormir: () => mintiRef.current?.dormir(),
      despertar: () => mintiRef.current?.despertar(),
      mirar: (el) => mintiRef.current?.mirar(el),
      empezarJuego: () => mintiRef.current?.empezarJuego(),
    }),
    [],
  );

  return (
    <div
      ref={hostRef}
      className={["mascot", className].filter(Boolean).join(" ")}
      aria-hidden="true"
      style={width ? ({ "--minti-ancho": width } as CSSProperties) : undefined}
    />
  );
});
