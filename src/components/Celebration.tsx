import React from "react";

const COLORS = ["var(--palette-mint)", "var(--palette-sky)", "#ffffff", "var(--palette-mint-dark, #3fae84)", "#9fc0f2"];

/** Papelitos que saltan una vez desde el centro. Decorativo: los lectores de pantalla no lo anuncian. */
export function Celebration({ pieces = 22 }: { pieces?: number }) {
  return (
    <span className="celebration" aria-hidden="true">
      {Array.from({ length: pieces }, (_, i) => {
        const angle = (i / pieces) * Math.PI * 2 + (i % 3) * 0.2;
        const distance = 110 + (i % 5) * 28;
        return (
          <span key={i} style={{
            "--x": `${Math.round(Math.cos(angle) * distance)}px`,
            "--y": `${Math.round(Math.sin(angle) * distance * 0.8 - 40)}px`,
            "--r": `${(i % 2 ? 1 : -1) * (180 + i * 23)}deg`,
            "--d": `${(i % 4) * 0.04}s`,
            "--c": COLORS[i % COLORS.length],
          } as React.CSSProperties} />
        );
      })}
    </span>
  );
}
