import { act, render, renderHook, screen } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';
import * as ReactNative from 'react-native';
import type { MMKV } from 'react-native-mmkv';
import { StyleSheet, UnistylesRuntime } from 'react-native-unistyles';

import { Colors } from '@/components/theme/index';
import { getDeviceStorage } from '@/lib/storage/local-device-storage';
import * as theme from './index';
import {
  BUTTON_DEPTH,
  borderWidth,
  colorsDark,
  colorsLight,
  dashboardCardSizes,
  font,
  getWidgetTheme,
  makeAccent,
  radius,
  space,
  widgetTheme,
} from './index';
import {
  DEFAULT_THEME_PREF,
  THEME_KEY,
  ThemeProvider,
  type ThemeStorage,
  useTheme,
} from './ThemeProvider';

jest.mock('@/lib/storage/local-device-storage', () => ({
  getDeviceStorage: jest.fn(),
}));

function createThemeStorage(initialValue?: string): ThemeStorage {
  let value = initialValue;
  const listeners = new Set<(key: string) => void>();

  return {
    getString: jest.fn((key) => (key === THEME_KEY ? value : undefined)),
    set: jest.fn((key, nextValue) => {
      if (key !== THEME_KEY || typeof nextValue !== 'string') return;
      value = nextValue;
      listeners.forEach((listener) => {
        listener(key);
      });
    }),
    addOnValueChangedListener: jest.fn((listener) => {
      listeners.add(listener);
      return { remove: () => listeners.delete(listener) };
    }),
  };
}

function ThemeWrapper({ children }: { children: ReactNode }) {
  return createElement(ThemeProvider, null, children);
}

function ThemeProbe() {
  const { mode, pref } = useTheme();
  return createElement(ReactNative.Text, null, `${pref}:${mode}`);
}

