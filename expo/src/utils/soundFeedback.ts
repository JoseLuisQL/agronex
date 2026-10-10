// expo/src/utils/soundFeedback.ts
// AGRONEX Enterprise Agritech OS - Retroalimentación Acústica y Sensorial Opcional (VAL-MOTION-001)
// Genera tonos acústicos discretos para guardado en cola offline y confirmación de sincronización
// Desactivado por defecto. Conmutador en Configuración del Sistema (settings.tsx).
// Cero emojis • Respeto absoluto a entornos de campo y accesibilidad auditiva.

import { useState, useEffect, useCallback } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Clave oficial de persistencia en AsyncStorage para la preferencia de sonido
 */
export const SOUND_FEEDBACK_STORAGE_KEY = '@agronex_sound_feedback_enabled';

/**
 * Tipos de eventos con retroalimentación acústica
 */
export type SoundFeedbackType = 'outbox_save' | 'sync_success';

// Estado en memoria para lecturas síncronas de alto rendimiento
let cachedSoundEnabled: boolean | null = null;
const listeners = new Set<(enabled: boolean) => void>();

// Instancia compartida de AudioContext para Web
let sharedAudioContext: any = null;

function getWebAudioContext(): any {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return null;
  }
  try {
    const AudioCtx =
      (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
      sharedAudioContext = new AudioCtx();
    }
    if (sharedAudioContext.state === 'suspended') {
      sharedAudioContext.resume().catch(() => {});
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

/**
 * Disparador de respuesta táctil (haptic) en dispositivos nativos
 */
function triggerNativeHaptic(type: SoundFeedbackType) {
  if (Platform.OS === 'web') return;
  try {
    const Haptics = require('expo-haptics');
    if (!Haptics) return;
    if (type === 'outbox_save') {
      if (Haptics.impactAsync && Haptics.ImpactFeedbackStyle) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    } else if (type === 'sync_success') {
      if (Haptics.notificationAsync && Haptics.NotificationFeedbackType) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    }
  } catch {
    // Fallback defensivo
  }
}

/**
 * Sintetiza un tono acústico puro en Web Audio API con envolvente exponencial suave
 */
function synthesizeAcousticTone(
  ctx: any,
  frequency: number,
  startTime: number,
  duration: number,
  peakVolume: number
) {
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, startTime);

    // Envolvente: ataque suave (10ms) y decaimiento exponencial
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakVolume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  } catch {
    // Ignorar errores de síntesis
  }
}

/**
 * Consulta si los efectos de sonido están habilitados.
 * Desactivado por defecto (false) conforme a la especificación.
 */
export async function isSoundFeedbackEnabled(): Promise<boolean> {
  if (cachedSoundEnabled !== null) {
    return cachedSoundEnabled;
  }
  try {
    const stored = await AsyncStorage.getItem(SOUND_FEEDBACK_STORAGE_KEY);
    // Desactivado por defecto
    cachedSoundEnabled = stored === 'true';
    return cachedSoundEnabled;
  } catch {
    cachedSoundEnabled = false;
    return false;
  }
}

/**
 * Retorna el estado en memoria de forma síncrona
 */
export function getSoundFeedbackEnabledSync(): boolean {
  return cachedSoundEnabled ?? false;
}

/**
 * Establece la preferencia de efectos de sonido y la persiste en AsyncStorage
 */
export async function setSoundFeedbackEnabled(enabled: boolean): Promise<void> {
  cachedSoundEnabled = enabled;
  try {
    await AsyncStorage.setItem(SOUND_FEEDBACK_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch (err) {
    console.warn('Error al guardar preferencia de sonido:', err);
  }
  listeners.forEach((listener) => {
    try {
      listener(enabled);
    } catch {
      // Ignorar fallos en listeners individuales
    }
  });
}

/**
 * Suscribe un callback a cambios de la preferencia de sonido
 */
export function subscribeSoundFeedback(listener: (enabled: boolean) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Reinicia el estado interno en memoria (para uso en pruebas unitarias)
 */
export function resetSoundFeedbackStateForTesting(): void {
  cachedSoundEnabled = null;
  listeners.clear();
}

/**
 * Reproduce un tono acústico discreto según el evento especificado.
 * Si options.force es true, reproduce el tono independientemente de si el sonido
 * está activo (útil para pruebas en la pantalla de Configuración).
 */
export async function playSoundFeedback(
  type: SoundFeedbackType,
  options: { force?: boolean } = {}
): Promise<void> {
  try {
    const enabled = options.force ? true : await isSoundFeedbackEnabled();
    if (!enabled) {
      return;
    }

    // Respuesta táctil en nativo
    triggerNativeHaptic(type);

    // Síntesis acústica en Web
    const ctx = getWebAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (type === 'outbox_save') {
      // Tono discreto de guardado: 587.33 Hz (D5), duración 110ms, volumen suave 0.08
      synthesizeAcousticTone(ctx, 587.33, now, 0.11, 0.08);
    } else if (type === 'sync_success') {
      // Tono de sincronización exitosa: acorde ascendente de dos notas
      // Nota 1: 587.33 Hz (D5) de 60ms
      synthesizeAcousticTone(ctx, 587.33, now, 0.06, 0.07);
      // Nota 2: 880.00 Hz (A5) de 140ms
      synthesizeAcousticTone(ctx, 880.0, now + 0.065, 0.14, 0.09);
    }
  } catch (err) {
    // La retroalimentación sensorial nunca debe interrumpir el flujo operativo
    console.warn('Error al reproducir retroalimentación acústica:', err);
  }
}

/**
 * Hook de React para consumir y conmutar la retroalimentación acústica
 */
export function useSoundFeedback() {
  const [isEnabled, setIsEnabled] = useState<boolean>(() => getSoundFeedbackEnabledSync());

  useEffect(() => {
    let isMounted = true;
    isSoundFeedbackEnabled().then((stored) => {
      if (isMounted) setIsEnabled(stored);
    });

    const unsubscribe = subscribeSoundFeedback((updated) => {
      if (isMounted) setIsEnabled(updated);
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const toggleSound = useCallback(async (value: boolean) => {
    setIsEnabled(value);
    await setSoundFeedbackEnabled(value);
  }, []);

  const playSound = useCallback(async (type: SoundFeedbackType) => {
    await playSoundFeedback(type);
  }, []);

  const playPreviewSound = useCallback(async (type: SoundFeedbackType) => {
    await playSoundFeedback(type, { force: true });
  }, []);

  return {
    isSoundEnabled: isEnabled,
    setSoundEnabled: toggleSound,
    playSound,
    playPreviewSound,
  };
}
