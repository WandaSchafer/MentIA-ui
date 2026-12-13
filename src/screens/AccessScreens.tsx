import React, { useRef, useState } from "react";
import { ArrowRight, Brain, Clock3, Focus, KeyRound, Layers, Moon, ShieldCheck, Sparkles, Sun } from "lucide-react";
import { APP_NAME } from "../brand";
import { BrandLogo } from "../components/BrandLogo";
import { EncouragementNote } from "../components/EncouragementNote";
import { Select } from "../components/Select";
import { useApp } from "../context/AppContext";
import { categoryName, useJourney } from "../context/JourneyContext";
import { useTheme } from "../context/ThemeContext";
import { Mascot, type MascotHandle } from "../mascot";
import { ApiError, type AgeRange } from "../services/api";
import { Button, CheckTile, Chip, IconButton, Panel, Segmented, TextField, Title } from "../ui";

const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : "Ocurrió un error inesperado. Probá de nuevo.");

/** Íconos por área. Las áreas nuevas usan el genérico. */
const areaIcons: Record<string, React.ReactNode> = {
  ATENCION: <Focus />,
  MEMORIA_TRABAJO: <Layers />,
  MEMORIA_VISUAL: <Brain />,
  MEMORIA: <Brain />,
};
const areaIcon = (code: string) => areaIcons[code] ?? <Sparkles />;

/** Marca arriba a la izquierda y cambio de tema a la derecha, para las pantallas sin menú. */
function AccessBar() {
  const { isDark, toggleTheme } = useTheme();
  return (
    <div className="access-bar">
      <span className="access-brand">
        <BrandLogo size="sm" />
        <span>{APP_NAME}</span>
      </span>
      <IconButton
        size="sm"
        label={isDark ? "Pasar a tema claro" : "Pasar a tema oscuro"}
        icon={isDark ? <Sun /> : <Moon />}
        onClick={toggleTheme}
      />
    </div>
  );
}

/**
 * Pantallas de acceso: en celular, la mascota arriba y la tarjeta abajo; desde 1000 px, dos columnas
 * con la presentación a la izquierda y la tarjeta de vidrio a la derecha.
 */
function AccessLayout({
  aside,
  children,
  mascotRef,
  withBar = true,
}: {
  aside: React.ReactNode;
  children: React.ReactNode;
  mascotRef?: React.Ref<MascotHandle>;
  withBar?: boolean;
}) {
  return (
    <div className="access-page">
      {withBar && <AccessBar />}
      <div className="access-layout">
        <div className="access-aside">
          <Mascot ref={mascotRef} className="access-mascot" />
          {aside}
        </div>
        <div className="access-main">{children}</div>
      </div>
    </div>
  );
}

