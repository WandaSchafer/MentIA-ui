import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, LogOut, RotateCcw } from "lucide-react";
import { ApiError, apiRequest, mentiaApi } from "../services/api";
import { AdminPushTest } from "../components/AdminPushTest";
import { Select } from "../components/Select";
import { APP_NAME } from "../brand";
import { Button, Panel, Tabs, TextField, Title } from "../ui";

interface Report {
  from: string;
  to: string;
  participants: number;
  activity: { day: string; active: number; started: number; completed: number; abandoned: number }[];
  cohorts: { bucket: number; participants: number; comparable: number; improved: number; meanChange: number | null }[];
  exercises: { code: string; name: string; category: string; attempts: number; players?: number; avgLevel?: number; accuracy: number; medianMs: number }[];
  options: { code: string; name: string; category: string; categoryName: string }[];
  // Opcionales: una API más vieja no los manda y el panel sigue funcionando sin esas secciones.
  overview?: { registered: number; newUsers: number; assessed: number; trained: number; reminderUsers: number; medianSessionSeconds: number | null };
  signups?: { day: string; users: number }[];
  hours?: { hour: number; started: number; completed: number }[];
  ageRanges?: { ageRange: string; users: number; active: number }[];
  levels?: { category: string; level: number; users: number }[];
  retention?: { d1Eligible: number; d1Returned: number; d7Eligible: number; d7Returned: number };
}

/** Barras simples: el alto es proporcional al máximo, y cada barra tiene su valor en el título para quien pase el mouse. */
function Bars({ items }: { items: { key: string; value: number; title: string }[] }) {
  const max = Math.max(1, ...items.map(item => item.value));
  return <div className="admin-bars" aria-hidden="true">
    {items.map(item => <div key={item.key} title={item.title}>
      <span data-empty={item.value ? undefined : true} style={{ height: item.value ? `${item.value / max * 100}%` : undefined }} />
    </div>)}
  </div>;
}

/** Casilla con un número protagonista, su nombre arriba y una nota abajo. */
function Kpi({ label, value, note, level = 3 }: { label: string; value: string; note: string; level?: 2 | 3 }) {
  const Heading = `h${level}` as "h2" | "h3";
  return <div className="admin-kpi">
    <Heading>{label}</Heading>
    <strong>{value}</strong>
    <p>{note}</p>
  </div>;
}

const duration = (seconds: number | null | undefined) => {
  if (seconds == null) return "—";
  const minutes = Math.floor(seconds / 60);
  return minutes ? `${minutes} min ${Math.round(seconds % 60)} s` : `${Math.round(seconds)} s`;
};

const number = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });
const signed = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2, signDisplay: "exceptZero" });
const cohortName = (bucket: number) => bucket === 1 ? "1 día" : bucket === 2 ? "2 a 3 días" : "4 días o más";
const percent = (part: number, total: number) => total ? `${number.format(100 * part / total)} %` : "—";
const date = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-AR", { timeZone: "UTC", day: "2-digit", month: "2-digit" });
const periods = ["7", "30", "90"] as const;

