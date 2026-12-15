import React, { useEffect, useState } from "react";
import { Check, Palette } from "lucide-react";
import { useJourney } from "../context/JourneyContext";
import { ApiError, mentiaApi, type ColorPalette } from "../services/api";
import { CheckTile } from "../ui";

const palettes: { value: ColorPalette; label: string; description: string }[] = [
  { value: "DEFAULT", label: "Colores habituales", description: "La paleta de siempre." },
  { value: "RED_GREEN_SAFE", label: "Sin rojo y verde juntos", description: "Para quien confunde rojos y verdes." },
  { value: "BLUE_YELLOW_SAFE", label: "Sin azul y amarillo juntos", description: "Para quien confunde azules y amarillos." },
  { value: "HIGH_CONTRAST", label: "Alto contraste", description: "Colores bien distintos y más oscuros o claros." },
];

/**
 * Colores de los juegos (E2-13): paleta segura o esconder los juegos que dependen de distinguir colores.
 * Se guarda en el perfil del servidor, que arma las sesiones con variantes aptas. Es una preferencia, no un dato de salud.
 */
export function ColorSettings() {
  const { token } = useJourney();
  const [palette, setPalette] = useState<ColorPalette | null>(null);
  const [hide, setHide] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    let active = true;
    mentiaApi.profile(token)
      .then((p) => { if (active) { setPalette(p.colorPalette ?? "DEFAULT"); setHide(!!p.hideColorGames); } })
      .catch(() => active && setError("No pudimos cargar tus colores."));
    return () => { active = false; };
  }, [token]);

  async function save(next: { colorPalette?: ColorPalette; hideColorGames?: boolean }) {
    if (!token) return;
    const previous = { palette, hide };
    if (next.colorPalette) setPalette(next.colorPalette);
    if (next.hideColorGames !== undefined) setHide(next.hideColorGames);
    setSaving(true);
    setStatus("");
    setError("");
    try {
      await mentiaApi.updateProfile(token, next);
      setStatus("Guardado. Se aplica desde tu próxima sesión.");
    } catch (failure) {
      setPalette(previous.palette);
      setHide(previous.hide);
      setError(failure instanceof ApiError ? failure.message : "No pudimos guardar el cambio. Probá de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="color-settings">
      <fieldset className="color-options" disabled={palette == null || saving}>
        <legend>Colores de los juegos</legend>
        {palettes.map((option) => (
          <label key={option.value} className="color-option" data-checked={palette === option.value || undefined}>
            <input type="radio" name="color-palette" value={option.value} checked={palette === option.value}
              onChange={() => save({ colorPalette: option.value })} />
            <span className="color-option-icon" aria-hidden="true"><Palette /></span>
            <span className="color-option-text">
              <strong>{option.label}</strong>
              <span>{option.description}</span>
            </span>
            <span className="color-option-check" aria-hidden="true"><Check /></span>
          </label>
        ))}
      </fieldset>
      <CheckTile title="Esconder los juegos de colores" checked={hide} disabled={palette == null || saving}
        description="No vas a ver juegos en los que haya que distinguir colores, como Color y palabra."
        onChange={(e) => save({ hideColorGames: e.target.checked })} />
      {status && <p role="status" className="screen-note">{status}</p>}
      {error && <p role="alert" className="account-logout text-sm">{error}</p>}
    </div>
  );
}
