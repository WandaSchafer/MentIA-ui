import React from "react";
import { Play } from "lucide-react";

export interface ActionRowProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "title"> {
  title: string;
  /** Etiquetas cortas debajo del título (duración, área, momento). */
  meta?: string[];
  /** Ícono del círculo final. Por defecto, play. */
  actionIcon?: React.ReactNode;
  tone?: "glass" | "inverse";
}

/** Fila tocable con título, etiquetas y un botón redondo al final (lista de juegos o sesiones). */
export function ActionRow({ title, meta = [], actionIcon, tone = "glass", className = "", type = "button", ...rest }: ActionRowProps) {
  return (
    <button type={type} className={`ui-row ${className}`.trim()} data-tone={tone} {...rest}>
      <span className="ui-row-body">
        <span className="ui-row-title">{title}</span>
        {meta.length > 0 && (
          <span className="ui-row-meta">
            {meta.map((item) => <span key={item}>{item}</span>)}
          </span>
        )}
      </span>
      <span className="ui-row-action" aria-hidden="true">{actionIcon ?? <Play />}</span>
    </button>
  );
}
