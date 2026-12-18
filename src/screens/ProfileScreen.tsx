import React, { useState } from "react";
import { Clock3, LogOut, Pencil, Sparkles } from "lucide-react";
import { InstallAppCard } from "../components/InstallApp";
import { ReminderCard } from "../components/ReminderCard";
import { useApp } from "../context/AppContext";
import { useTheme } from "../context/ThemeContext";
import { categoryName, useJourney } from "../context/JourneyContext";
import { ApiError } from "../services/api";
import { APP_NAME } from "../brand";
import { ColorSettings } from "../components/ColorSettings";
import { ProfileSwitch } from "../components/ProfileSwitch";
import { SupervisorsCard } from "../components/SupervisorsCard";
import { useGuidedExplanations, type ExplanationStyle } from "../hooks/useGuidedExplanations";
import { useSound } from "../hooks/useSound";
import { Button, Chip, Panel as UiPanel, Segmented, TextField } from "../ui";

const themes = [
  { value: "light", label: "Claro" },
  { value: "dark", label: "Oscuro" },
  { value: "system", label: "Sistema" },
] as const;

const onOff = [
  { value: "on", label: "Sí" },
  { value: "off", label: "No" },
] as const;

const explanationStyles: { value: ExplanationStyle; label: string }[] = [
  { value: "brief", label: "Breves" },
  { value: "guided", label: "Paso a paso" },
];

