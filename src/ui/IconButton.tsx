import React from "react";

export interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  /** Nombre accesible: el botón solo muestra un ícono. */
  label: string;
  icon: React.ReactNode;
  /** glass: vidrio. action: cobalto. */
  variant?: "glass" | "action";
  size?: "sm" | "md" | "lg";
}

/** Botón redondo con un ícono, como los de las referencias. */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, variant = "glass", size = "md", className = "", type = "button", title, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={title ?? label}
      className={`ui-icon-button ${className}`.trim()}
      data-variant={variant}
      data-size={size}
      {...rest}
    >
      <span aria-hidden="true" className="contents">{icon}</span>
    </button>
  );
});
