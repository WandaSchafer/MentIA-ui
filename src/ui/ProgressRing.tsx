import React from "react";

export interface ProgressRingProps {
  /** Porcentaje de 0 a 100. */
  value: number;
  /** Nombre accesible, por ejemplo "Meta del día". */
  label: string;
  size?: number;
  thickness?: number;
  tone?: "default" | "success";
  /** Contenido del centro. Si no se pasa, muestra el porcentaje. */
  children?: React.ReactNode;
  className?: string;
}

export function ProgressRing({ value, label, size = 96, thickness = 10, tone = "default", children, className = "" }: ProgressRingProps) {
  const clamped = Math.min(Math.max(Math.round(value), 0), 100);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div
      className={`ui-ring ${className}`.trim()}
      data-tone={tone}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="ui-ring-track" cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={thickness} />
        <circle
          className="ui-ring-value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped / 100)}
          style={{ "--ring-c": circumference } as React.CSSProperties}
        />
      </svg>
      <span className="ui-ring-label" aria-hidden="true">{children ?? `${clamped}%`}</span>
    </div>
  );
}
