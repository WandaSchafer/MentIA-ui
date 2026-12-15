import React, { useEffect, useRef, useState } from "react";

export interface StatProps {
  value: React.ReactNode;
  unit?: string;
  label?: string;
  size?: "md" | "lg";
  className?: string;
  /** Cuenta hacia arriba al aparecer (para números enteros de las pantallas personales, no para datos de admin). */
  animate?: boolean;
}

function reducedMotion() {
  return typeof window === "undefined" || typeof window.matchMedia !== "function" || typeof requestAnimationFrame !== "function"
    || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Cuenta de 0 al número al aparecer (y desde el valor anterior si cambia). Sin animación si se pidió reducir movimiento. */
export function useCountUp(target: number, durationMs = 700) {
  const [shown, setShown] = useState(() => (reducedMotion() ? target : 0));
  const latest = useRef(shown);
  latest.current = shown;
  useEffect(() => {
    if (reducedMotion()) { setShown(target); return; }
    const from = latest.current;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(from + (target - from) * eased));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs]);
  return shown;
}

function CountUp({ value }: { value: number }) {
  const shown = useCountUp(value);
  return <>{shown}</>;
}

/** Número grande protagonista, con unidad chica y etiqueta abajo. Con `animate`, los enteros cuentan hacia arriba al aparecer. */
export function Stat({ value, unit, label, size = "lg", className = "", animate = false }: StatProps) {
  const animated = animate && typeof value === "number" && Number.isInteger(value);
  return (
    <div className={`ui-stat ${className}`.trim()} data-size={size}>
      <span className="ui-stat-value">
        {animated ? <CountUp value={value as number} /> : value}
        {unit && <span className="ui-stat-unit">{unit}</span>}
      </span>
      {label && <span className="ui-stat-label">{label}</span>}
    </div>
  );
}
