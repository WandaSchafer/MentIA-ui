import React, { useState } from "react";
import { ArrowDown, ArrowUp, Fish, Globe2, Shell, Snail, Star, Trophy, Turtle } from "lucide-react";
import { useJourney } from "../context/JourneyContext";
import { useApiData } from "../hooks/useApiData";
import { ApiError, mentiaApi, type League, type LeagueRanking, type LeagueZone, type RankingEntry, type RankingPreferences } from "../services/api";
import { Button, CheckTile, Panel as UiPanel, Tabs } from "../ui";
import { Panel } from "./FlowScreens";

type View = "liga" | "mundial";
const views = [
  { value: "liga" as const, label: "Mi liga" },
  { value: "mundial" as const, label: "Mundial" },
];

/** Ícono de cada liga, por su clave visual (las ligas van del caracol a la ballena). */
const leagueIcons: Record<string, React.ComponentType<{ "aria-hidden"?: boolean | "true" }>> = {
  caracol: Snail, estrella: Star, caballito: Shell, tortuga: Turtle, delfin: Fish, ballena: Trophy,
};

const dayMonth = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", timeZone: "UTC" });

/** "Semana del 14 al 20 de diciembre" a partir de fechas ISO (yyyy-mm-dd). */
export function weekLabel(start: string, end: string): string {
  const a = new Date(`${start}T00:00:00Z`);
  const b = new Date(`${end}T00:00:00Z`);
  const from = a.getUTCMonth() === b.getUTCMonth() ? String(a.getUTCDate()) : dayMonth.format(a);
  return `Semana del ${from} al ${dayMonth.format(b)}`;
}

/** Texto del resultado de la semana pasada en la liga. */
export function lastWeekText(lastWeek: LeagueRanking["lastWeek"]): string | null {
  if (!lastWeek) return null;
  if (lastWeek.change === "UP") return `¡Subiste a la liga ${lastWeek.to.name}!`;
  if (lastWeek.change === "DOWN") return `Esta semana arrancás en la liga ${lastWeek.to.name}. Con unas sesiones volvés a subir.`;
  return `Seguís en la liga ${lastWeek.to.name}.`;
}

const zoneText: Record<LeagueZone, string> = {
  PROMOTE: "Si la semana terminara hoy, subís de liga.",
  STAY: "Si la semana terminara hoy, seguís en esta liga.",
  DEMOTE: "Si la semana terminara hoy, bajás de liga. Una sesión puede cambiarlo.",
};

/**
 * Ranking (E2-10): ligas y ranking mundial por XP de la semana. Los dos son opcionales y se pueden esconder.
 * Nunca muestra nivel ni score, solo XP de la semana y días con actividad.
 */
export function RankingScreen() {
  const { token } = useJourney();
  const [view, setView] = useState<View>("liga");
  const [version, setVersion] = useState(0);
  const prefs = useApiData(mentiaApi.rankingPreferences, [version]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  /** Guarda dónde aparece la persona y vuelve a cargar lo que se ve. */
  async function save(next: RankingPreferences) {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      await mentiaApi.updateRankingPreferences(token, next);
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No pudimos guardar tu elección.");
    } finally {
      setBusy(false);
    }
  }
  const join = prefs.data ? (kind: keyof RankingPreferences) => save({ ...prefs.data!, [kind]: true }) : null;
  return (
    <Panel title="Ranking" subtitle="Se ordena por la XP que sumás en la semana, de lunes a domingo. Nunca se muestra tu nivel.">
      <Tabs label="Ranking" options={views} value={view} onChange={setView} className="self-start" />
      {error && <p role="alert" className="supervisor-error">{error}</p>}
      {view === "liga"
        ? <LeagueView key={`liga-${version}`} join={join} busy={busy} />
        : <GlobalView key={`mundial-${version}`} join={join} busy={busy} />}
      {prefs.data && <PreferencesCard value={prefs.data} busy={busy} onChange={save} />}
    </Panel>
  );
}

type Join = ((kind: keyof RankingPreferences) => void) | null;

function LeagueView({ join, busy }: { join: Join; busy: boolean }) {
  const ranking = useApiData(mentiaApi.leagueRanking);
  if (ranking.error) return <p role="alert" className="supervisor-error">{ranking.error}</p>;
  if (!ranking.data) return <p role="status" className="screen-note">Cargando tu liga…</p>;
  const r = ranking.data;
  if (!r.participating || !r.league) return <JoinCard kind="leagues" join={join} busy={busy} />;
  const news = lastWeekText(r.lastWeek);
  return (
    <>
      <LeagueHero league={r.league} week={weekLabel(r.weekStart, r.weekEnd)} me={r.me} />
      {news && <p className="ranking-news" data-change={r.lastWeek?.change}>{news}</p>}
      <UiPanel as="section" aria-labelledby="liga-tabla">
        <div className="ranking-head">
          <h2 id="liga-tabla">Tu grupo de la liga</h2>
          <p className="screen-note">
            Suben los primeros {r.promoteCount ?? 0} que sumaron XP y bajan los últimos {r.demoteCount ?? 0}.
          </p>
        </div>
        <RankingList entries={r.entries} label="Posiciones de tu liga" />
      </UiPanel>
    </>
  );
}

