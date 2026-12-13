import React from "react";
import { ArrowRight, Brain, Focus, Layers, Play, Shuffle, Sparkles } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useJourney } from "../context/JourneyContext";
import { Panel } from "./FlowScreens";
import { LevelProgress } from "../components/LevelProgress";
import { useApiData } from "../hooks/useApiData";
import { mentiaApi } from "../services/api";
import { Button, Chip, Panel as UiPanel } from "../ui";

const icons: Record<string, typeof Brain> = { ATENCION: Focus, MEMORIA_TRABAJO: Layers, MEMORIA_VISUAL: Brain, MEMORIA: Brain };

export function LibraryScreen() {
  const { categories, canTrain, begin, busy } = useJourney();
  const { setCurrentTab } = useApp();
  const performance = useApiData(mentiaApi.performance);
  const performanceOf = (code: string) => performance.data?.categories.find((c) => c.category === code);
  return (
    <Panel title="Áreas de entrenamiento" subtitle="Elegí un área para entrenar solo esa, o mezclá todas. MentIA elige las actividades según tu nivel y las va rotando.">
      {!canTrain && (
        <UiPanel as="section" tone="highlight" className="screen-section" aria-labelledby="punto-partida">
          <h2 id="punto-partida">Primero, tu punto de partida</h2>
          <p className="text-secondary">Completá la evaluación inicial para comenzar a entrenar.</p>
          <Button variant="secondary" trailing={<ArrowRight />} onClick={() => setCurrentTab("evaluacion")}>Ir a evaluación inicial</Button>
        </UiPanel>
      )}
      <UiPanel as="section" tone="highlight" className="screen-section" aria-labelledby="combinada">
        <h2 id="combinada" className="flex items-center gap-2"><Shuffle size={20} aria-hidden="true" />Sesión combinada</h2>
        <p className="text-secondary">Actividades de todas las áreas en una sola sesión, con más peso en las que tenés más para practicar.</p>
        <Button variant="secondary" icon={<Play size={18} aria-hidden="true" />} disabled={!canTrain || busy} onClick={() => begin("training")}>
          Jugar en mi nivel
        </Button>
      </UiPanel>
      <div className="library-list">
        {categories.map((c) => {
          const Icon = icons[c.code] ?? Sparkles;
          const current = performanceOf(c.code);
          return (
            <UiPanel as="section" size="md" className="library-card" key={c.code} aria-labelledby={`area-${c.code}`}>
              <div className="library-card-top">
                <span className="library-icon" aria-hidden="true"><Icon /></span>
                <Chip>{current ? `Nivel ${current.level}` : "Sin evaluar"}</Chip>
              </div>
              <h2 id={`area-${c.code}`}>{c.name}</h2>
              {current && (
                <div className="flex flex-col gap-1.5">
                  <LevelProgress value={current.progress} label={`Progreso en el nivel de ${c.name}`} />
                  <p>{current.progress}/100 puntos en este nivel</p>
                </div>
              )}
              {c.description && <p>{c.description}</p>}
              {c.mvp ? (
                <Button block variant="secondary" icon={<Play size={18} aria-hidden="true" />} aria-label={`Jugar ${c.name}`}
                  disabled={!canTrain || busy} onClick={() => begin("training", { category: c.code })}>
                  Jugar
                </Button>
              ) : (
                <p>Próximamente</p>
              )}
            </UiPanel>
          );
        })}
      </div>
    </Panel>
  );
}