export function AdminMetricsScreen() {
  const [token, setToken] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [days, setDays] = useState("30");
  const [category, setCategory] = useState("");
  const [exercise, setExercise] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [options, setOptions] = useState<Report["options"]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ days, category, exercise });
    setReport(null);
    setError("");
    apiRequest<Report>(`/admin/metrics?${query}`, { signal: controller.signal }, token)
      .then(data => {
        if (controller.signal.aborted) return;
        setOptions(data.options);
        setReport(data);
      })
      .catch((failure: unknown) => {
        if (controller.signal.aborted) return;
        if (failure instanceof ApiError && [401, 403].includes(failure.status)) setToken("");
        setError(failure instanceof ApiError ? failure.message : "No se pudo conectar con MentIA-api.");
      });
    return () => controller.abort();
  }, [token, days, category, exercise, revision]);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const session = await mentiaApi.login(username.trim().toLowerCase(), password);
      if (session.role !== "ADMIN") {
        await mentiaApi.logout(session.accessToken).catch(() => {});
        setError("El panel requiere una cuenta con rol ADMIN.");
        return;
      }
      setToken(session.accessToken);
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "No se pudo conectar con MentIA-api.");
    } finally {
      setPassword("");
      setBusy(false);
    }
  }

  const totals = report?.activity.reduce((sum, day) => ({
    started: sum.started + day.started,
    completed: sum.completed + day.completed,
    abandoned: sum.abandoned + day.abandoned,
  }), { started: 0, completed: 0, abandoned: 0 });
  const comparable = report?.cohorts.reduce((sum, row) => sum + row.comparable, 0) ?? 0;
  const improved = report?.cohorts.reduce((sum, row) => sum + row.improved, 0) ?? 0;
  const practiced = report?.cohorts.reduce((sum, row) => sum + row.participants, 0) ?? 0;
  const returning = report?.cohorts.filter(row => row.bucket > 1).reduce((sum, row) => sum + row.participants, 0) ?? 0;
  const maxChange = Math.max(1, ...report?.cohorts.map(row => Math.abs(row.meanChange ?? 0)) ?? []);
  const categories = [...new Map(options.map(row => [row.category, row.categoryName]))];
  const timeline = report ? Array.from({ length: Number(days) }, (_, index) => {
    const day = new Date(`${report.from}T12:00:00Z`);
    day.setUTCDate(day.getUTCDate() + index);
    const iso = day.toISOString().slice(0, 10);
    return { day: iso, completed: report.activity.find(row => row.day === iso)?.completed ?? 0 };
  }) : [];
  const signupTimeline = report ? timeline.map(row => ({ day: row.day, users: report.signups?.find(s => s.day === row.day)?.users ?? 0 })) : [];
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, ...(report?.hours?.find(row => row.hour === hour) ?? { started: 0, completed: 0 }) }));
  const peakHour = hourly.reduce((best, row) => row.started > best.started ? row : best, hourly[0]);
  const categoryNames = new Map(categories);
  const levelsByCategory = [...new Set(report?.levels?.map(row => row.category) ?? [])].map(code => {
    const rows = report!.levels!.filter(row => row.category === code);
    const top = Math.max(10, ...rows.map(row => row.level));
    return { code, name: categoryNames.get(code) ?? code, counts: Array.from({ length: top }, (_, i) => rows.find(row => row.level === i + 1)?.users ?? 0) };
  });

  function signOut() {
    const previous = token;
    setToken("");
    setReport(null);
    setOptions([]);
    setCategory("");
    setExercise("");
    setError("");
    void mentiaApi.logout(previous).catch(() => {});
  }

  return <main className="screen-page admin-page">
      <header className="admin-header">
        <div className="screen-header">
          <p className="admin-eyebrow">{APP_NAME} · Administración</p>
          <Title level={1}>Constancia y progreso</Title>
        </div>
        <div className="admin-header-actions">
          <a href="/" className="ui-button" data-variant="secondary" data-size="sm"><ArrowLeft aria-hidden="true" size={16} /><span>Volver a {APP_NAME}</span></a>
          {token && <Button variant="ghost" size="sm" icon={<LogOut aria-hidden="true" size={16} />} onClick={signOut}>Cerrar sesión</Button>}
        </div>
      </header>
      {error && <Panel size="md" className="admin-error" role="alert">
        <span>{error}</span>
        {token && <Button variant="secondary" size="sm" icon={<RotateCcw aria-hidden="true" size={16} />} onClick={() => setRevision(n => n + 1)}>Reintentar</Button>}
      </Panel>}
      {!token ? <Panel as="section" className="admin-login screen-section" aria-label="Ingreso de administración">
        <h2>Ingreso de administración</h2>
        <form className="admin-login-form" onSubmit={login}>
          <TextField label="Alias" autoComplete="username" required value={username} onChange={e => setUsername(e.target.value)} />
          <TextField label="Contraseña" autoComplete="current-password" type="password" required value={password} onChange={e => setPassword(e.target.value)} />
          <Button type="submit" block disabled={busy} trailing={<ArrowRight size={18} />}>{busy ? "Ingresando…" : "Ingresar"}</Button>
        </form>
      </Panel> : <>
        <Panel as="section" size="md" aria-label="Filtros del reporte" className="admin-filters">
          <div className="admin-filter">
            <span>Período</span>
            <Tabs label="Período" value={days as typeof periods[number]} onChange={setDays}
              options={periods.map(value => ({ value, label: `${value} días` }))} />
          </div>
          <label className="admin-filter"><span>Categoría</span>
            <Select value={category} onChange={e => { setCategory(e.target.value); setExercise(""); }}>
              <option value="">Todas las categorías</option>
              {categories.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </Select>
          </label>
          <label className="admin-filter"><span>Ejercicio</span>
            <Select value={exercise} onChange={e => setExercise(e.target.value)}>
              <option value="">Todos los ejercicios</option>
              {options.filter(row => !category || row.category === category).map(row => <option key={row.code} value={row.code}>{row.name}</option>)}
            </Select>
          </label>
        </Panel>
        {!report && !error && <p role="status" className="screen-note">Cargando métricas…</p>}
        {report && totals && <>
          <p className="screen-note">{date(report.from)} al {date(report.to)} · Entrenamientos · Hora de Argentina</p>
          <section className="admin-kpis" aria-label="Resumen del período">
            {[
              ["Participantes activos", number.format(report.participants), "Iniciaron al menos un entrenamiento"],
              ["Sesiones completadas", number.format(totals.completed), `${percent(totals.completed, totals.started)} de ${totals.started} iniciadas · ${totals.abandoned} abandonadas`],
              ["Volvieron otro día", percent(returning, practiced), `${returning} de ${practiced} con sesiones completadas`],
              ["Subieron de dificultad", percent(improved, comparable), `${improved} de ${comparable} participantes comparables`],
            ].map(([label, value, note], index) => <Panel key={label} size="md" tone={index === 0 ? "highlight" : "glass"} className="admin-kpi-card">
              <Kpi level={2} label={label} value={value} note={note} />
            </Panel>)}
          </section>
          {report.overview && <Panel as="section" className="screen-section" aria-label="Cuentas">
            <h2>Cuentas</h2>
            <p className="screen-note">Totales de la plataforma, sin cuentas admin. Solo «nuevas» depende del período elegido.</p>
            <div className="admin-kpi-grid">
              {[
                ["Registradas", number.format(report.overview.registered), `${report.overview.newUsers} nuevas en el período`],
                ["Con evaluación inicial", percent(report.overview.assessed, report.overview.registered), `${report.overview.assessed} de ${report.overview.registered}`],
                ["Con algún entrenamiento", percent(report.overview.trained, report.overview.registered), `${report.overview.trained} de ${report.overview.registered}`],
                ["Recordatorio activado", percent(report.overview.reminderUsers, report.overview.registered), `${report.overview.reminderUsers} cuentas`],
                ["Duración de una sesión", duration(report.overview.medianSessionSeconds), "Mediana en el período"],
              ].map(([label, value, note]) => <Kpi key={label} label={label} value={value} note={note} />)}
            </div>
          </Panel>}
          <div className="screen-grid">
            {report.retention && <Panel as="section" className="screen-section" aria-label="Retención">
              <h2>Quiénes vuelven</h2>
              <p className="screen-note">De quienes completaron su primer entrenamiento en el período, cuántos volvieron a entrenar. Solo cuenta a quien ya tuvo tiempo de volver y no usa los filtros de categoría ni ejercicio.</p>
              <div className="admin-kpi-grid" data-columns="2">
                {([
                  ["Al día siguiente", report.retention.d1Returned, report.retention.d1Eligible],
                  ["Dentro de los 7 días", report.retention.d7Returned, report.retention.d7Eligible],
                ] as const).map(([label, returned, eligible]) => <Kpi key={label} label={label}
                  value={percent(returned, eligible)}
                  note={eligible ? `${returned} de ${eligible} personas` : "Todavía no hay personas que hayan tenido tiempo de volver"} />)}
              </div>
            </Panel>}
            {report.signups && <Panel as="section" className="screen-section">
              <h2>Altas por día</h2>
              <Bars items={signupTimeline.map(row => ({ key: row.day, value: row.users, title: `${date(row.day)} · ${row.users}` }))} />
              <div className="admin-axis"><span>{date(report.from)}</span><span>{date(report.to)}</span></div>
            </Panel>}
          </div>
          {report.hours && <Panel as="section" className="screen-section">
            <h2>A qué hora entrenan</h2>
            <p className="screen-note">Entrenamientos iniciados por hora del día (hora de Argentina).{peakHour.started > 0 && ` El pico es a las ${peakHour.hour} h.`}</p>
            <Bars items={hourly.map(row => ({ key: String(row.hour), value: row.started, title: `${row.hour} h · ${row.started} iniciados, ${row.completed} completados` }))} />
            <div className="admin-axis"><span>0 h</span><span>12 h</span><span>23 h</span></div>
            <details className="admin-details"><summary>Ver detalle por hora</summary>
              <ul>
                {hourly.filter(row => row.started).map(row => <li key={row.hour}>{row.hour} h · {row.started} iniciados · {row.completed} completados</li>)}
                {peakHour.started === 0 && <li>Sin entrenamientos con estos filtros.</li>}
              </ul>
            </details>
          </Panel>}
          {(report.ageRanges?.length || levelsByCategory.length) ? <div className="screen-grid">
            {report.ageRanges && report.ageRanges.length > 0 && <Panel as="section" className="screen-section">
              <h2>Cuentas por rango etario</h2>
              <div className="admin-table-wrap"><table className="admin-table">
                <thead><tr>{["Rango", "Cuentas", "Activas en el período"].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
                <tbody>{report.ageRanges.map(row => <tr key={row.ageRange}>
                  <th scope="row">{row.ageRange}</th><td>{row.users}</td>
                  <td>{row.active} ({percent(row.active, row.users)})</td>
                </tr>)}</tbody>
              </table></div>
              <p className="screen-note">Con pocas cuentas en un rango, los porcentajes son poco representativos.</p>
            </Panel>}
            {levelsByCategory.length > 0 && <Panel as="section" className="screen-section">
              <h2>Personas por nivel</h2>
              <p className="screen-note">Cuántas están hoy en cada nivel, del 1 en adelante.</p>
              {levelsByCategory.map(row => <div key={row.code} className="admin-level">
                <h3>{row.name}</h3>
                <Bars items={row.counts.map((users, i) => ({ key: String(i + 1), value: users, title: `Nivel ${i + 1} · ${users}` }))} />
                <div className="admin-axis"><span>Nivel 1</span><span>Nivel {row.counts.length}</span></div>
              </div>)}
            </Panel>}
          </div> : null}
          <Panel as="section" className="screen-section">
            <h2>Cambio de dificultad según días de práctica</h2>
            <p className="screen-note">Compara la primera y la última sesión del mismo ejercicio. Cada participante cuenta una vez, con el promedio de sus cambios. La relación es descriptiva.</p>
            {report.cohorts.length === 0 && <p>Todavía no hay entrenamientos completados con estos filtros.</p>}
            <div className="admin-cohorts">
              {report.cohorts.map(row => <div className="admin-cohort" key={row.bucket}>
                <h3>{cohortName(row.bucket)}</h3>
                <strong>{row.meanChange === null ? "—" : `${signed.format(row.meanChange)} niveles`}</strong>
                {row.meanChange !== null && <span className="delta-track" aria-hidden="true">
                  <span className="delta-zero" />
                  <span className="delta-bar" data-negative={row.meanChange < 0 || undefined}
                    style={{ width: `${Math.abs(row.meanChange) / maxChange * 50}%`, ...(row.meanChange < 0 ? { right: "50%" } : { left: "50%" }) }} />
                </span>}
                <p>{row.comparable} de {row.participants} comparables · {row.improved} subieron</p>
              </div>)}
            </div>
          </Panel>
          <Panel as="section" className="screen-section">
            <h2>Entrenamientos completados por día</h2>
            <Bars items={timeline.map(row => ({ key: row.day, value: row.completed, title: `${date(row.day)} · ${row.completed}` }))} />
            <div className="admin-axis"><span>{date(report.from)}</span><span>{date(report.to)}</span></div>
            <details className="admin-details"><summary>Ver actividad diaria</summary>
              <ul>
                {timeline.map(row => <li key={row.day}>{date(row.day)} · {row.completed} completadas</li>)}
              </ul>
            </details>
          </Panel>
          <Panel as="section" className="screen-section">
            <h2>Desempeño por ejercicio</h2>
            {report.exercises.length === 0 ? <p>Sin intentos en entrenamientos completados.</p> :
              <div className="admin-table-wrap"><table className="admin-table">
                <thead><tr>{["Ejercicio", "Jugadores", "Intentos", "Nivel medio", "Precisión media", "Tiempo mediano"].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
                <tbody>{report.exercises.map(row => <tr key={row.code}>
                  <th scope="row">{row.name}</th><td>{row.players ?? "—"}</td><td>{row.attempts}</td>
                  <td>{row.avgLevel == null ? "—" : number.format(row.avgLevel)}</td>
                  <td>{percent(row.accuracy, 1)}</td><td>{number.format(row.medianMs / 1000)} s</td>
                </tr>)}</tbody>
              </table></div>}
          </Panel>
        </>}
        <AdminPushTest token={token} />
      </>}
    </main>;
}
