import React from "react";

export interface TitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  level?: 1 | 2 | 3;
}

/** Título con la fuente de display. El nivel define el tamaño y la etiqueta (h1, h2, h3). */
export function Title({ level = 2, className = "", ...rest }: TitleProps) {
  const Tag = `h${level}` as "h1" | "h2" | "h3";
  return <Tag className={`ui-title ${className}`.trim()} data-level={level} {...rest} />;
}