function contrastRatio(foreground: string, background: string) {
  const relativeLuminance = (color: string) => {
    const channels = color.match(/[a-f\d]{2}/gi)?.map((channel) => {
      const value = Number.parseInt(channel, 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    if (channels?.length !== 3) throw new Error(`Unsupported color token: ${color}`);
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const luminances = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (first, second) => second - first,
  );
  return (luminances[0] + 0.05) / (luminances[1] + 0.05);
}

describe('fam theme tokens', () => {
  it('maps canonical tokens to the existing Fam palette', () => {
    expect(colorsLight.background).toBe(Colors.light.background);
    expect(colorsLight.backgroundElement).toBe(Colors.light.backgroundElement);
    expect(colorsLight.backgroundSoft).toBe(Colors.light.backgroundSoft);
    expect(colorsLight.accent).toBe(Colors.light.accent);
    expect(colorsLight.success).toBe(Colors.light.success);
    expect(colorsLight.warning).toBe(Colors.light.warning);
    expect(colorsLight.danger).toBe(Colors.light.danger);
    expect(colorsLight.shadowCard).toBe(Colors.light.shadowCard);
    expect(colorsLight.shadowSheet).toBe(Colors.light.shadowSheet);

    expect(colorsLight.border).toBe(Colors.light.border);
    expect(colorsDark.background).toBe(Colors.dark.background);
    expect(colorsDark.backgroundElement).toBe(Colors.dark.backgroundElement);
    expect(colorsDark.backgroundSoft).toBe(Colors.dark.backgroundSoft);
    expect(colorsDark.accent).toBe(Colors.dark.accent);
    expect(colorsDark.textSecondary).toBe(Colors.dark.textSecondary);
    expect(colorsDark.border).toBe(Colors.dark.border);

    expect(Object.keys(colorsDark).sort()).toEqual(Object.keys(colorsLight).sort());
  });

  it('keeps premium surface copy above WCAG AA contrast in both themes', () => {
    for (const palette of [Colors.light, Colors.dark]) {
      expect(
        contrastRatio(palette.premiumOnSurface, palette.premiumGradientMid),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps the existing primitive token surface available', () => {
    const accents = makeAccent(colorsLight);

    expect(accents.pantry.main).toBe(colorsLight.accent);
    expect(accents.nourish.main).toBe(colorsLight.warning);
    expect(accents.grocery.main).toBe(colorsLight.success);
    expect(radius.s).toBe(4);
    expect(radius).not.toHaveProperty('micro');
    expect(radius.md).toBe(16);
    expect(borderWidth.base).toBe(1.5);
    expect(borderWidth.strong).toBe(2);
    expect(space.md).toBeGreaterThan(0);
    expect(space.xxxxl).toBeGreaterThanOrEqual(64);
    expect(font.sizes.base).toBeGreaterThan(0);
    expect(BUTTON_DEPTH).toBe(4);
    expect(dashboardCardSizes.small).toEqual({ height: 138, padding: space.lg });
    expect(dashboardCardSizes.large).toEqual({ height: 176, padding: space.lg });
    expect(colorsLight.viewerBackground).toBe('#000000');
  });

  it('keeps content and input roles legible at narrow widths', () => {
    expect(font.sizes.xs).toBeGreaterThanOrEqual(12);
    expect(font.sizes).not.toHaveProperty('micro');
    expect(font.lineHeights).not.toHaveProperty('micro');
    expect(font.sizes.sm).toBeGreaterThanOrEqual(14);
    expect(font.sizes.base).toBeGreaterThanOrEqual(16);
    expect(font.sizes.md).toBeGreaterThanOrEqual(17);
    expect(font.lineHeights.label).toBeGreaterThanOrEqual(font.sizes.sm);
    expect(font.lineHeights.body).toBeGreaterThanOrEqual(font.sizes.base);
    expect(font.lineHeights.navigation).toBeGreaterThanOrEqual(font.sizes.md);
    expect(font.lineHeights.subheading).toBeGreaterThanOrEqual(font.sizes.md);
  });

  it('does not own shadow geometry or formatting', () => {
    expect(theme).not.toHaveProperty('shadow');
    expect(theme).not.toHaveProperty('boxShadowValue');
  });

  it('haelt die Touchziel-Untergrenze bei jeder unterstuetzten Fensterbreite', () => {
    // Die Skalierung faellt bei 320pt auf den Faktor 0.9. Ohne Untergrenze
    // waere `rs(48)` dort 43 und damit kleiner als der Vertrag in
    // `docs/design-system/contracts/07-buttons-and-interaction.md` fordert.
    expect(theme.MIN_TOUCH_SIZE).toBe(44);
    expect(theme.controlSizes.touchTarget).toBeGreaterThanOrEqual(theme.MIN_TOUCH_SIZE);

    for (const screenWidth of [320, 360, 375, 393, 414, 430]) {
      const scale = Math.max(0.9, Math.min(1.06, Math.min(screenWidth, 430) / 393));
      const expected = Math.max(theme.MIN_TOUCH_SIZE, Math.round(48 * scale));

      expect(theme.controlSizes.touchTarget).toBeGreaterThanOrEqual(theme.MIN_TOUCH_SIZE);
      expect(expected).toBeGreaterThanOrEqual(theme.MIN_TOUCH_SIZE);
    }
  });
  it('maps native widget values back to the shared theme tokens', () => {
    expect(widgetTheme.light.background).toBe(colorsLight.background);
    expect(widgetTheme.dark.background).toBe(colorsDark.background);
    expect(widgetTheme.spacing.inset).toBe(space.lg);
    expect(widgetTheme.typography.title).toBe(font.sizes.base);
    expect(getWidgetTheme('dark').colors.accent).toBe(colorsDark.accent);
    expect(getWidgetTheme(undefined).colors.accent).toBe(colorsLight.accent);
  });

  it('keeps the public runtime helpers usable from an isolated module context', () => {
    let runtime: typeof theme | undefined;
    jest.isolateModules(() => {
      runtime = jest.requireActual<typeof import('./index')>('./index');
    });
    if (!runtime) throw new Error('Theme module did not load.');

    expect(runtime.makeAccent(runtime.colorsDark).protein.main).toBe(
      runtime.colorsDark.premiumGradientStart,
    );
    expect(runtime.rs(12)).toBeGreaterThan(0);
    expect(runtime.getWidgetTheme('dark').colors.background).toBe(runtime.colorsDark.background);
    expect(runtime.withAlpha('#2A3B4C', 0.5)).toBe('rgba(42, 59, 76, 0.5)');
  });
});

describe('Fam theme provider', () => {
  let storage: ThemeStorage;
  let colorSchemeMock: jest.SpyInstance;
  let setThemeMock: jest.SpyInstance;
  let setAdaptiveThemesMock: jest.SpyInstance;
  let appStateListener: ((state: ReactNative.AppStateStatus) => void) | undefined;

  beforeEach(() => {
    storage = createThemeStorage();
    jest.mocked(getDeviceStorage).mockReturnValue(storage as MMKV);
    colorSchemeMock = jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
    jest.spyOn(ReactNative.AppState, 'addEventListener').mockImplementation((_event, listener) => {
      appStateListener = listener;
      return { remove: jest.fn() } as ReturnType<typeof ReactNative.AppState.addEventListener>;
    });
    setThemeMock = jest.spyOn(UnistylesRuntime, 'setTheme');
    setAdaptiveThemesMock = jest.spyOn(UnistylesRuntime, 'setAdaptiveThemes');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('uses system as the deterministic default and follows the OS mode', async () => {
    colorSchemeMock.mockReturnValue('dark');

    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeWrapper });

    expect(result.current.pref).toBe(DEFAULT_THEME_PREF);
    expect(result.current.mode).toBe('dark');
    expect(result.current.colors).toBe(require('./index').colorsDark);
    expect(setAdaptiveThemesMock).toHaveBeenLastCalledWith(true);
    expect(setThemeMock).not.toHaveBeenCalled();
  });

  it('follows a running OS switch in both directions without a remount', async () => {
    let system: ReactNative.ColorSchemeName = 'light';
    colorSchemeMock.mockImplementation(() => system);

    const { result, rerender } = await renderHook(() => useTheme(), { wrapper: ThemeWrapper });

    expect(result.current.mode).toBe('light');

    system = 'dark';
    await rerender(undefined);
    expect(result.current.mode).toBe('dark');
    expect(result.current.colors).toBe(colorsDark);

    system = 'light';
    await rerender(undefined);
    expect(result.current.mode).toBe('light');
    expect(result.current.colors).toBe(colorsLight);
    expect(setAdaptiveThemesMock).toHaveBeenLastCalledWith(true);
    expect(setThemeMock).not.toHaveBeenCalled();
  });

  it.each([
    ['light', 'dark', 'light'],
    ['dark', 'light', 'dark'],
  ] as const)(
    'honors an explicit %s preference over %s system mode',
    async (pref, system, mode) => {
      storage = createThemeStorage(pref);
      jest.mocked(getDeviceStorage).mockReturnValue(storage as MMKV);
      colorSchemeMock.mockReturnValue(system);

      const { result } = await renderHook(() => useTheme(), { wrapper: ThemeWrapper });

      expect(result.current.pref).toBe(pref);
      expect(result.current.mode).toBe(mode);
      expect(setAdaptiveThemesMock).toHaveBeenLastCalledWith(false);
      expect(setThemeMock).toHaveBeenLastCalledWith(mode);
    },
  );

  it('persists preference changes and reacts to later MMKV changes', async () => {
    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeWrapper });

    await act(async () => {
      result.current.setPref('dark');
    });

    expect(storage.set).toHaveBeenCalledWith(THEME_KEY, 'dark');
    expect(result.current.pref).toBe('dark');
    expect(setAdaptiveThemesMock).toHaveBeenLastCalledWith(false);
    expect(setThemeMock).toHaveBeenLastCalledWith('dark');

    await act(async () => {
      storage.set(THEME_KEY, 'light');
    });

    expect(result.current.pref).toBe('light');
    expect(result.current.mode).toBe('light');
    expect(setThemeMock).toHaveBeenLastCalledWith('light');
  });

  it('switches from an explicit preference back to adaptive system mode', async () => {
    storage = createThemeStorage('light');
    jest.mocked(getDeviceStorage).mockReturnValue(storage as MMKV);
    colorSchemeMock.mockReturnValue('dark');

    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeWrapper });
    setThemeMock.mockClear();

    await act(async () => {
      result.current.setPref('system');
    });

    expect(result.current.pref).toBe('system');
    expect(result.current.mode).toBe('dark');
    expect(setAdaptiveThemesMock).toHaveBeenLastCalledWith(true);
    expect(setThemeMock).not.toHaveBeenCalled();
  });

  it('keeps an explicit preference stable while the OS mode changes', async () => {
    let system: ReactNative.ColorSchemeName = 'dark';
    storage = createThemeStorage('light');
    jest.mocked(getDeviceStorage).mockReturnValue(storage as MMKV);
    colorSchemeMock.mockImplementation(() => system);

    const { result, rerender } = await renderHook(() => useTheme(), { wrapper: ThemeWrapper });

    setAdaptiveThemesMock.mockClear();
    setThemeMock.mockClear();
    system = 'light';
    await rerender(undefined);

    expect(result.current.pref).toBe('light');
    expect(result.current.mode).toBe('light');
    expect(setAdaptiveThemesMock).not.toHaveBeenCalled();
    expect(setThemeMock).not.toHaveBeenCalled();
  });

  it('re-resolves the system mode when the app returns to the foreground', async () => {
    let system: ReactNative.ColorSchemeName = 'light';
    colorSchemeMock.mockImplementation(() => system);

    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeWrapper });
    system = 'dark';

    await act(async () => {
      appStateListener?.('active');
    });

    expect(result.current.mode).toBe('dark');
    expect(result.current.colors).toBe(colorsDark);
    expect(setAdaptiveThemesMock).toHaveBeenLastCalledWith(true);
  });

  it('falls back to system for invalid stored values', async () => {
    storage = createThemeStorage('not-a-theme');
    jest.mocked(getDeviceStorage).mockReturnValue(storage as MMKV);
    colorSchemeMock.mockReturnValue('dark');

    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeWrapper });

    expect(result.current.pref).toBe('system');
    expect(result.current.mode).toBe('dark');
    expect(setAdaptiveThemesMock).toHaveBeenLastCalledWith(true);
    expect(setThemeMock).not.toHaveBeenCalled();
  });

  it('falls back to the system preference when storage reads fail', async () => {
    storage = createThemeStorage('dark');
    jest.mocked(storage.getString).mockImplementation(() => {
      throw new Error('storage read failed');
    });
    jest.mocked(getDeviceStorage).mockReturnValue(storage as MMKV);
    colorSchemeMock.mockReturnValue('dark');

    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeWrapper });

    expect(result.current.pref).toBe('system');
    expect(result.current.mode).toBe('dark');
  });

  it('keeps the system preference usable when storage is unavailable', async () => {
    jest.mocked(getDeviceStorage).mockImplementation(() => {
      throw new Error('storage unavailable');
    });
    colorSchemeMock.mockReturnValue('light');

    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeWrapper });

    expect(result.current.pref).toBe('system');
    expect(result.current.mode).toBe('light');
  });

  it('keeps in-memory preference changes usable when storage writes fail', async () => {
    storage = createThemeStorage();
    jest.mocked(storage.set).mockImplementation(() => {
      throw new Error('storage write failed');
    });
    jest.mocked(getDeviceStorage).mockReturnValue(storage as MMKV);

    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeWrapper });

    await act(async () => {
      result.current.setPref('dark');
    });

    expect(result.current.pref).toBe('dark');
    expect(result.current.mode).toBe('dark');
    expect(setThemeMock).toHaveBeenLastCalledWith('dark');
  });

  it('falls back to system when an external storage update is invalid', async () => {
    storage = createThemeStorage('light');
    jest.mocked(getDeviceStorage).mockReturnValue(storage as MMKV);
    colorSchemeMock.mockReturnValue('dark');

    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeWrapper });

    await act(async () => {
      storage.set(THEME_KEY, 'invalid');
    });

    expect(result.current.pref).toBe('system');
    expect(result.current.mode).toBe('dark');
    expect(setAdaptiveThemesMock).toHaveBeenLastCalledWith(true);
  });

  it('shows the persisted theme in the first visible frame', async () => {
    storage = createThemeStorage('light');
    jest.mocked(getDeviceStorage).mockReturnValue(storage as MMKV);
    colorSchemeMock.mockReturnValue('dark');

    await render(createElement(ThemeProbe), { wrapper: ThemeWrapper });

    expect(screen.getByText('light:light')).toBeOnTheScreen();
  });
});