export function WelcomeScreen() {
  const { setCurrentTab } = useApp();
  const areas = [
    { code: "MEMORIA", name: "Memoria", text: "Recordá secuencias, posiciones y patrones." },
    { code: "ATENCION", name: "Atención y foco", text: "Sostené la concentración y filtrá distracciones." },
    { code: "MEMORIA_TRABAJO", name: "Memoria de trabajo", text: "Retené y reordená información sobre la marcha." },
  ];
  return (
    <AccessLayout
      aside={
        <div className="access-intro">
          <Chip icon={<Clock3 />}>Sesiones cortas, a tu ritmo</Chip>
          <Title level={1}>
            Un entrenamiento para cada <mark>mente</mark>
          </Title>
          <p className="ui-subtitle">Actividades breves que se adaptan a tu desempeño, para hacer un rato cada día.</p>
          <div className="access-actions">
            <Button block trailing={<ArrowRight />} onClick={() => setCurrentTab("registro")}>
              Comenzar
            </Button>
            <Button block variant="secondary" onClick={() => setCurrentTab("ingreso")}>
              Ya tengo una cuenta
            </Button>
          </div>
        </div>
      }
    >
      <Panel as="section" aria-labelledby="areas-titulo" className="access-areas">
        <h2 id="areas-titulo" className="font-semibold">Qué vas a entrenar</h2>
        <ul>
          {areas.map((a) => (
            <li key={a.code}>
              <span className="access-area-icon" aria-hidden="true">{areaIcon(a.code)}</span>
              <span>
                <strong>{a.name}</strong>
                <span>{a.text}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="access-note">
          <ShieldCheck aria-hidden="true" />
          Solo te pedimos un alias, una contraseña y tu rango de edad. Es un entrenamiento, no un servicio de salud.
        </p>
      </Panel>
    </AccessLayout>
  );
}

const ageRanges = ["18-24", "25-30", "31-40", "41+"] as const satisfies readonly AgeRange[];

export function AuthScreen({ mode }: { mode: "registro" | "ingreso" | "recuperacion" }) {
  const { setCurrentTab } = useApp();
  const { register, login, resetPassword, busy } = useJourney();
  const mascot = useRef<MascotHandle>(null);
  const [alias, setAlias] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [age, setAge] = useState<AgeRange>("18-24");
  const [code, setCode] = useState("");
  const [issued, setIssued] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const username = alias.trim().toLowerCase();

  function fail(message: string) {
    setError(message);
    mascot.current?.sorprendido();
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^[a-z0-9_.]{3,30}$/.test(username))
      return fail("Usá un alias de 3 a 30 caracteres: letras, números, punto o guion bajo.");
    if (mode !== "ingreso" && (password.length < 10 || new TextEncoder().encode(password).length > 72))
      return fail("La contraseña debe tener al menos 10 caracteres y hasta 72 bytes.");
    if (mode !== "ingreso" && password !== repeat) return fail("Las contraseñas no coinciden.");
    try {
      if (mode === "ingreso") await login(username, password);
      else if (mode === "registro") {
        const recoveryCode = await register(username, password, age);
        if (recoveryCode) setIssued(recoveryCode);
        else await login(username, password);
      } else {
        setIssued(await resetPassword(username, code.trim(), password));
        setCode("");
      }
    } catch (err) {
      fail(errorMessage(err));
    }
  }
  async function continueAfterCode() {
    setError("");
    try {
      // Con el código guardado, se entra directo con la contraseña recién elegida.
      await login(username, password);
    } catch (err) {
      setError(errorMessage(err));
      setIssued("");
      setCurrentTab("ingreso");
    } finally {
      setPassword("");
      setRepeat("");
    }
  }

  if (issued)
    return (
      <AccessLayout
        mascotRef={mascot}
        aside={
          <div className="access-intro">
            <Title level={2}>
              Guardá tu <mark>código</mark>
            </Title>
            <p className="ui-subtitle">Es la única forma de recuperar tu cuenta: no pedimos email ni teléfono.</p>
          </div>
        }
      >
        <Panel as="section" tone="strong" className="access-card" aria-label="Código de recuperación">
          <p>
            Es tu código de recuperación. Se muestra una sola vez: guardalo en un lugar seguro. Lo vas a necesitar si
            olvidás tu contraseña.
          </p>
          <Panel tone="sunken" size="md" className="access-code">
            <KeyRound aria-hidden="true" />
            <code className="select-all">{issued}</code>
          </Panel>
          <CheckTile title="Ya guardé el código" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
          {error && (
            <p role="alert" className="access-error">
              {error}
            </p>
          )}
          <Button block trailing={<ArrowRight />} disabled={!saved || busy} onClick={continueAfterCode}>
            Continuar
          </Button>
        </Panel>
      </AccessLayout>
    );

  const copy = {
    registro: {
      title: "Crear cuenta",
      heading: (
        <>
          Empezá en <mark>un minuto</mark>
        </>
      ),
      text: "Solo pedimos un alias, una contraseña y tu rango etario. No uses tu nombre real como alias.",
      submit: "Crear cuenta",
    },
    ingreso: {
      title: "Ingresar",
      heading: (
        <>
          Qué bueno <mark>verte</mark>
        </>
      ),
      text: "Entrá con tu alias y tu contraseña para seguir donde lo dejaste.",
      submit: "Ingresar",
    },
    recuperacion: {
      title: "Recuperar acceso",
      heading: (
        <>
          Volvé a <mark>entrar</mark>
        </>
      ),
      text: "Usá el código de recuperación que guardaste al crear tu cuenta. No pedimos email ni teléfono.",
      submit: "Restablecer contraseña",
    },
  }[mode];

  return (
    <AccessLayout
      mascotRef={mascot}
      aside={
        <div className="access-intro">
          <Title level={2}>{copy.heading}</Title>
          <p className="ui-subtitle">{copy.text}</p>
        </div>
      }
    >
      <Panel as="section" tone="strong" className="access-card" aria-labelledby="acceso-titulo">
        <h1 id="acceso-titulo" className="ui-title" data-level="3">
          {copy.title}
        </h1>
        <form onSubmit={submit} className="access-form">
          <TextField
            label="Alias"
            required
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            placeholder="explorador_01"
          />
          {mode === "registro" && <Segmented label="Rango etario" options={ageRanges} value={age} onChange={setAge} />}
          {mode === "recuperacion" && (
            <TextField
              label="Código de recuperación"
              required
              autoCapitalize="characters"
              spellCheck={false}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          )}
          <TextField
            label={mode === "recuperacion" ? "Nueva contraseña" : "Contraseña"}
            required
            type="password"
            autoComplete={mode === "ingreso" ? "current-password" : "new-password"}
            minLength={mode === "ingreso" ? undefined : 10}
            hint={mode === "ingreso" ? undefined : "Al menos 10 caracteres."}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode !== "ingreso" && (
            <TextField
              label="Repetir contraseña"
              required
              type="password"
              autoComplete="new-password"
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
            />
          )}
          {error && (
            <p role="alert" className="access-error">
              {error}
            </p>
          )}
          <Button type="submit" block trailing={<ArrowRight />} disabled={busy}>
            {copy.submit}
          </Button>
          {mode === "ingreso" && (
            <Button variant="ghost" className="self-center" onClick={() => setCurrentTab("recuperacion")}>
              Olvidé mi contraseña
            </Button>
          )}
        </form>
        <nav aria-label="Opciones de acceso" className="access-switch">
          <p>
            <span>{mode === "registro" ? "¿Ya tenés una cuenta?" : "¿Todavía no tenés cuenta?"}</span>
            <Button variant="ghost" size="sm" onClick={() => setCurrentTab(mode === "registro" ? "ingreso" : "registro")}>
              {mode === "registro" ? "Ingresar" : "Crear cuenta"}
            </Button>
          </p>
          <Button variant="secondary" size="sm" onClick={() => setCurrentTab("landing")}>
            Volver
          </Button>
        </nav>
      </Panel>
    </AccessLayout>
  );
}

export function ConfigurationScreen() {
  const { minutes, goals, configure, configured, categories, busy } = useJourney();
  const { setCurrentTab } = useApp();
  const [duration, setDuration] = useState(minutes);
  const [selected, setSelected] = useState(goals.length ? goals : categories.filter((c) => c.mvp).map((c) => c.code));
  const toggle = (code: string) => setSelected((p) => (p.includes(code) ? p.filter((x) => x !== code) : [...p, code]));
  return (
    <AccessLayout
      withBar={false}
      aside={
        <div className="access-intro">
          <Title level={2}>
            Armá tu <mark>entrenamiento</mark>
          </Title>
          <p className="ui-subtitle">Elegí la duración preferida y las áreas que querés trabajar. Podés cambiarlas después.</p>
        </div>
      }
    >
      <Panel as="section" tone="strong" className="access-card" aria-labelledby="config-titulo">
        <h1 id="config-titulo" className="ui-title" data-level="3">
          Tu entrenamiento
        </h1>
        <form
          className="access-form"
          onSubmit={(e) => {
            e.preventDefault();
            configure(duration, selected);
          }}
        >
          <label className="access-select">
            <span>Duración preferida</span>
            <Select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
              {[5, 10, 15, 20, 25, 30].map((n) => (
                <option key={n} value={n}>
                  {n} minutos
                </option>
              ))}
            </Select>
          </label>
          <fieldset className="access-fieldset">
            <legend>Áreas de entrenamiento (hasta 4)</legend>
            {categories.map((c) => (
              <CheckTile
                key={c.code}
                title={c.name}
                description={c.description || undefined}
                icon={areaIcon(c.code)}
                checked={selected.includes(c.code)}
                disabled={!selected.includes(c.code) && selected.length >= 4}
                onChange={() => toggle(c.code)}
              />
            ))}
          </fieldset>
          <Button type="submit" block trailing={<ArrowRight />} disabled={!selected.length || busy}>
            Guardar y continuar
          </Button>
          {configured && (
            <Button variant="ghost" className="self-center" onClick={() => setCurrentTab("perfil")}>
              Cancelar
            </Button>
          )}
        </form>
      </Panel>
    </AccessLayout>
  );
}

export function TrainingScreen() {
  const { minutes, begin, skipAssessment, isAdmin, assessed, busy, goals, categories } = useJourney();
  const { currentTab, setCurrentTab } = useApp();
  const initial = currentTab === "evaluacion";
  const steps = [
    "Leé las instrucciones de cada actividad.",
    "Respondé a tu ritmo; podés pausar cuando quieras.",
    "Al terminar, revisá tus resultados y cómo sigue tu nivel.",
  ];
  return (
    <div className="access-page" data-inside-app>
      <div className="access-layout">
        <div className="access-aside">
          <Mascot className="access-mascot" />
          <div className="access-intro">
            <Title level={2}>
              {initial ? (
                <>
                  Tu punto de <mark>partida</mark>
                </>
              ) : (
                <>
                  Una sesión a tu <mark>medida</mark>
                </>
              )}
            </Title>
            <p className="ui-subtitle">
              {initial
                ? "La evaluación inicial establece tu punto de partida en MentIA: dos actividades breves de cada área, en el mismo nivel para todos. Los resultados describen tu desempeño dentro de la plataforma."
                : `Armamos una sesión de unos ${minutes} minutos con actividades de tus áreas, en el nivel que corresponde a tu desempeño y rotando ejercicios para que no se repitan.`}
            </p>
            {!initial && goals.length > 0 && (
              <div className="access-chips" aria-label="Áreas elegidas">
                {goals.map((g) => (
                  <Chip key={g} icon={areaIcon(g)}>
                    {categoryName(categories, g)}
                  </Chip>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="access-main">
          <Panel as="section" tone="strong" className="access-card" aria-labelledby="sesion-titulo">
            <h1 id="sesion-titulo" className="ui-title" data-level="3">
              {initial ? "Evaluación inicial" : "Preparar entrenamiento"}
            </h1>
            <ol className="access-steps">
              {steps.map((s, i) => (
                <li key={s}>
                  <span aria-hidden="true">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
            {initial && (
              <EncouragementNote text="No es un examen y no hay respuestas «malas»: si te equivocás, es normal. Solo buscamos un punto de partida para armar tus sesiones." />
            )}
            {initial && assessed && (
              <p className="text-secondary text-sm">Ya completaste la evaluación. Si la repetís, se reemplaza tu punto de partida.</p>
            )}
            <Button
              block
              trailing={<ArrowRight />}
              disabled={busy}
              onClick={() => begin(initial ? "assessment" : "training", { restart: initial && assessed })}
            >
              {!initial ? "Comenzar sesión" : assessed ? "Repetir evaluación" : "Comenzar evaluación"}
            </Button>
            {initial && !assessed && (
              <Button variant="ghost" className="self-center" onClick={() => setCurrentTab("inicio")}>
                Hacerla más tarde
              </Button>
            )}
            {initial && isAdmin && (
              <div className="access-admin">
                <Button variant="secondary" size="sm" disabled={busy} onClick={skipAssessment}>
                  Saltear (admin)
                </Button>
                <p className="text-secondary text-sm">Herramienta de debug: deja el nivel 1 en todas las áreas sin hacer la evaluación.</p>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
