import React from "react";

export interface PanelProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * glass: vidrio. strong: vidrio más opaco. sunken: bloque hundido dentro de otro panel.
   * highlight: tarjeta destacada en cobalto. inverse: hoja que contrasta con el fondo.
   */
  tone?: "glass" | "strong" | "sunken" | "highlight" | "inverse";
  /** lg: panel grande. md: tarjeta mediana, o casilla si es sunken. */
  size?: "lg" | "md";
  as?: "div" | "section" | "article" | "aside" | "li";
}

export function Panel({ tone = "glass", size = "lg", as: Tag = "div", className = "", ...rest }: PanelProps) {
  return <Tag className={`ui-panel ${className}`.trim()} data-tone={tone} data-size={size} {...rest} />;
}
