import { useCallback, useSyncExternalStore } from "react";
import {
  canSpeak, playTone, resolveSoundPreferences, saveSoundPreference, speak, stopSpeaking, storedSoundPreferences,
  subscribeSoundPreferences, type SoundPreferences, type ToneName,
} from "../audio/sound";

/**
 * Sonido y voz de los juegos según las preferencias de este dispositivo. Por defecto hay sonidos para todos y voz
 * para el perfil supervisado, que además la escucha más pausada. Cualquiera lo puede cambiar en su perfil.
 */
export function useSound(supervised: boolean) {
  const stored = useSyncExternalStore(subscribeSoundPreferences, storedSoundPreferences, () => null);
  const preferences: SoundPreferences = { ...resolveSoundPreferences(supervised), ...(stored ?? {}) };

  const tone = useCallback((name: ToneName | number, ms?: number) => {
    if (preferences.sounds) playTone(name, { force: true, ms });
  }, [preferences.sounds]);

  const say = useCallback((text: string) => (
    preferences.voice ? speak(text, { slow: supervised, force: true }) : Promise.resolve()
  ), [preferences.voice, supervised]);

  return {
    ...preferences,
    voiceAvailable: canSpeak(),
    setSounds: (sounds: boolean) => saveSoundPreference({ sounds }),
    setVoice: (voice: boolean) => saveSoundPreference({ voice }),
    tone,
    say,
    stop: stopSpeaking,
  };
}
