import React, { useState } from "react";
import {
  ArrowLeftRight, ArrowRight, Brain, Ear, Eye, EyeOff, Focus, Grid3x3, Layers, Lock, Palette, Play, Repeat, Search,
  Shapes, Shuffle, Sparkles, SquareStack, Zap,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { categoryName, useJourney } from "../context/JourneyContext";
import { Panel } from "./FlowScreens";
import { useApiData } from "../hooks/useApiData";
import { mentiaApi, type UnlockGame } from "../services/api";
import { Button, Chip, Panel as UiPanel } from "../ui";

const areaIcons: Record<string, typeof Brain> = { ATENCION: Focus, MEMORIA_TRABAJO: Layers, MEMORIA_VISUAL: Brain, MEMORIA: Brain };
const gameIcons: Record<string, typeof Brain> = {
  VISUAL_RECOGNITION: Eye,
  SPATIAL_GRID: Grid3x3,
  ODD_ONE_OUT: Shapes,
  STROOP: Palette,
  REVERSE_SEQUENCE: ArrowLeftRight,
  N_BACK: Repeat,
  AUDITORY_SEQUENCE: Ear,
  MEMORY_PAIRS: SquareStack,
  SYMBOL_SEARCH: Search,
  SPEED_MATCH: Zap,
};
/** Juegos en los que hay que distinguir colores: se esconden si la persona lo pidió en su perfil. */
const colorGames = new Set(["STROOP"]);

export interface LibraryGame extends UnlockGame { category: string; areaLevel: number; gameLevel: number }

/** Juegos de todas las áreas en una sola lista: primero los desbloqueados y, dentro de cada grupo, por área. */
export function libraryGames(categories: { category: string; level: number; games: UnlockGame[] }[]): LibraryGame[] {
  return categories
    .flatMap((c) => c.games.map((g) => ({ ...g, category: c.category, areaLevel: c.level, gameLevel: g.level ?? c.level })))
    .map((g, index) => ({ g, index }))
    .sort((a, b) => Number(b.g.unlocked) - Number(a.g.unlocked) || a.index - b.index)
    .map(({ g }) => g);
}

/** Biblioteca por juego (E2-21): cada juego dice qué área trabaja y su nivel (el del juego si el back lo manda, si no el del área). */
export function LibraryScreen() {
  const { categories, canTrain, begin, busy, profile } = useJourney();
  const { setCurrentTab } = useApp();
  const unlocks = useApiData(mentiaApi.unlocks);
  const [area, setArea] = useState<string | null>(null);
  const games = libraryGames(unlocks.data?.categories ?? []);
  const areas = unlocks.data?.categories.map((c) => c.category) ?? [];
  const shown = area ? games.filter((g) => g.category === area) : games;
  const open = games.filter((g) => g.unlocked).length;

  return (
    <Panel title="Juegos" subtitle="Elegí un juego para jugar solo ese, o mezclá todos en una sesión. Cada juego dice qué área trabaja y en qué nivel vas.">
      {!canTrain && (
        <UiPanel as="section" tone="highlight" className="screen-section" aria-labelledby="punto-partida">
          <h2 id="punto-partida">Primero, tu punto de partida</h2>
          <p className="text-secondary">Completá la evaluación inicial para comenzar a entrenar.</p>
          <Button variant="secondary" trailing={<ArrowRight />} onClick={() => setCurrentTab("evaluacion")}>Ir a evaluación inicial</Button>
        </UiPanel>
      )}
      <UiPanel as="section" className="screen-section library-mix" aria-labelledby="combinada">
        <div>
          <h2 id="combinada" className="flex items-center gap-2"><Shuffle size={20} aria-hidden="true" />Sesión combinada</h2>
          <p className="text-secondary">Juegos de todas las áreas, con más peso en lo que tenés más para practicar.</p>
        </div>
        <Button icon={<Play size={18} aria-hidden="true" />} disabled={!canTrain || busy} onClick={() => begin("training")}>
          Jugar en mi nivel
        </Button>
      </UiPanel>

      {unlocks.error && <p role="alert" className="supervisor-error">{unlocks.error}</p>}
      {unlocks.loading && !unlocks.data && <p role="status" className="screen-note">Cargando juegos…</p>}
      {unlocks.data && (
        <>
          <div className="library-toolbar">
            <p className="screen-note">{open} de {games.length} juegos desbloqueados</p>
            <div className="library-filters" role="group" aria-label="Filtrar por área">
              <button className="library-filter" aria-pressed={area === null} onClick={() => setArea(null)}>Todos</button>
              {areas.map((code) => (
                <button key={code} className="library-filter" aria-pressed={area === code} onClick={() => setArea(code)}>
                  {categoryName(categories, code)}
                </button>
              ))}
            </div>
          </div>
          <ul className="library-list" aria-label="Juegos">
            {shown.map((game, index) => (
              <li key={game.exerciseCode} style={{ "--i": index } as React.CSSProperties}>
                <GameCard game={game} areaName={categoryName(categories, game.category)} canTrain={canTrain} busy={busy}
                  hidden={!!profile?.hideColorGames && colorGames.has(game.exerciseType)}
                  onPlay={() => begin("training", { exerciseCode: game.exerciseCode })}
                  onTrial={() => begin("trial", { exerciseCode: game.exerciseCode })} />
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}

function GameCard({ game, areaName, canTrain, busy, hidden, onPlay, onTrial }: {
  game: LibraryGame; areaName: string; canTrain: boolean; busy: boolean; hidden: boolean; onPlay: () => void; onTrial: () => void;
}) {
  const Icon = gameIcons[game.exerciseType] ?? Sparkles;
  const AreaIcon = areaIcons[game.category] ?? Sparkles;
  const id = `juego-${game.exerciseCode}`;
  return (
    <UiPanel as="section" size="md" className="library-card" data-locked={!game.unlocked || hidden || undefined} aria-labelledby={id}>
      <div className="library-card-top">
        <span className="library-icon" aria-hidden="true"><Icon /></span>
        {hidden ? <Chip icon={<EyeOff />}>Escondido</Chip>
          : game.unlocked ? null
            : <Chip icon={<Lock />}>Nivel {game.unlockLevel ?? "?"}</Chip>}
      </div>
      <h2 id={id}>{game.name}</h2>
      <p>{game.description}</p>
      <ul className="library-tags" aria-label="Etiquetas">
        <li className="library-tag"><AreaIcon aria-hidden="true" />{areaName}</li>
        {game.unlocked && <li className="library-tag" data-tone="level">Nivel {game.gameLevel}</li>}
        {game.unlocked && game.plays != null && <li className="library-tag">{game.plays === 1 ? "1 partida" : `${game.plays} partidas`}</li>}
      </ul>
      {hidden ? (
        <p className="library-note">Lo escondiste en Perfil, en Colores de los juegos.</p>
      ) : game.unlocked ? (
        <Button block variant="secondary" icon={<Play size={18} aria-hidden="true" />} aria-label={`Jugar ${game.name}`}
          disabled={!canTrain || busy} onClick={onPlay}>
          Jugar
        </Button>
      ) : (
        <div className="library-locked">
          <p className="library-note">Se desbloquea en el nivel {game.unlockLevel ?? "?"} de {areaName}.</p>
          {game.trialAvailable ? (
            <Button block variant="ghost" icon={<Sparkles size={18} aria-hidden="true" />} aria-label={`Probar una vez ${game.name}`}
              disabled={!canTrain || busy} onClick={onTrial}>
              Probar una vez
            </Button>
          ) : <p className="library-note">Ya lo probaste.</p>}
        </div>
      )}
    </UiPanel>
  );
}
