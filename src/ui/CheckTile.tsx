import React from "react";
import { Check } from "lucide-react";

export interface CheckTileProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  title: string;
  description?: string;
  icon?: React.ReactNode;
}

/** Casilla de selección grande, como tarjeta. El input es nativo (se anuncia y se usa con teclado). */
export function CheckTile({ title, description, icon, className = "", ...rest }: CheckTileProps) {
  return (
    <label className={`ui-check-tile ${className}`.trim()} data-checked={rest.checked || undefined} data-disabled={rest.disabled || undefined}>
      <input type="checkbox" {...rest} />
      {icon && <span className="ui-check-tile-icon" aria-hidden="true">{icon}</span>}
      <span className="ui-check-tile-text">
        <span className="ui-check-tile-title">{title}</span>
        {description && <span className="ui-check-tile-description">{description}</span>}
      </span>
      <span className="ui-check-tile-box" aria-hidden="true"><Check /></span>
    </label>
  );
}
