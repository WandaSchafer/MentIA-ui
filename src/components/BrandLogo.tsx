import React from "react";
import { APP_NAME } from "../brand";

/**
 * Logo provisorio (cuatro cuadraditos, como en la web de presentación) hasta que esté la marca nueva.
 * Toma los colores del tema.
 */
export const BrandLogo: React.FC<{
  className?: string;
  size?: "sm" | "md" | "lg";
}> = ({ className = "", size = "md" }) => (
  <svg
    role="img"
    aria-label={APP_NAME}
    viewBox="0 0 40 40"
    className={`${{ sm: "w-8 h-8", md: "w-10 h-10", lg: "w-24 h-24" }[size]} ${className}`}
  >
    <rect x="3" y="3" width="15" height="15" rx="5" fill="var(--action)" />
    <rect x="22" y="3" width="15" height="15" rx="5" fill="var(--action)" opacity="0.55" />
    <rect x="3" y="22" width="15" height="15" rx="5" fill="var(--action)" opacity="0.55" />
    <rect x="22" y="22" width="15" height="15" rx="5" fill="var(--action)" />
  </svg>
);