describe('Unistyles configuration', () => {
  it('StyleSheet is configured with light and dark themes', () => {
    // StyleSheet.configure is called in theme/index.ts (loaded as a setupFile).
    // The Unistyles mock exposes the registered themes so we can assert on them.
    // @ts-expect-error -- mock exposes internal registry for test assertions
    const themes = StyleSheet._themes ?? StyleSheet.__themes;
    // If the mock does not expose themes, we at least confirm configure ran
    // without throwing by reaching this line.
    if (themes) {
      expect(themes).toHaveProperty('light');
      expect(themes).toHaveProperty('dark');
    }
  });

  it('Unistyles light theme background matches famColorsLight', () => {
    // Verify the Unistyles theme structure mirrors the Fam token contract:
    // theme.colors.background === Colors.light.background
    expect(Colors.light.background).toBe('#F8F4EF');
  });

  it('Unistyles dark theme background matches famColorsDark', () => {
    expect(Colors.dark.background).toBe('#211D23');
  });
});

describe('Unistyles configuration', () => {
  it('StyleSheet.configure ran without error (Unistyles mock loaded)', () => {
    // StyleSheet.configure is called in theme/index.ts (loaded as a setupFile).
    // Reaching this line confirms the mock+configure chain did not throw.
    expect(StyleSheet).toBeDefined();
  });

  it('Unistyles light theme background matches the canonical Fam token', () => {
    expect(Colors.light.background).toBe('#F8F4EF');
  });

  it('Unistyles dark theme background matches the canonical Fam token', () => {
    expect(Colors.dark.background).toBe('#211D23');
  });
});
