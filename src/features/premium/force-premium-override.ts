import { create } from 'zustand';
import { debugWarn } from '@/lib/observability/debug-log';
import { getDeviceStorage } from '@/lib/storage/local-device-storage';

const STORAGE_KEY = 'dev.force_premium_override';
const STORAGE_KEY_AI = 'dev.force_ai_override';

/**
 * Laufzeit-Override für Premium in bereits kompilierten Builds (z. B. TestFlight), in
 * denen `EXPO_PUBLIC_FORCE_PREMIUM` nicht mehr geändert werden kann. `null` bedeutet
 * "kein Override", dann gilt der zur Build-Zeit gesetzte `env.forcePremium`-Wert.
 */
function isRuntimeOverrideAllowed(): boolean {
  return typeof __DEV__ !== 'undefined' && __DEV__;
}

function readStoredOverride(): boolean | null {
  if (!isRuntimeOverrideAllowed()) return null;
  try {
    const raw = getDeviceStorage().getString(STORAGE_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return null;
  } catch {
    return null;
  }
}

function readStoredAiOverride(): boolean | null {
  if (!isRuntimeOverrideAllowed()) return null;
  try {
    const raw = getDeviceStorage().getString(STORAGE_KEY_AI);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return null;
  } catch {
    return null;
  }
}

interface ForcePremiumOverrideStore {
  override: boolean | null;
  setOverride: (value: boolean | null) => void;
}

export const useForcePremiumOverrideStore = create<ForcePremiumOverrideStore>((set) => ({
  override: readStoredOverride(),
  setOverride: (value) => {
    if (!isRuntimeOverrideAllowed()) {
      set({ override: null });
      return;
    }
    try {
      const storage = getDeviceStorage();
      if (value === null) {
        storage.remove(STORAGE_KEY);
      } else {
        storage.set(STORAGE_KEY, String(value));
      }
    } catch (err) {
      debugWarn('[Premium] Override konnte nicht gespeichert werden:', err);
    }
    set({ override: value });
  },
}));

export const useForceAiOverrideStore = create<ForcePremiumOverrideStore>((set) => ({
  override: readStoredAiOverride(),
  setOverride: (value) => {
    if (!isRuntimeOverrideAllowed()) {
      set({ override: null });
      return;
    }
    try {
      const storage = getDeviceStorage();
      if (value === null) {
        storage.remove(STORAGE_KEY_AI);
      } else {
        storage.set(STORAGE_KEY_AI, String(value));
      }
    } catch (err) {
      debugWarn('[AI] Override konnte nicht gespeichert werden:', err);
    }
    set({ override: value });
  },
}));