export const ProfileScreen: React.FC = () => {
  const { logout, minutes, assessed, goals, categories, regenerateRecoveryCode, busy, isAdmin, isSupervisor, isSupervised } = useJourney();
  const { userStats, setCurrentTab } = useApp();
  const { theme, setTheme } = useTheme();
  const { style: explanations, setStyle: setExplanations } = useGuidedExplanations();
  const sound = useSound(isSupervised);
  const [password, setPassword] = useState("");
  const [newCode, setNewCode] = useState("");
  const [codeError, setCodeError] = useState("");

  const priorities = goals.map((code) => categoryName(categories, code));
  async function regenerate(e: React.FormEvent) {
    e.preventDefault();
    setCodeError("");
    try {
      setNewCode(await regenerateRecoveryCode(password));
    } catch (err) {
      setCodeError(err instanceof ApiError ? err.message : "No pudimos generar un código nuevo.");
    } finally {
      setPassword("");
    }
  }
  return (
    <div className="screen-page">
      <header className="screen-header">
        <h1 className="ui-title" data-level="2">Perfil</h1>
      </header>
      <div className="screen-grid">
        <UiPanel as="section" tone="highlight" className="screen-section" data-wide aria-label="Tu cuenta">
          <div className="account-identity">
            <span className="account-avatar" aria-hidden="true">{userStats.name.charAt(0).toUpperCase()}</span>
            <div>
              <h2>{userStats.name}</h2>
              <p>{isSupervisor ? "Perfil acompañante" : <>{userStats.name !== userStats.username ? `${userStats.username} · ` : ""}{userStats.title}</>}</p>
            </div>
          </div>
          {!isSupervisor && <div className="progress-stats">
            <div><strong>{userStats.level}</strong><span>Nivel · {userStats.xp} XP</span></div>
            <div><strong>{userStats.streakDays}</strong><span>Días de racha</span></div>
            <div><strong>{userStats.completedActivities}</strong><span>Sesiones</span></div>
          </div>}
        </UiPanel>

        <div className="screen-column">
        <ProfileSwitch />
        {isSupervised && <SupervisorsCard />}

        {!isSupervisor && <UiPanel as="section" className="screen-section" aria-labelledby="preferencias-titulo">
          <div className="account-head">
            <div>
              <h2 id="preferencias-titulo">Preferencias de entrenamiento</h2>
              <p>Tus preferencias para las próximas sesiones.</p>
            </div>
            <Button size="sm" variant="secondary" icon={<Pencil size={16} aria-hidden="true" />} aria-label="Editar preferencias de entrenamiento"
              onClick={() => setCurrentTab("configuracion")}>
              Editar
            </Button>
          </div>
          <div className="account-rows">
            <div className="account-row">
              <span><Clock3 aria-hidden="true" />Duración elegida</span>
              <Chip>{minutes} min / sesión</Chip>
            </div>
            <div className="account-row flex-col items-start!">
              <span><Sparkles aria-hidden="true" />Áreas priorizadas · {priorities.length} activas</span>
              <div className="account-chips">
                {priorities.map((item) => <Chip key={item}>{item}</Chip>)}
              </div>
            </div>
          </div>
        </UiPanel>}

        <UiPanel as="section" className="screen-section" aria-labelledby="apariencia-titulo">
          <div className="account-head">
            <div>
              <h2 id="apariencia-titulo">Apariencia</h2>
              <p>{isSupervisor ? "Elegí el tema. «Sistema» sigue el tema de tu dispositivo."
                : "Elegí el tema y cómo querés que se expliquen los juegos. «Sistema» sigue el tema de tu dispositivo."}</p>
            </div>
          </div>
          <Segmented label="Tema" options={[...themes]} value={theme} onChange={setTheme} />
          {!isSupervisor && <>
            <Segmented label="Explicaciones de los juegos" options={explanationStyles} value={explanations} onChange={setExplanations} />
            <p className="screen-note">
              «Paso a paso» explica cada juego en pasos numerados, con letra más grande, un ejemplo que avanza cuando vos
              querés y unos segundos para prepararte antes de empezar.
            </p>
            <Segmented label="Sonidos de los juegos" options={[...onOff]} value={sound.sounds ? "on" : "off"}
              onChange={(value) => sound.setSounds(value === "on")} />
            <Segmented label="Leer en voz alta" options={[...onOff]} value={sound.voice ? "on" : "off"}
              onChange={(value) => sound.setVoice(value === "on")} />
            <p className="screen-note">
              {sound.voiceAvailable
                ? "La voz lee las explicaciones y, en algunos juegos, lo que va pasando. Usa la voz de tu dispositivo."
                : "Tu dispositivo no tiene una voz en español disponible. Los juegos muestran todo en texto igual."}
            </p>
          </>}
        </UiPanel>

        {!isSupervisor && <>
        <UiPanel as="section" className="screen-section" aria-labelledby="evaluacion-titulo">
          <div className="account-head">
            <div>
              <h2 id="evaluacion-titulo">Evaluación inicial</h2>
              <p>{assessed ? "Ya completaste tu evaluación inicial." : "Todavía no realizaste la evaluación inicial. La necesitás para empezar a entrenar."}</p>
            </div>
          </div>
          <Button variant="secondary" onClick={() => setCurrentTab("evaluacion")}>
            {assessed ? "Repetir evaluación inicial" : "Hacer evaluación inicial"}
          </Button>
        </UiPanel>

        <ReminderCard />
        </>}
        </div>

        <div className="screen-column">
        {!isSupervisor && (
        <UiPanel as="section" className="screen-section" aria-labelledby="colores-titulo">
          <div className="account-head">
            <div>
              <h2 id="colores-titulo">Colores de los juegos</h2>
              <p>Si te cuesta distinguir algunos colores, elegí una paleta segura o escondé los juegos de colores.</p>
            </div>
          </div>
          <ColorSettings />
        </UiPanel>
        )}

        <InstallAppCard />

        <UiPanel as="section" className="screen-section" aria-labelledby="acceso-titulo">
          <div className="account-head">
            <div>
              <h2 id="acceso-titulo">Código de recuperación</h2>
              <p>Si perdiste tu código, generá uno nuevo. Necesitamos tu contraseña actual.</p>
            </div>
          </div>
          {newCode ? (
            <>
              <p className="text-secondary text-sm">Tu nuevo código. Se muestra una sola vez; el anterior ya no sirve.</p>
              <code className="account-code select-all">{newCode}</code>
              <Button variant="secondary" onClick={() => setNewCode("")}>Ya lo guardé</Button>
            </>
          ) : (
            <form onSubmit={regenerate} className="flex flex-col gap-3">
              <TextField label="Contraseña actual" type="password" required autoComplete="current-password" value={password}
                onChange={(e) => setPassword(e.target.value)} error={codeError || undefined} />
              <Button type="submit" variant="secondary" disabled={busy}>Generar código nuevo</Button>
            </form>
          )}
          {isAdmin && <a href="/admin" className="flow-link">Panel de métricas de uso (página aparte)</a>}
        </UiPanel>
        </div>
      </div>

      <Button variant="secondary" block className="account-logout" icon={<LogOut size={18} aria-hidden="true" />} onClick={logout}>
        Cerrar sesión en este dispositivo
      </Button>
      <p className="account-footer">{APP_NAME} · Prototipo MVP</p>
    </div>
  );
};
