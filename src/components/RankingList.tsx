import React from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { LeagueZone } from "../services/api";

const dayMonth = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", timeZone: "UTC" });

/** "Semana del 14 al 20 de diciembre" a partir de fechas ISO (yyyy-mm-dd). */
export function weekLabel(start: string, end: string): string {
  const a = new Date(`${start}T00:00:00Z`);
  const b = new Date(`${end}T00:00:00Z`);
  const from = a.getUTCMonth() === b.getUTCMonth() ? String(a.getUTCDate()) : dayMonth.format(a);
  return `Semana del ${from} al ${dayMonth.format(b)}`;
}

export interface RankingRow { position: number; username: string; xp: number; me: boolean; zone?: LeagueZone; activeDays?: number; sessions?: number }

/** Lo que va entre el nombre y la XP: días con actividad (ligas y mundial) o sesiones (grupos). */
function rowDetail(e: RankingRow): string {
  if (e.sessions != null) return `${e.sessions} ${e.sessions === 1 ? "sesión" : "sesiones"}`;
  const days = e.activeDays ?? 0;
  return `${days} ${days === 1 ? "día" : "días"}`;
}

/** Tabla de posiciones: puesto, persona, días o sesiones y XP. Marca a quien mira y, en ligas, la zona. */
export function RankingList({ entries, label }: { entries: RankingRow[]; label: string }) {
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
          <span className="ranking-days">{rowDetail(e)}</span>
          <span className="ranking-xp">{e.xp} XP</span>
        </li>
      ))}
    </ol>
  );
}

