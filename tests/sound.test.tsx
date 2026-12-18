import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  pickSpanishVoice, playTone, resetSoundPreferencesCache, resolveSoundPreferences, saveSoundPreference, speak,
  toneForIndex,
} from "../src/audio/sound";
import { ExerciseTutorial } from "../src/components/ExerciseTutorial";
import type { SessionItem } from "../src/services/api";

const voice = (lang: string) => ({ lang, name: lang }) as SpeechSynthesisVoice;

class FakeUtterance {
  voice: SpeechSynthesisVoice | null = null;
  lang = "";
  rate = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

function installSpeech(voices: SpeechSynthesisVoice[]) {
  const spoken: FakeUtterance[] = [];
  const synthesis = {
    getVoices: () => voices,
    cancel: vi.fn(),
    speak: vi.fn((u: FakeUtterance) => { spoken.push(u); u.onend?.(); }),
  };
  Object.defineProperty(window, "speechSynthesis", { value: synthesis, configurable: true });
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
  return { synthesis, spoken };
}

beforeEach(() => { localStorage.clear(); resetSoundPreferencesCache(); });
afterEach(() => {
  delete (window as { speechSynthesis?: unknown }).speechSynthesis;
  vi.unstubAllGlobals();
});

describe("Voz", () => {
  it("prefiere el español rioplatense y si no hay usa cualquier español", () => {
    expect(pickSpanishVoice([voice("en-US"), voice("es-ES"), voice("es-AR")])?.lang).toBe("es-AR");
    expect(pickSpanishVoice([voice("en-US"), voice("es_ES")])?.lang).toBe("es_ES");
    expect(pickSpanishVoice([voice("en-US")])).toBeNull();
  });

  it("sin voz en español no lee y no deja esperando", async () => {
    const { synthesis } = installSpeech([voice("en-US")]);
    await speak("Hola");
    expect(synthesis.speak).not.toHaveBeenCalled();
  });

  it("lee más pausado para el supervisado y no lee si la persona apagó la voz", async () => {
    const { spoken } = installSpeech([voice("es-AR")]);
    await speak("Sacamos el pan", { slow: true });
    expect(spoken[0].text).toBe("Sacamos el pan");
    expect(spoken[0].rate).toBeLessThan(1);

    saveSoundPreference({ voice: false });
    await speak("Otra cosa");
    expect(spoken).toHaveLength(1);
  });
});

describe("Preferencias", () => {
  it("por defecto hay sonidos para todos y voz solo para el supervisado", () => {
    expect(resolveSoundPreferences(false)).toEqual({ sounds: true, voice: false });
    expect(resolveSoundPreferences(true)).toEqual({ sounds: true, voice: true });
  });

  it("lo que elige la persona se guarda en el dispositivo y manda sobre el valor por rol", () => {
    saveSoundPreference({ voice: true, sounds: false });
    resetSoundPreferencesCache();
    expect(resolveSoundPreferences(false)).toEqual({ sounds: false, voice: true });
  });
});

describe("Tonos", () => {
  it("no suenan con los sonidos apagados ni sin Web Audio", () => {
    saveSoundPreference({ sounds: false });
    expect(playTone("tap")).toBe(false);
    saveSoundPreference({ sounds: true });
    expect(playTone("tap")).toBe(false);
  });

  it("cada botón de una secuencia tiene su nota", () => {
    expect(toneForIndex(0)).not.toBe(toneForIndex(1));
    expect(toneForIndex(10)).toBe(toneForIndex(0));
    expect(toneForIndex(-1)).toBe(toneForIndex(9));
  });
});

describe("Explicación paso a paso", () => {
  const item: SessionItem = {
    sessionItemId: "demo", position: 1, exerciseCode: "N_BACK", exerciseType: "N_BACK", category: "MEMORIA_TRABAJO",
    modality: "VISUAL", difficultyLevel: 1, variantKey: "v", seed: 7, params: { n: 1 }, content: {}, instructions: "Consigna",
  };

  it("el supervisado puede escuchar la explicación", () => {
    const { spoken } = installSpeech([voice("es-AR")]);
    render(<ExerciseTutorial item={item} guided supervised />);
    fireEvent.click(screen.getByRole("button", { name: "Escuchar la explicación" }));
    expect(spoken).toHaveLength(1);
    expect(spoken[0].text.length).toBeGreaterThan(20);
  });

  it("sin voz en el dispositivo o con la voz apagada no aparece el botón", () => {
    installSpeech([voice("en-US")]);
    render(<ExerciseTutorial item={item} guided supervised />);
    expect(screen.queryByRole("button", { name: "Escuchar la explicación" })).not.toBeInTheDocument();
  });

  it("el usuario común no tiene voz salvo que la prenda", () => {
    installSpeech([voice("es-AR")]);
    const { unmount } = render(<ExerciseTutorial item={item} guided />);
    expect(screen.queryByRole("button", { name: "Escuchar la explicación" })).not.toBeInTheDocument();
    unmount();
    saveSoundPreference({ voice: true });
    render(<ExerciseTutorial item={item} guided />);
    expect(screen.getByRole("button", { name: "Escuchar la explicación" })).toBeInTheDocument();
  });
});
