import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createCustomFoodSelection } from '@/features/profile/domain/food-rules';
import { type SavedRules, saveProfileFoodRules } from '@/features/profile/food-rules-api';
import { RuleEditor } from './rule-editor';

let mockRules: SavedRules;

jest.mock('@/features/profile/food-rules-api', () => ({
  ...jest.requireActual('@/features/profile/food-rule-storage'),
  useProfileFoodRules: () => ({
    data: mockRules,
    isFetchedAfterMount: true,
  }),
  saveProfileFoodRules: jest.fn().mockResolvedValue('revision'),
}));

let client: QueryClient;

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  mockRules = { allergies: [], intolerances: [], dislikedFoods: [] };
  jest.mocked(saveProfileFoodRules).mockClear();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
  client.clear();
});

async function openEditor(childId?: string) {
  const user = userEvent.setup();
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 375, height: 812 },
        insets: { top: 0, bottom: 0, left: 0, right: 0 },
      }}>
      <QueryClientProvider client={client}>
        <RuleEditor userId="adult" childId={childId} />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
  return user;
}

it('erfordert zwei getrennte Entscheidungen für das Kind und lässt Ablehnung zu', async () => {
  const user = await openEditor('child');
  await user.press(screen.getByRole('button', { name: /Allergien bearbeiten/ }));
  await user.press(screen.getByRole('checkbox', { name: 'Erdnüsse' }));
  await user.press(screen.getByRole('button', { name: 'Auswahl übernehmen' }));
  const save = () => screen.getByRole('button', { name: 'Lebensmittelregeln speichern' });
  expect(save()).toBeDisabled();
  await fireEvent(screen.getByRole('switch', { name: /Ich darf/ }), 'valueChange', true);
  expect(save()).toBeDisabled();
  await user.press(screen.getByRole('button', { name: 'Nur Vorlieben speichern' }));
  await waitFor(() =>
    expect(saveProfileFoodRules).toHaveBeenCalledWith(
      'adult',
      expect.objectContaining({ allergies: [] }),
      expect.objectContaining({ accepted: false, childId: 'child' }),
    ),
  );
  await fireEvent(screen.getByRole('switch', { name: /Ich willige/ }), 'valueChange', true);
  expect(save()).toBeEnabled();
  await user.press(save());
  await waitFor(() =>
    expect(saveProfileFoodRules).toHaveBeenLastCalledWith(
      'adult',
      expect.objectContaining({ allergies: [{ source: 'preset', code: 'peanuts' }] }),
      expect.objectContaining({ accepted: true, guardian: true, childId: 'child' }),
    ),
  );
});

it('erlaubt eigene Abneigungen ohne Einwilligung und verlangt sie für eine neue Unverträglichkeit', async () => {
  const user = await openEditor();
  const save = () => screen.getByRole('button', { name: 'Lebensmittelregeln speichern' });
  await user.press(screen.getByRole('button', { name: /Mag ich nicht bearbeiten/ }));
  await user.type(screen.getByPlaceholderText('Lebensmittel ergänzen'), 'Oliven');
  await user.press(screen.getByRole('button', { name: 'Oliven hinzufügen' }));
  await user.press(screen.getByRole('button', { name: 'Auswahl übernehmen' }));
  expect(save()).toBeEnabled();
  expect(screen.queryByRole('switch')).toBeNull();

  await user.press(screen.getByRole('button', { name: /Unverträglichkeiten bearbeiten/ }));
  await user.press(screen.getByRole('checkbox', { name: 'Laktose' }));
  await user.press(screen.getByRole('button', { name: 'Auswahl übernehmen' }));
  expect(save()).toBeDisabled();
  await fireEvent(screen.getByRole('switch', { name: /Ich willige/ }), 'valueChange', true);
  await user.press(save());
  expect(saveProfileFoodRules).toHaveBeenCalledWith(
    'adult',
    {
      allergies: [],
      intolerances: [{ source: 'preset', code: 'lactose' }],
      dislikedFoods: [createCustomFoodSelection('Oliven')],
    },
    expect.objectContaining({ accepted: true, guardian: false }),
  );
});

it('entfernt nach bestätigtem Widerruf nur Gesundheitsangaben und erhält gespeicherte Abneigungen', async () => {
  const dislikedFoods = [createCustomFoodSelection('Pilze')];
  mockRules = {
    allergies: [{ source: 'preset', code: 'peanuts' }],
    intolerances: [{ source: 'preset', code: 'lactose' }],
    dislikedFoods,
    consent: true,
    revision: '2026-12-27T12:00:00Z',
  };
  const user = await openEditor();
  await user.press(screen.getByRole('button', { name: 'Einwilligung widerrufen' }));
  expect(saveProfileFoodRules).not.toHaveBeenCalled();
  const buttons = jest.mocked(Alert.alert).mock.calls[0][2];
  await act(async () => buttons?.find((button) => button.style === 'destructive')?.onPress?.());
  expect(saveProfileFoodRules).toHaveBeenCalledWith(
    'adult',
    { allergies: [], intolerances: [], dislikedFoods },
    expect.objectContaining({ revision: mockRules.revision }),
  );
  expect(Alert.alert).toHaveBeenLastCalledWith(
    expect.any(String),
    expect.stringContaining('Deine Einwilligung ist widerrufen'),
  );
});
