import React, { useCallback, useEffect, useState } from "react";
import { Award, CalendarCheck, ChevronRight, Flame, Target, UserPlus, Zap } from "lucide-react";
import { useJourney } from "../context/JourneyContext";
import { ApiError, mentiaApi, type SupervisedSummary, type SupervisionLink } from "../services/api";
import { Button, Panel, TextField } from "../ui";

const shortDate = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric" });
const dateFormat = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" });

/** "hoy", "ayer" o "hace N días", contado en días de calendario locales. */
export function daysAgo(iso: string, now = new Date()): string {
  const then = new Date(iso);
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((start(now) - start(then)) / 864e5);
  if (days <= 0) return "hoy";
  if (days === 1) return "ayer";
  return `hace ${days} días`;
}

/**
 * Perfil acompañante (E2-03): las personas que invitaron a quien acompaña, con su constancia y sus logros.
 * Solo muestra desempeño dentro de la app comparado con la misma persona, nunca contra otras.
 */
export function SupervisorScreen() {
  const { token, switchProfile, profiles, busy } = useJourney();
  const [links, setLinks] = useState<SupervisionLink[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setLoadError("");
    try {
      const list = await mentiaApi.supervised(token);
      setLinks(list);
      setSelected((current) => current && list.some((l) => l.linkId === current) ? current : list[0]?.linkId ?? null);
    } catch {
      setLoadError("No pudimos cargar a las personas que acompañás.");
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  async function accept(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !code.trim()) return;
    setAdding(true);
    setCodeError("");
    setAdded("");
    try {
      const link = await mentiaApi.acceptSupervisionInvite(token, code.trim());
      setLinks((list) => [...(list ?? []), link]);
      setSelected(link.linkId);
      setCode("");
      setAdded(`Listo, ahora acompañás a ${link.username}.`);
    } catch (failure) {
      setCodeError(failure instanceof ApiError && failure.code === "LINK_EXISTS"
        ? "Ya acompañás a esa persona."
        : failure instanceof ApiError && failure.code === "SUPERVISION_LIMIT"
          ? "Llegaste al máximo de personas que podés acompañar."
          : failure instanceof ApiError ? failure.message : "No pudimos usar el código. Probá de nuevo.");
    } finally {
      setAdding(false);
    }
  }

  function removed(linkId: string) {
    const rest = (links ?? []).filter((l) => l.linkId !== linkId);
    setLinks(rest);
    setSelected(rest[0]?.linkId ?? null);
  }

  const account = profiles.find((p) => p !== "SUPERVISOR") ?? "USER";
  const current = links?.find((l) => l.linkId === selected) ?? null;

  return (
    <div className="screen-page">
      <header className="screen-header supervisor-header">
        <div>
          <h1 className="ui-title" data-level="2">Acompañar</h1>
          <p className="screen-note">
            Seguí la constancia y los logros de las personas que te invitaron. Ves cómo les va comparado con ellas
            mismas, nunca con otras personas.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={<Zap size={16} aria-hidden="true" />} disabled={busy}
          onClick={() => switchProfile(account)}>
          Volver a entrenar
        </Button>
      </header>

      <div className="supervisor-layout">
        <Panel as="section" className="screen-section supervisor-people" aria-labelledby="personas-titulo">
            <div className="account-head">
              <div>
                <h2 id="personas-titulo">Personas que acompañás</h2>
                <p>{links?.length ? `${links.length} ${links.length === 1 ? "persona" : "personas"}` : "Elegí a alguien para ver su resumen."}</p>
              </div>
            </div>
            {loadError && (
              <p role="alert" className="supervisor-error">
                {loadError} <button className="flow-link" onClick={load}>Reintentar</button>
              </p>
            )}
            {links == null && !loadError && <p role="status" className="screen-note">Cargando…</p>}
            {links?.length === 0 && (
              <p className="supervisor-empty">
                Todavía no acompañás a nadie. Pedile a la persona que genere un código desde su perfil y escribilo abajo.
              </p>
            )}
            {!!links?.length && (
              <ul className="supervised-list">
                {links.map((link) => (
                  <li key={link.linkId}>
                    <button className="supervised-person" aria-current={link.linkId === selected || undefined}
                      onClick={() => setSelected(link.linkId)}>
                      <span className="supervised-avatar" aria-hidden="true">{link.username.charAt(0).toUpperCase()}</span>
                      <span className="supervised-person-text">
                        <strong>{link.username}</strong>
                        <span>Desde el {shortDate.format(new Date(link.since))}</span>
                      </span>
                      <ChevronRight aria-hidden="true" className="supervised-chevron" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </Panel>

        {current && token && (
          <SupervisedDetail key={current.linkId} token={token} link={current} onRemoved={() => removed(current.linkId)} />
        )}

        <Panel as="section" className="screen-section supervisor-add" aria-labelledby="sumar-titulo">
            <div className="account-head">
              <div>
                <h2 id="sumar-titulo">Sumar a alguien</h2>
                <p>La persona genera un código en su perfil y te lo pasa. Sirve una sola vez.</p>
              </div>
            </div>
            <form onSubmit={accept} className="supervisor-form">
              <TextField label="Código de invitación" value={code} maxLength={32} autoComplete="off" autoCapitalize="characters"
                spellCheck={false} placeholder="Por ejemplo, 7KQ2M-X9PTD" onChange={(e) => setCode(e.target.value)}
                error={codeError || undefined} />
              <Button type="submit" icon={<UserPlus size={18} aria-hidden="true" />} disabled={adding || !code.trim()}>
                {adding ? "Vinculando…" : "Vincular"}
              </Button>
            </form>
            {added && <p role="status" className="screen-note">{added}</p>}
        </Panel>
      </div>
    </div>
  );
}

function SupervisedDetail({ token, link, onRemoved }: { token: string; link: SupervisionLink; onRemoved: () => void }) {
  const [summary, setSummary] = useState<SupervisedSummary | null>(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    let active = true;
    mentiaApi.supervisedSummary(token, link.linkId)
      .then((s) => active && setSummary(s))
      .catch((failure) => active && setError(failure instanceof ApiError && failure.code === "LINK_NOT_FOUND"
        ? "Este vínculo ya no está activo."
        : "No pudimos cargar su resumen."));
    return () => { active = false; };
  }, [token, link.linkId]);

  async function remove() {
    setRemoving(true);
    try {
      await mentiaApi.revokeSupervisionLink(token, link.linkId);
      onRemoved();
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === "LINK_NOT_FOUND") onRemoved();
      else setError("No pudimos dejar de acompañar. Probá de nuevo.");
      setRemoving(false);
    }
  }

  const progress = summary?.progress;
  const goal = progress?.dailyGoal;
  const unlocked = summary?.achievements.filter((a) => a.unlocked) ?? [];
  return (
    <Panel as="section" className="screen-section supervised-detail" aria-labelledby="detalle-titulo" aria-busy={!summary && !error}>
      <div className="account-identity">
        <span className="account-avatar" aria-hidden="true">{link.username.charAt(0).toUpperCase()}</span>
        <div>
          <h2 id="detalle-titulo">{link.username}</h2>
          <p>
            {progress?.lastSessionAt ? `Entrenó por última vez ${daysAgo(progress.lastSessionAt)}` : summary ? "Todavía no entrenó" : "Cargando…"}
          </p>
        </div>
      </div>
      {error && <p role="alert" className="supervisor-error">{error}</p>}
      {progress && (
        <>
          <div className="supervised-stats">
            <div><Flame aria-hidden="true" /><strong>{progress.currentStreakDays ?? 0}</strong><span>Días de racha</span></div>
            <div><CalendarCheck aria-hidden="true" /><strong>{progress.activeDaysLast30}</strong><span>Días activos en el último mes</span></div>
            <div><Zap aria-hidden="true" /><strong>{progress.sessionsCompleted}</strong><span>Sesiones completas</span></div>
            {goal && (
              <div data-done={goal.completedToday >= goal.target || undefined}>
                <Target aria-hidden="true" /><strong>{Math.min(goal.completedToday, goal.target)}/{goal.target}</strong><span>Meta de hoy</span>
              </div>
            )}
          </div>
          <div className="supervised-achievements">
            <h3>Logros · {unlocked.length} de {summary.achievements.length}</h3>
            {unlocked.length ? (
              <ul>
                {unlocked.map((a) => (
                  <li key={a.code}><Award aria-hidden="true" /><span><strong>{a.name}</strong>{a.unlockedAt && <> · {dateFormat.format(new Date(a.unlockedAt))}</>}</span></li>
                ))}
              </ul>
            ) : <p className="screen-note">Todavía no tiene logros. Un mensaje tuyo puede ayudar a arrancar.</p>}
          </div>
        </>
      )}
      <div className="supervised-remove">
        {confirming ? (
          <>
            <p>¿Dejar de acompañar a {link.username}? Para volver, va a tener que invitarte con un código nuevo.</p>
            <div className="supervised-remove-actions">
              <Button variant="secondary" size="sm" onClick={() => setConfirming(false)} disabled={removing}>Cancelar</Button>
              <Button size="sm" className="supervised-remove-confirm" onClick={remove} disabled={removing}>{removing ? "Quitando…" : "Sí, dejar de acompañar"}</Button>
            </div>
          </>
        ) : (
          <button className="flow-link" onClick={() => setConfirming(true)}>Dejar de acompañar</button>
        )}
      </div>
    </Panel>
  );
}
