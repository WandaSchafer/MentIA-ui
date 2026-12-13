import React from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary: píldora cobalto, una por bloque. secondary: píldora de vidrio. ghost: solo texto en acento. */
  variant?: ButtonVariant;
  size?: "md" | "sm";
  /** Ocupa todo el ancho disponible. */
  block?: boolean;
  /** Ícono antes del texto. */
  icon?: React.ReactNode;
  /** Ícono al final, dentro de un círculo (por ejemplo, una flecha). */
  trailing?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", block = false, icon, trailing, className = "", type = "button", children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`ui-button ${className}`.trim()}
      data-variant={variant}
      data-size={size}
      data-block={block || undefined}
      data-trailing={trailing ? true : undefined}
      {...rest}
    >
      {icon}
      <span className={trailing ? "pl-2" : undefined}>{children}</span>
      {trailing && <span className="ui-button-trailing" aria-hidden="true">{trailing}</span>}
    </button>
  );
});
