import { useId } from "react";

export interface SegmentedProps<T extends string> {
  /** Texto del grupo (se muestra como leyenda). */
  label: string;
  options: readonly T[] | { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** Selector de una opción en píldora (radios nativos: flechas para moverse, se envía con el formulario). */
export function Segmented<T extends string>({ label, options, value, onChange, className = "" }: SegmentedProps<T>) {
  const name = useId();
  const items = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  return (
    <fieldset className={`ui-segmented ${className}`.trim()}>
      <legend>{label}</legend>
      <div className="ui-segmented-track">
        {items.map((o) => (
          <label key={o.value} data-checked={o.value === value || undefined}>
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
