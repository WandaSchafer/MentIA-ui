import React from "react";

export interface StatProps {
  value: React.ReactNode;
  unit?: string;
  label?: string;
  size?: "md" | "lg";
  className?: string;
}

/** Número grande protagonista, con unidad chica y etiqueta abajo. */
export function Stat({ value, unit, label, size = "lg", className = "" }: StatProps) {
  return (
    <div className={`ui-stat ${className}`.trim()} data-size={size}>
      <span className="ui-stat-value">
        {value}
        {unit && <span className="ui-stat-unit">{unit}</span>}
      </span>
      {label && <span className="ui-stat-label">{label}</span>}
    </div>
  );
}
