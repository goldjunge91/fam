import { getAdsEnabled, useAdsOverrideStore } from './ads-override';

const mockStorageData = new Map<string, string>();

jest.mock('@/lib/storage/local-device-storage', () => ({
  getDeviceStorage: () => ({
    getString: (key: string) => mockStorageData.get(key),
    remove: (key: string) => mockStorageData.delete(key),
    set: (key: string, value: string) => mockStorageData.set(key, value),
  }),
}));

describe('ads override', () => {
  const originalAdsEnabled = process.env.EXPO_PUBLIC_ADS_ENABLED;

  beforeEach(() => {
    mockStorageData.clear();
    useAdsOverrideStore.getState().setOverride(null);
  });

  afterEach(() => {
    if (originalAdsEnabled === undefined) {
      delete process.env.EXPO_PUBLIC_ADS_ENABLED;
    } else {
      process.env.EXPO_PUBLIC_ADS_ENABLED = originalAdsEnabled;
    }
  });

  it('verwendet ohne Override das Build-Flag', () => {
    process.env.EXPO_PUBLIC_ADS_ENABLED = 'false';

    expect(getAdsEnabled()).toBe(false);
  });

  it('setzt Werbung unabhaengig vom Build-Flag sofort um', () => {
    process.env.EXPO_PUBLIC_ADS_ENABLED = 'true';

    useAdsOverrideStore.getState().setOverride(false);
    expect(getAdsEnabled()).toBe(false);

    useAdsOverrideStore.getState().setOverride(true);
    expect(getAdsEnabled()).toBe(true);
  });

  it('setzt den Override zurueck auf das Build-Flag', () => {
    process.env.EXPO_PUBLIC_ADS_ENABLED = 'false';

    useAdsOverrideStore.getState().setOverride(true);
    useAdsOverrideStore.getState().setOverride(null);

    expect(getAdsEnabled()).toBe(false);
  });

  it('ignoriert gespeicherte und gesetzte Overrides im Release-Modus (__DEV__ = false)', () => {
    const devGlobal = globalThis as unknown as { __DEV__: boolean };
    const previousDev = devGlobal.__DEV__;
    process.env.EXPO_PUBLIC_ADS_ENABLED = 'true';
    mockStorageData.set('dev.ads_enabled_override', 'false');
    devGlobal.__DEV__ = false;
    try {
      jest.isolateModules(() => {
        const mod = require('./ads-override') as typeof import('./ads-override');
        expect(mod.getAdsEnabled()).toBe(true);
        mod.useAdsOverrideStore.getState().setOverride(false);
        expect(mod.getAdsEnabled()).toBe(true);
      });
    } finally {
      devGlobal.__DEV__ = previousDev;
    }
  });
});
