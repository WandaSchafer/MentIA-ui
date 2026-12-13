import React from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary: píldora menta, una por bloque. secondary: píldora de vidrio. ghost: solo texto en acento. */
  variant?: ButtonVariant;
  size?: "md" | "sm";
  /** Ocupa todo el ancho disponible. */
  block?: boolean;
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", block = false, icon, className = "", type = "button", children, ...rest },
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
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
});
