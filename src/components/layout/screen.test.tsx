import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Screen, ScreenHeader } from '@/components/layout/screen';
import { Txt } from '@/constants/ui';

/**
 * Der Zurueck-Knopf hatte zwei Fehler, die zusammen auftraten: Er erschien auf
 * Screens ohne Ziel (unter anderem der Uebersicht, weil Tab-Wechsel bei
 * `NativeTabs` in der Historie landen), und beim Antippen quittierte React
 * Navigation das mit "The action 'GO_BACK' was not handled by any navigator".
 */
let mockCanGoBack = false;
const mockBack = jest.fn();
const mockListeners: Record<string, () => void> = {};

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  router: {
    canGoBack: () => mockCanGoBack,
    back: () => mockBack(),
    replace: (href: string) => mockReplace(href),
  },
  useNavigation: () => ({
    canGoBack: () => mockCanGoBack,
    addListener: (event: string, cb: () => void) => {
      mockListeners[event] = cb;
      return () => delete mockListeners[event];
    },
  }),
}));

function renderScreen(element: React.ReactElement) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      {element}
    </SafeAreaProvider>,
  );
}

describe('Screen — Zurueck-Knopf', () => {
  beforeEach(() => {
    mockCanGoBack = false;
    mockBack.mockClear();
    mockReplace.mockClear();
  });

  it('zeigt ohne Angabe keinen Zurueck-Knopf', async () => {
    // Tab-Wurzeln wie die Uebersicht: Der frueher automatische
    // `router.canGoBack()` hat den Knopf auch dort eingeblendet, wo es nichts
    // gibt, wohin man zurueckkehren koennte.
    mockCanGoBack = true;

    const { queryByText } = await renderScreen(
      <Screen title="Übersicht">
        <Txt>Inhalt</Txt>
      </Screen>,
    );

    expect(queryByText(/^‹/)).toBeNull();
  });

  it('benennt das Ziel, statt generisch "Zurück" zu sagen', async () => {
    const { getByText, getByLabelText } = await renderScreen(
      <Screen title="Mitglieder" back={{ label: 'Einstellungen', href: '/settings' }}>
        <Txt>Inhalt</Txt>
      </Screen>,
    );

    expect(getByText('‹ Einstellungen')).toBeTruthy();
    expect(getByLabelText('Zurück zu Einstellungen')).toBeTruthy();
  });

  it('geht zurueck, wenn es eine Historie gibt', async () => {
    const { getByLabelText } = await renderScreen(
      <Screen title="Mitglieder" back={{ label: 'Einstellungen', href: '/settings' }}>
        <Txt>Inhalt</Txt>
      </Screen>,
    );

    mockCanGoBack = true;
    await fireEvent.press(getByLabelText('Zurück zu Einstellungen'));

    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('nimmt das Ausweichziel, wenn es keine Historie gibt — und loest kein GO_BACK aus', async () => {
    // Der Kern des gemeldeten Fehlers: Ein ungedecktes GO_BACK quittiert React
    // Navigation mit einer Warnung. Hier passiert stattdessen etwas Sinnvolles.
    const { getByLabelText } = await renderScreen(
      <Screen title="Mitglieder" back={{ label: 'Einstellungen', href: '/settings' }}>
        <Txt>Inhalt</Txt>
      </Screen>,
    );

    mockCanGoBack = false;
    await fireEvent.press(getByLabelText('Zurück zu Einstellungen'));

    expect(mockBack).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/settings');
  });

  it('zeigt ein Ziel ohne Ausweichroute nur bei vorhandener Historie', async () => {
    // `/household/create` wird per Redirect erreicht, wenn der Nutzer in
    // keinem Haushalt ist. Ein Ausweg nach /settings wuerde ihn von dort
    // direkt wieder hierher zurueckwerfen — also lieber kein Knopf.
    mockCanGoBack = false;
    const ohne = await renderScreen(
      <Screen title="Haushalt erstellen" back={{ label: 'Haushalte' }}>
        <Txt>Inhalt</Txt>
      </Screen>,
    );
    expect(ohne.queryByText('‹ Haushalte')).toBeNull();

    mockCanGoBack = true;
    const mit = await renderScreen(
      <Screen title="Haushalt erstellen" back={{ label: 'Haushalte' }}>
        <Txt>Inhalt</Txt>
      </Screen>,
    );
    expect(mit.getByText('‹ Haushalte')).toBeTruthy();
  });
});

describe('Screen layout variants', () => {
  beforeEach(() => {
    mockBack.mockClear();
    mockReplace.mockClear();
  });

  it('renders ScreenHeader options and routes its back action', async () => {
    const header = await renderScreen(
      <ScreenHeader title="Einkauf" subtitle="Diese Woche" back right={<Text>Bearbeiten</Text>} />,
    );

    expect(header.queryByText('Einkauf')).toBeNull();
    expect(header.queryByText('Diese Woche')).toBeNull();
    expect(header.getByRole('header', { name: 'Einkauf' })).toBeOnTheScreen();
    expect(header.getByText('Bearbeiten')).toBeTruthy();
    await fireEvent.press(header.getByLabelText('Zurück'));
    expect(mockBack).toHaveBeenCalledTimes(1);

    await header.unmount();
    const plain = await renderScreen(<ScreenHeader title="Profil" />);
    expect(plain.queryByText('Profil')).toBeNull();
    expect(plain.getByRole('header', { name: 'Profil' })).toBeOnTheScreen();
    expect(plain.queryByLabelText('Zurück')).toBeNull();
  });

  it('keeps a ScreenHeader action on the right without a back button', async () => {
    const header = await renderScreen(
      <ScreenHeader title="Profil" right={<Text>Speichern</Text>} />,
    );

    expect(header.getByText('Speichern').parent).toHaveStyle({ justifyContent: 'flex-end' });
  });

  it('hides the page title and subtitle but keeps the screen action', async () => {
    const result = await renderScreen(
      <Screen title="Rezept erstellen" subtitle="Import per Link" action={<Text>Speichern</Text>}>
        <Text>Inhalt</Text>
      </Screen>,
    );

    expect(result.queryByText('Rezept erstellen')).toBeNull();
    expect(result.queryByText('Import per Link')).toBeNull();
    expect(result.getByLabelText('Rezept erstellen')).toBeOnTheScreen();
    expect(result.getByRole('header', { name: 'Rezept erstellen' })).toBeOnTheScreen();
    expect(result.getByText('Speichern')).toBeOnTheScreen();
  });
});
