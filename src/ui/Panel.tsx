import React from "react";

export interface PanelProps extends React.HTMLAttributes<HTMLElement> {
  /** glass: vidrio esmerilado. strong: vidrio más opaco. sunken: bloque hundido dentro de otro panel. */
  tone?: "glass" | "strong" | "sunken";
  /** lg: panel grande (28 px). md: tarjeta mediana (18 px) o casilla si es sunken. */
  size?: "lg" | "md";
  as?: "div" | "section" | "article" | "aside" | "li";
}

export function Panel({ tone = "glass", size = "lg", as: Tag = "div", className = "", ...rest }: PanelProps) {
  return <Tag className={`ui-panel ${className}`.trim()} data-tone={tone} data-size={size} {...rest} />;
}
