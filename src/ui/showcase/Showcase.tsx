import { useEffect, useState } from "react";
import { Flame, Zap, ArrowRight } from "lucide-react";
import { APP_NAME } from "../../brand";
import { AppBackground, Button, Chip, Panel, ProgressBar, Tabs, TextField, Title } from "..";

type Palette = "azul" | "marino";
type Theme = "dark" | "light";

const swatches = [
  ["Fondo", "--surface-canvas"],
  ["Superficie", "--surface-raised"],
  ["Borde", "--border-strong"],
  ["Texto", "--text-primary"],
  ["Texto secundario", "--text-secondary"],
  ["Progreso", "--progress"],
  ["Acento", "--action"],
  ["Acento hover", "--action-hover"],
  ["Error", "--danger"],
] as const;

export function Showcase() {
  const [palette, setPalette] = useState<Palette>("azul");
  const [theme, setTheme] = useState<Theme>("dark");
  const [tab, setTab] = useState<"semana" | "mes" | "total">("semana");
  const [alias, setAlias] = useState("");

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    if (palette === "marino") root.dataset.palette = "marino";
    else delete root.dataset.palette;
  }, [palette, theme]);

  return (
    <main className="min-h-dvh px-5 py-10 text-primary">
      <AppBackground />
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <header className="flex flex-col gap-3">
          <Title level={1}>Sistema de diseño</Title>
          <p className="ui-subtitle">Tokens y componentes base de {APP_NAME}. Esta página es solo para revisar.</p>
          <div className="flex flex-wrap gap-3">
            <Tabs label="Paleta" value={palette} onChange={setPalette} options={[{ value: "azul", label: "Azul noche" }, { value: "marino", label: "Azul marino" }]} />
            <Tabs label="Tema" value={theme} onChange={setTheme} options={[{ value: "dark", label: "Oscuro" }, { value: "light", label: "Claro (provisorio)" }]} />
          </div>
        </header>

        <Panel as="section" aria-labelledby="colores">
          <Title level={3} id="colores" className="mb-4">Colores</Title>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {swatches.map(([name, token]) => (
              <li key={token} className="flex items-center gap-3">
                <span className="h-10 w-10 shrink-0 rounded-cell border border-white/15" style={{ background: `var(${token})` }} />
                <span className="text-sm">
                  {name}
                  <br />
                  <code className="text-secondary">{token}</code>
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel as="section" aria-labelledby="tipografia">
          <Title level={3} id="tipografia" className="mb-4">Tipografía</Title>
          <Title level={1}>Entrená tu mente</Title>
          <Title level={2} className="mt-2">Tres áreas, muchos juegos</Title>
          <p className="mt-3">Texto base en Onest a 17 px. Frases cortas, con voseo y verbos concretos.</p>
          <p className="ui-subtitle mt-1">Bajada en texto secundario.</p>
        </Panel>

        <div className="grid gap-6 md:grid-cols-2">
          <Panel as="section" aria-labelledby="botones">
            <Title level={3} id="botones" className="mb-4">Botones</Title>
            <div className="flex flex-col gap-3">
              <Button block icon={<ArrowRight aria-hidden="true" />}>Empezar a entrenar</Button>
              <Button block variant="secondary">Ver mi progreso</Button>
              <Button variant="ghost">Saltear por ahora</Button>
              <Button block disabled>Deshabilitado</Button>
            </div>
          </Panel>

          <Panel as="section" aria-labelledby="chips">
            <Title level={3} id="chips" className="mb-4">Chips y progreso</Title>
            <div className="flex flex-wrap gap-2">
              <Chip icon={<Flame />} label="Racha de 12 días">12</Chip>
              <Chip icon={<Zap />} label="Nivel 8">Nivel 8</Chip>
            </div>
            <div className="mt-5 flex flex-col gap-4">
              <div>
                <p className="mb-2 text-sm text-secondary">Te faltan 140 XP para el nivel 9</p>
                <ProgressBar tone="xp" label="XP del nivel 8" value={160} max={300} valueText="160 de 300 XP" />
              </div>
              <div>
                <p className="mb-2 text-sm text-secondary">Memoria</p>
                <ProgressBar label="Aciertos en memoria" value={78} />
              </div>
              <div>
                <p className="mb-2 text-sm text-secondary">Memoria de trabajo (te cuesta más)</p>
                <ProgressBar tone="strong" label="Aciertos en memoria de trabajo" value={44} />
              </div>
            </div>
          </Panel>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Panel as="section" aria-labelledby="formularios">
            <Title level={3} id="formularios" className="mb-4">Formularios</Title>
            <div className="flex flex-col gap-4">
              <TextField label="Usuario" placeholder="tu_alias" value={alias} onChange={(e) => setAlias(e.target.value)} hint="No uses tu nombre real." />
              <TextField label="Contraseña" type="password" defaultValue="123" error="Tiene que tener al menos 8 caracteres." />
            </div>
          </Panel>

          <Panel as="section" aria-labelledby="paneles">
            <Title level={3} id="paneles" className="mb-4">Paneles y pestañas</Title>
            <Tabs label="Período" value={tab} onChange={setTab} options={[{ value: "semana", label: "Semana" }, { value: "mes", label: "Mes" }, { value: "total", label: "Total" }]} />
            <div className="mt-4 grid grid-cols-3 gap-2">
              {["5 sesiones", "11 min", "Nivel 6"].map((text) => (
                <Panel key={text} tone="sunken" size="md" className="text-center text-sm font-semibold">{text}</Panel>
              ))}
            </div>
            <Panel tone="strong" size="md" className="mt-4">
              <p className="text-sm">Tarjeta mediana de vidrio más opaco.</p>
            </Panel>
          </Panel>
        </div>
      </div>
    </main>
  );
}
