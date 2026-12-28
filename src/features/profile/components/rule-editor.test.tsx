import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { saveProfileFoodRules } from '@/features/profile/food-rules-api';
import { RuleEditor } from './rule-editor';

jest.mock('@/features/profile/food-rules-api', () => ({
  ...jest.requireActual('@/features/profile/food-rule-storage'),
  useProfileFoodRules: () => ({
    data: { allergies: [], intolerances: [], dislikedFoods: [] },
    isFetchedAfterMount: true,
  }),
  saveProfileFoodRules: jest.fn().mockResolvedValue('revision'),
}));

it('erfordert zwei getrennte Entscheidungen für das Kind und lässt Ablehnung zu', async () => {
  const user = userEvent.setup();
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const client = new QueryClient();
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 375, height: 812 },
        insets: { top: 0, bottom: 0, left: 0, right: 0 },
      }}>
      <QueryClientProvider client={client}>
        <RuleEditor userId="adult" childId="child" />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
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
  alert.mockRestore();
  client.clear();
});
