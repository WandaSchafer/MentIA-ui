import React from "react";

export interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  icon?: React.ReactNode;
  /** Texto para lectores de pantalla cuando el chip solo muestra ícono y número (por ejemplo, "Racha de 12 días"). */
  label?: string;
  /** success: ícono en menta, para racha y logros. */
  tone?: "default" | "success";
}

export function Chip({ icon, label, tone = "default", className = "", children, ...rest }: ChipProps) {
  return (
    <span className={`ui-chip ${className}`.trim()} data-tone={tone} {...rest}>
      {icon && <span aria-hidden="true" className="contents">{icon}</span>}
      {label ? (
        <>
          <span aria-hidden="true">{children}</span>
          <span className="sr-only">{label}</span>
        </>
      ) : (
        children
      )}
    </span>
  );
}
