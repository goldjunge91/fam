import { create } from 'zustand';
import { env } from '@/lib/config/env';
import { debugWarn } from '@/lib/observability/debug-log';
import { getDeviceStorage } from '@/lib/storage/local-device-storage';

const STORAGE_KEY = 'dev.ads_enabled_override';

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

interface AdsOverrideStore {
  override: boolean | null;
  setOverride: (value: boolean | null) => void;
}

/** Laufzeit-Override fuer Werbung, ausschliesslich fuer Dev-Builds. */
export const useAdsOverrideStore = create<AdsOverrideStore>((set) => ({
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
      debugWarn('[Ads] Override konnte nicht gespeichert werden:', err);
    }
    set({ override: value });
  },
}));

/** Liefert den aktuell wirksamen Werbezustand fuer Nicht-React-Code. */
export function getAdsEnabled(): boolean {
  if (!isRuntimeOverrideAllowed()) return env.adsEnabled;
  return useAdsOverrideStore.getState().override ?? env.adsEnabled;
}

/** Reaktiver Werbezustand fuer Komponenten und Hooks. */
export function useAdsEnabled(): boolean {
  const override = useAdsOverrideStore((state) => state.override);
  if (!isRuntimeOverrideAllowed()) return env.adsEnabled;
  return override ?? env.adsEnabled;
}