function LeagueHero({ league, week, me }: { league: League; week: string; me: LeagueRanking["me"] }) {
  const Icon = leagueIcons[league.visualKey] ?? Trophy;
  return (
    <UiPanel as="section" tone="highlight" className="ranking-hero" aria-labelledby="liga-nombre">
      <span className="ranking-hero-icon"><Icon aria-hidden="true" /></span>
      <div>
        <p className="ranking-hero-week">{week}</p>
        <h2 id="liga-nombre">Liga {league.name}</h2>
        {me && <p>Vas en el puesto {me.position} con {me.xp} XP. {zoneText[me.zone]}</p>}
        {!me && <p>Sumá XP esta semana para entrar a tu grupo de la liga.</p>}
      </div>
    </UiPanel>
  );
}

function GlobalView({ join, busy }: { join: Join; busy: boolean }) {
  const ranking = useApiData(mentiaApi.globalRanking);
  if (ranking.error) return <p role="alert" className="supervisor-error">{ranking.error}</p>;
  if (!ranking.data) return <p role="status" className="screen-note">Cargando el ranking mundial…</p>;
  const r = ranking.data;
  if (!r.participating) return <JoinCard kind="global" join={join} busy={busy} />;
  const meShown = r.entries.some((e) => e.me);
  return (
    <UiPanel as="section" aria-labelledby="mundial-tabla">
      <div className="ranking-head">
        <h2 id="mundial-tabla" className="flex items-center gap-2"><Globe2 size={20} aria-hidden="true" />Ranking mundial</h2>
        <p className="screen-note">{weekLabel(r.weekStart, r.weekEnd)}. Se ven los primeros {r.entries.length}.</p>
      </div>
      {r.entries.length === 0
        ? <p className="screen-note">Todavía nadie sumó XP esta semana. ¡Podés ser la primera posición!</p>
        : <RankingList entries={r.entries} label="Posiciones del ranking mundial" />}
      {r.me && !meShown && (
        <>
          <p className="screen-note">Tu puesto</p>
          <RankingList entries={[r.me]} label="Tu posición" />
        </>
      )}
      {!r.me && <p className="screen-note">Sumá XP esta semana para aparecer.</p>}
    </UiPanel>
  );
}

/** Tabla de posiciones: puesto, persona, días con actividad y XP. Marca a quien mira y, en ligas, la zona. */
export function RankingList({ entries, label, extra }: {
  entries: (RankingEntry & { zone?: LeagueZone })[]; label: string; extra?: (e: RankingEntry & { sessions?: number }) => React.ReactNode;
}) {
  return (
    <ol className="ranking-list" aria-label={label}>
      {entries.map((e) => (
        <li key={`${e.position}-${e.username}`} className="ranking-row" data-me={e.me || undefined} data-zone={e.zone}
          aria-current={e.me ? "true" : undefined}>
          <span className="ranking-position">{e.position}</span>
          <span className="ranking-name">
            {e.username}{e.me && <span className="ranking-me"> (vos)</span>}
            {e.zone === "PROMOTE" && <ArrowUp className="ranking-zone-icon" aria-label="sube" />}
            {e.zone === "DEMOTE" && <ArrowDown className="ranking-zone-icon" aria-label="baja" />}
          </span>
          <span className="ranking-days">{extra ? extra(e) : `${e.activeDays} ${e.activeDays === 1 ? "día" : "días"}`}</span>
          <span className="ranking-xp">{e.xp} XP</span>
        </li>
      ))}
    </ol>
  );
}

function JoinCard({ kind, join, busy }: { kind: keyof RankingPreferences; join: Join; busy: boolean }) {
  const leagues = kind === "leagues";
  return (
    <UiPanel as="section" className="screen-section" aria-labelledby="ranking-sumarse">
      <h2 id="ranking-sumarse">{leagues ? "No estás en las ligas" : "No aparecés en el ranking mundial"}</h2>
      <p className="screen-note">
        {leagues
          ? "En las ligas competís cada semana con un grupo de hasta 30 personas de tu liga. Los que más XP suman suben de liga."
          : "El ranking mundial muestra a quienes más XP sumaron en la semana. Solo se ve tu nombre de usuario."}
      </p>
      <Button disabled={busy || !join} onClick={() => join?.(kind)}>{leagues ? "Entrar a las ligas" : "Aparecer en el ranking mundial"}</Button>
    </UiPanel>
  );
}

function PreferencesCard({ value, busy, onChange }: { value: RankingPreferences; busy: boolean; onChange: (next: RankingPreferences) => void }) {
  return (
    <UiPanel as="section" className="screen-section" aria-labelledby="ranking-privacidad">
      <div>
        <h2 id="ranking-privacidad">Dónde aparecés</h2>
        <p className="screen-note">Podés salir cuando quieras. Los rankings de tus grupos siempre se ven entre sus miembros.</p>
      </div>
      <div className="ranking-prefs">
        <CheckTile title="Ligas" description="Competir cada semana con tu grupo de liga." checked={value.leagues} disabled={busy}
          onChange={(e) => onChange({ ...value, leagues: e.target.checked })} />
        <CheckTile title="Ranking mundial" description="Aparecer entre quienes más XP suman en la semana." checked={value.global} disabled={busy}
          onChange={(e) => onChange({ ...value, global: e.target.checked })} />
      </div>
    </UiPanel>
  );
}
