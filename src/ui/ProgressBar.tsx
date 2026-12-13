export interface ProgressBarProps {
  value: number;
  max?: number;
  /** default: sea foam. strong: menta, para lo que cuesta más. xp: degradé de sea foam a menta. */
  tone?: "default" | "strong" | "xp";
  /** Nombre accesible de la barra. */
  label: string;
  /** Texto que se lee en lugar del porcentaje, por ejemplo "140 de 300 XP". */
  valueText?: string;
  className?: string;
}

export function ProgressBar({ value, max = 100, tone = "default", label, valueText, className = "" }: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = (clamped / safeMax) * 100;
  return (
    <div
      className={`ui-progress ${className}`.trim()}
      data-tone={tone}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clamped}
      aria-valuetext={valueText}
    >
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}
