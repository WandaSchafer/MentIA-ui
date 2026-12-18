import React, { useState } from "react";
import { Check, Copy, KeyRound, LogOut, Plus, Target, Users } from "lucide-react";
import { useJourney } from "../context/JourneyContext";
import { useApiData } from "../hooks/useApiData";
import { ApiError, mentiaApi, type GroupDetail, type GroupInvite, type GroupSummary } from "../services/api";
import { Button, Chip, Panel as UiPanel, ProgressBar, TextField } from "../ui";
import { RankingList, weekLabel } from "../components/RankingList";

/** "7 de 10 sesiones entre todos" y, si se cumplió, lo dice. */
export function goalText(goal: GroupSummary["weeklyGoal"]): string {
  const base = `${goal.progress} de ${goal.target} ${goal.target === 1 ? "sesión" : "sesiones"} entre todos`;
  return goal.met ? `${base}. ¡Meta cumplida!` : base;
}

/**
 * Grupos con meta común (E2-18): una meta semanal de sesiones entre todos y un ranking por XP de la semana que
 * siempre se ve entre sus miembros. Se entra con un código que se muestra una sola vez.
 */
export function GroupsView() {
  const { token } = useJourney();
  const [version, setVersion] = useState(0);
  const groups = useApiData(mentiaApi.groups, [version]);
  const [selected, setSelected] = useState<string | null>(null);
  const [invite, setInvite] = useState<GroupInvite | null>(null);
  const reload = () => setVersion((v) => v + 1);
  const list = groups.data ?? [];
  const current = list.find((g) => g.id === selected) ?? list[0] ?? null;

  async function created(next: GroupInvite) {
    setInvite(next);
    setSelected(next.groupId);
    reload();
  }

  return (
    <div className="groups">
      {groups.error && <p role="alert" className="supervisor-error">{groups.error}</p>}
      {groups.loading && !groups.data && <p role="status" className="screen-note">Cargando tus grupos…</p>}
      {groups.data && list.length === 0 && (
        <UiPanel as="section" className="screen-section" aria-labelledby="grupos-vacio">
          <h2 id="grupos-vacio" className="flex items-center gap-2"><Users size={20} aria-hidden="true" />Todavía no estás en un grupo</h2>
          <p className="screen-note">
            Armá un grupo con amigos o compañeros: se ponen una meta de sesiones para la semana y la cumplen entre todos.
            Adentro del grupo se ve quién sumó más XP.
          </p>
        </UiPanel>
      )}
      {list.length > 0 && (
        <ul className="groups-list" aria-label="Tus grupos">
          {list.map((g) => (
            <li key={g.id}>
              <button className="groups-item" aria-pressed={current?.id === g.id} onClick={() => setSelected(g.id)}>
                <span className="groups-item-name">{g.name}</span>
                <span className="groups-item-meta">{g.members} {g.members === 1 ? "persona" : "personas"}</span>
                <ProgressBar value={Math.min(100, Math.round((g.weeklyGoal.progress / Math.max(1, g.weeklyGoal.target)) * 100))}
                  label={`Meta de ${g.name}`} tone={g.weeklyGoal.met ? "success" : "default"} />
                <span className="groups-item-meta">{goalText(g.weeklyGoal)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {current && token && (
        <GroupPanel key={`${current.id}-${version}`} id={current.id} invite={invite?.groupId === current.id ? invite.code : null}
          onLeft={() => { setSelected(null); setInvite(null); reload(); }} />
      )}
      <div className="groups-forms">
        <CreateGroupForm onCreated={created} />
        <JoinGroupForm onJoined={(g) => { setSelected(g.id); reload(); }} />
      </div>
    </div>
  );
}

function GroupPanel({ id, invite, onLeft }: { id: string; invite: string | null; onLeft: () => void }) {
  const { token } = useJourney();
  const detail = useApiData((t) => mentiaApi.group(t, id), [id]);
  const [code, setCode] = useState<string | null>(invite);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No pudimos completar la acción.");
    } finally {
      setBusy(false);
    }
  }
  if (detail.error) return <p role="alert" className="supervisor-error">{detail.error}</p>;
  if (!detail.data) return <p role="status" className="screen-note">Cargando el grupo…</p>;
  const g: GroupDetail = detail.data;
  const percent = Math.min(100, Math.round((g.weeklyGoal.progress / Math.max(1, g.weeklyGoal.target)) * 100));
  return (
    <UiPanel as="section" className="screen-section groups-detail" aria-labelledby="grupo-nombre">
      <div className="groups-detail-head">
        <div>
          <p className="screen-note">{weekLabel(g.weekStart, g.weekEnd)}</p>
          <h2 id="grupo-nombre">{g.name}</h2>
        </div>
        {g.owner && <Chip>Lo creaste vos</Chip>}
      </div>
      <div className="groups-goal" data-met={g.weeklyGoal.met || undefined}>
        <span className="groups-goal-icon" aria-hidden="true">{g.weeklyGoal.met ? <Check /> : <Target />}</span>
        <div>
          <p className="font-semibold">Meta de la semana</p>
          <p className="screen-note">{goalText(g.weeklyGoal)}</p>
        </div>
        <ProgressBar value={percent} label={`Meta de ${g.name}`} tone={g.weeklyGoal.met ? "success" : "default"} />
      </div>
      <RankingList entries={g.ranking} label={`Ranking de ${g.name}`} />

      {code ? (
        <div className="groups-code">
          <p className="screen-note">Código para invitar. Se muestra una sola vez: copialo y pasáselo a quien quieras sumar.</p>
          <code className="account-code select-all">{code}</code>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" icon={<Copy size={16} aria-hidden="true" />}
              onClick={() => navigator.clipboard?.writeText(code).catch(() => undefined)}>Copiar</Button>
            <Button size="sm" variant="ghost" onClick={() => setCode(null)}>Ya lo pasé</Button>
          </div>
        </div>
      ) : (
        <div className="groups-actions">
          <Button variant="secondary" icon={<KeyRound size={18} aria-hidden="true" />} disabled={busy}
            onClick={() => run(async () => setCode((await mentiaApi.newGroupCode(token!, g.id)).code))}>
            Invitar con un código nuevo
          </Button>
          {confirm ? (
            <Button variant="ghost" icon={<LogOut size={18} aria-hidden="true" />} disabled={busy}
              onClick={() => run(async () => { await mentiaApi.leaveGroup(token!, g.id); onLeft(); })}>
              Sí, salir de {g.name}
            </Button>
          ) : (
            <Button variant="ghost" icon={<LogOut size={18} aria-hidden="true" />} onClick={() => setConfirm(true)}>Salir del grupo</Button>
          )}
        </div>
      )}
      {!code && <p className="screen-note">Al pedir un código nuevo, el anterior deja de servir.</p>}
      {error && <p role="alert" className="supervisor-error">{error}</p>}
    </UiPanel>
  );
}

function CreateGroupForm({ onCreated }: { onCreated: (invite: GroupInvite) => void }) {
  const { token } = useJourney();
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("10");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!token) return;
    const weeklyGoal = Number(goal);
    if (name.trim().length < 3) return setError("El nombre tiene que tener al menos 3 letras.");
    if (!Number.isInteger(weeklyGoal) || weeklyGoal < 1 || weeklyGoal > 500) return setError("La meta va de 1 a 500 sesiones.");
    setBusy(true);
    setError("");
    try {
      onCreated(await mentiaApi.createGroup(token, name.trim(), weeklyGoal));
      setName("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No pudimos crear el grupo.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <UiPanel as="section" className="screen-section" aria-labelledby="grupo-crear">
      <h2 id="grupo-crear">Crear un grupo</h2>
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <TextField label="Nombre del grupo" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="Meta de sesiones por semana, entre todos" type="number" min={1} max={500} inputMode="numeric"
          value={goal} onChange={(e) => setGoal(e.target.value)} />
        <Button type="submit" icon={<Plus size={18} aria-hidden="true" />} disabled={busy}>Crear grupo</Button>
      </form>
      {error && <p role="alert" className="supervisor-error">{error}</p>}
    </UiPanel>
  );
}

function JoinGroupForm({ onJoined }: { onJoined: (group: GroupDetail) => void }) {
  const { token } = useJourney();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!token || !code.trim()) return;
    setBusy(true);
    setError("");
    try {
      onJoined(await mentiaApi.joinGroup(token, code.trim()));
      setCode("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No pudimos sumarte al grupo.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <UiPanel as="section" className="screen-section" aria-labelledby="grupo-unirse">
      <h2 id="grupo-unirse">Entrar con un código</h2>
      <p className="screen-note">Si alguien te pasó el código de su grupo, escribilo acá.</p>
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <TextField label="Código del grupo" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
        <Button type="submit" variant="secondary" icon={<Users size={18} aria-hidden="true" />} disabled={busy || !code.trim()}>Entrar al grupo</Button>
      </form>
      {error && <p role="alert" className="supervisor-error">{error}</p>}
    </UiPanel>
  );
}
