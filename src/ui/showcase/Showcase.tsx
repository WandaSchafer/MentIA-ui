import { useEffect, useRef, useState } from "react";
import { Mascot, type MascotHandle } from "../../mascot";
import { ArrowUpRight, Bell, Flame, Moon, Settings, Sun, Zap, ChevronRight } from "lucide-react";
import { APP_NAME } from "../../brand";
import { ActionRow, AppBackground, Button, CheckTile, Chip, IconButton, Panel, ProgressBar, ProgressRing, Segmented, Stat, Tabs, TextField, Title } from "..";

type Theme = "dark" | "light";

const swatches = [
  ["Fondo", "--surface-canvas"],
  ["Superficie", "--surface-raised"],
  ["Hoja", "--surface-inverse"],
  ["Texto", "--text-primary"],
  ["Texto secundario", "--text-secondary"],
  ["Acción (cobalto)", "--action"],
  ["Acción hover", "--action-hover"],
  ["Progreso", "--progress"],
  ["Logros (menta)", "--success"],
  ["Error", "--danger"],
] as const;

export function Showcase() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [area, setArea] = useState<"todas" | "memoria" | "atencion" | "trabajo">("todas");
  const [alias, setAlias] = useState("");
  const mascot = useRef<MascotHandle>(null);
  const [age, setAge] = useState<"18-24" | "25-30" | "31-40" | "41+">("18-24");
  const [focus, setFocus] = useState(true);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <main className="min-h-dvh px-5 py-8 text-primary">
      <AppBackground />
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Title level={1}>Sistema de <mark>diseño</mark></Title>
            <p className="ui-subtitle mt-2">Componentes base de {APP_NAME}, a partir de las referencias. Página solo para revisar.</p>
          </div>
          <IconButton label={theme === "dark" ? "Pasar a tema claro" : "Pasar a tema oscuro"} icon={theme === "dark" ? <Sun /> : <Moon />} onClick={() => setTheme(theme === "dark" ? "light" : "dark")} />
        </header>

        {/* Ejemplo de composición tipo Inicio, con piezas de las referencias. */}
        <section aria-labelledby="ejemplo" className="grid grid-cols-1 gap-5 lg:grid-cols-[1.1fr_1fr]">
          <div className="flex min-w-0 flex-col gap-5">
            <div className="flex items-center justify-between">
              <h2 id="ejemplo" className="ui-title" data-level="2">Hola, Wanda</h2>
              <div className="flex gap-2">
                <IconButton label="Avisos" icon={<Bell />} />
                <IconButton label="Ajustes" icon={<Settings />} />
              </div>
            </div>
            <Tabs label="Área" value={area} onChange={setArea} options={[{ value: "todas", label: "Todas" }, { value: "memoria", label: "Memoria" }, { value: "atencion", label: "Atención" }, { value: "trabajo", label: "Memoria de trabajo" }]} />
            <Panel tone="highlight" className="flex items-end justify-between gap-4">
              <div className="flex flex-col gap-6">
                <p className="text-secondary">Meta del día</p>
                <Stat value="2" unit="/3" label="sesiones hechas" />
              </div>
              <ProgressRing value={66} label="Meta del día" size={104} tone="success" />
            </Panel>
            <div className="grid grid-cols-2 gap-4">
              <Panel size="md" className="flex flex-col gap-4">
                <Chip icon={<Flame />} tone="success" label="Racha de 12 días">12 días</Chip>
                <Stat size="md" value="8" label="Nivel" />
                <ProgressBar tone="xp" label="XP del nivel 8" value={160} max={300} valueText="160 de 300 XP" />
              </Panel>
              <Panel size="md" tone="inverse" className="flex flex-col justify-between gap-4">
                <p className="font-semibold">Tu evolución</p>
                <Stat size="md" value="+12" unit="%" />
                <p className="text-sm text-secondary">vs. tu semana anterior</p>
              </Panel>
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <h3 className="ui-title" data-level="3">Para hoy</h3>
            <ActionRow title="Secuencia inversa" meta={["Memoria de trabajo", "3 min"]} />
            <ActionRow title="Color y palabra" meta={["Atención", "2 min"]} />
            <ActionRow title="Cuadrícula" meta={["Memoria", "3 min"]} tone="inverse" />
            <div className="mt-2 grid grid-cols-2 gap-3">
              <Button variant="secondary" block>Ver juegos</Button>
              <Button block icon={<Zap aria-hidden="true" />}>Entrenar</Button>
            </div>
            <Button variant="secondary" block trailing={<ArrowUpRight />}>Ingresar</Button>
            <Button block trailing={<ChevronRight />}>Crear cuenta</Button>
          </div>
        </section>

        <Panel as="section" aria-labelledby="mascota" className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
          <Mascot ref={mascot} width="12rem" className="shrink-0" />
          <div className="flex min-w-0 flex-col gap-3">
            <h2 id="mascota" className="font-semibold">Mascota</h2>
            <p className="text-secondary">Las mismas reacciones de la landing. Sola parpadea, sigue el puntero con la mirada y se duerme si nadie toca nada. Tocarla la hace saludar.</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => mascot.current?.feliz()}>Feliz</Button>
              <Button size="sm" variant="secondary" onClick={() => mascot.current?.saludar()}>Saludar</Button>
              <Button size="sm" variant="secondary" onClick={() => mascot.current?.sorprendido()}>Sorprendido</Button>
              <Button size="sm" variant="secondary" onClick={() => mascot.current?.triste()}>Triste</Button>
              <Button size="sm" variant="secondary" onClick={() => mascot.current?.dormir()}>Dormir</Button>
            </div>
          </div>
        </Panel>

        <Panel as="section" aria-labelledby="colores">
          <Title level={3} id="colores" className="mb-4">Colores</Title>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {swatches.map(([name, token]) => (
              <li key={token} className="flex items-center gap-3">
                <span className="h-10 w-10 shrink-0 rounded-full border border-white/20" style={{ background: `var(${token})` }} />
                <span className="text-sm">{name}<br /><code className="text-secondary text-xs">{token}</code></span>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="grid gap-5 md:grid-cols-2">
          <Panel as="section" aria-labelledby="formularios">
            <Title level={3} id="formularios" className="mb-4">Formularios</Title>
            <div className="flex flex-col gap-4">
              <TextField label="Usuario" placeholder="tu_alias" value={alias} onChange={(e) => setAlias(e.target.value)} hint="No uses tu nombre real." />
              <TextField label="Contraseña" type="password" defaultValue="123" error="Tiene que tener al menos 10 caracteres." />
              <Segmented label="Rango etario" options={["18-24", "25-30", "31-40", "41+"] as const} value={age} onChange={setAge} />
              <CheckTile title="Atención" description="Sostené el foco." icon={<Zap />} checked={focus} onChange={(e) => setFocus(e.target.checked)} />
            </div>
          </Panel>
          <Panel as="section" aria-labelledby="botones">
            <Title level={3} id="botones" className="mb-4">Botones y anillos</Title>
            <div className="flex flex-wrap items-center gap-3">
              <IconButton label="Entrenar" icon={<Zap />} variant="action" size="lg" />
              <IconButton label="Avisos" icon={<Bell />} />
              <IconButton label="Ajustes" icon={<Settings />} size="sm" />
              <Button variant="ghost">Saltear por ahora</Button>
              <Button disabled>Deshabilitado</Button>
            </div>
            <div className="mt-5 flex items-center gap-5">
              <ProgressRing value={50} label="Progreso de la sesión" size={88} />
              <ProgressRing value={80} label="Aciertos" size={88} tone="success" />
              <div className="flex-1"><ProgressBar label="Aciertos en memoria" value={78} /></div>
            </div>
          </Panel>
        </div>
      </div>
    </main>
  );
}
