/**
 * Sonido y voz de los juegos. Todo sale del navegador: tonos simples con Web Audio y lectura en voz alta con la voz
 * del dispositivo (speechSynthesis), sin archivos ni servicios externos. Si el dispositivo no tiene sonido o no tiene
 * voz en español, no pasa nada: el juego sigue mostrando el texto.
 *
 * Las preferencias son de este dispositivo (como las explicaciones paso a paso), no del perfil del servidor.
 */

export interface SoundPreferences {
  /** Tonos de los juegos: botones con sonido, aviso de cambio de consigna, acierto y error. */
  sounds: boolean;
  /** Leer en voz alta consignas y movimientos. */
  voice: boolean;
}

const KEY = "mentia_sound_v1";

type Listener = () => void;
const listeners = new Set<Listener>();
let cached: Partial<SoundPreferences> | null | undefined;

function readStored(): Partial<SoundPreferences> | null {
  if (cached !== undefined) return cached;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    cached = parsed && typeof parsed === "object" ? {
      ...(typeof parsed.sounds === "boolean" ? { sounds: parsed.sounds } : {}),
      ...(typeof parsed.voice === "boolean" ? { voice: parsed.voice } : {}),
    } : null;
  } catch {
    cached = null;
  }
  return cached;
}

/** Lo que eligió la persona en este dispositivo; lo que no eligió queda sin definir y usa el valor por rol. */
export function storedSoundPreferences(): Partial<SoundPreferences> | null {
  return readStored();
}

/** Por defecto hay sonidos para todos y voz solo para el perfil supervisado. */
export function defaultSoundPreferences(supervised: boolean): SoundPreferences {
  return { sounds: true, voice: supervised };
}

export function resolveSoundPreferences(supervised: boolean): SoundPreferences {
  return { ...defaultSoundPreferences(supervised), ...(readStored() ?? {}) };
}

export function saveSoundPreference(change: Partial<SoundPreferences>) {
  cached = { ...(readStored() ?? {}), ...change };
  try { localStorage.setItem(KEY, JSON.stringify(cached)); } catch { /* sin almacenamiento: vale para esta visita */ }
  if (change.voice === false) stopSpeaking();
  listeners.forEach((listener) => listener());
}

export function subscribeSoundPreferences(listener: Listener) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Solo para tests: olvida lo leído de localStorage. */
export function resetSoundPreferencesCache() {
  cached = undefined;
}

// --- Tonos ---------------------------------------------------------------------------------------------------------

/** Tonos con nombre. Los botones de color de las secuencias usan {@link toneForIndex}. */
export type ToneName = "tap" | "success" | "error" | "notice";

const NAMED: Record<ToneName, { notes: number[]; ms: number }> = {
  tap: { notes: [660], ms: 90 },
  success: { notes: [660, 880], ms: 140 },
  error: { notes: [330, 262], ms: 170 },
  // Aviso claro y suave para un cambio de consigna: dos notas que suben.
  notice: { notes: [523, 784], ms: 260 },
};

/** Escala pentatónica: cualquier par de botones suena bien junto y se distingue fácil. */
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880];

export function toneForIndex(index: number): number {
  return SCALE[((index % SCALE.length) + SCALE.length) % SCALE.length];
}

let context: AudioContext | null = null;

function audioContext(): AudioContext | null {
  if (context) return context;
  const Ctor = typeof window !== "undefined"
    ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
    : undefined;
  if (!Ctor) return null;
  try {
    context = new Ctor();
  } catch {
    return null;
  }
  return context;
}

/**
 * Toca un tono con nombre o una frecuencia en Hz. Devuelve false si no sonó (sonidos apagados o sin Web Audio).
 * Los navegadores solo dejan sonar después de un toque de la persona: el primer tono tiene que salir de un evento.
 */
export function playTone(tone: ToneName | number, options: { force?: boolean; ms?: number } = {}): boolean {
  if (!options.force && readStored()?.sounds === false) return false;
  const ctx = audioContext();
  if (!ctx) return false;
  if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
  const { notes, ms } = typeof tone === "number" ? { notes: [tone], ms: options.ms ?? 300 } : NAMED[tone];
  const length = (options.ms ?? ms) / 1000;
  let start = ctx.currentTime;
  for (const frequency of notes) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    // Entrada y salida cortas para que no haga "clic".
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.18, start + 0.015);
    gain.gain.linearRampToValueAtTime(0, start + length);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
    start += length;
  }
  return true;
}

// --- Voz -----------------------------------------------------------------------------------------------------------

/** Orden de preferencia: primero el español rioplatense, después el latinoamericano y al final cualquier español. */
const PREFERRED_LANGS = ["es-AR", "es-UY", "es-419", "es-US", "es-MX", "es-CL", "es-CO", "es-ES"];

function synthesis(): SpeechSynthesis | null {
  return typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
}

export function pickSpanishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const normalized = (lang: string) => lang.replace("_", "-").toLowerCase();
  for (const lang of PREFERRED_LANGS) {
    const match = voices.find((v) => normalized(v.lang) === lang.toLowerCase());
    if (match) return match;
  }
  return voices.find((v) => normalized(v.lang).startsWith("es")) ?? null;
}

/** Si el dispositivo tiene alguna voz en español. La lista de voces puede tardar en cargarse en algunos navegadores. */
export function canSpeak(): boolean {
  const speech = synthesis();
  return !!speech && pickSpanishVoice(speech.getVoices()) != null;
}

/**
 * Lee un texto en voz alta. Termina cuando la voz termina, o enseguida si no hay voz, si la persona la apagó o si
 * algo falla: quien la llama nunca se queda esperando. {@code slow} lee más pausado (perfil supervisado).
 */
export function speak(text: string, options: { slow?: boolean; force?: boolean } = {}): Promise<void> {
  const speech = synthesis();
  if (!speech || !text.trim()) return Promise.resolve();
  if (!options.force && readStored()?.voice === false) return Promise.resolve();
  const voice = pickSpanishVoice(speech.getVoices());
  if (!voice) return Promise.resolve();
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = options.slow ? 0.85 : 1;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    speech.cancel();
    speech.speak(utterance);
  });
}

export function stopSpeaking() {
  synthesis()?.cancel();
}
