import { render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ReportContentSheet, type ReportTarget } from './report-content-sheet';

const mockMutateAsync = jest.fn().mockResolvedValue({ id: 'ticket-1', ticket_number: 142 });

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: { user: { id: 'user-1' } } }),
}));

jest.mock('./api', () => ({
  useCreateReportMutation: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
}));

const target = {
  kind: 'chat_message',
  targetId: 'thread-1',
  householdId: '84848484-8484-4848-8484-848484848484',
  subtargetId: 'message-1',
  preview: 'Kurze Beispielnachricht',
} satisfies ReportTarget;

async function renderSheet(onClose = jest.fn()) {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      <ReportContentSheet target={target} onClose={onClose} />
    </SafeAreaProvider>,
  );
  return onClose;
}

describe('ReportContentSheet', () => {
  beforeEach(() => jest.clearAllMocks());

  it('zeigt sechs Gründe und verhindert das Senden ohne Auswahl', async () => {
    await renderSheet();
    expect(screen.getByRole('header', { name: 'Inhalt melden' })).toBeOnTheScreen();
    expect(screen.getAllByRole('radio')).toHaveLength(6);
    expect(screen.getByText('Kurze Beispielnachricht')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Meldung senden' })).toBeDisabled();
  });

  it('sendet Ziel und Grund an das Ticket-RPC und bestätigt den Eingang', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const onClose = await renderSheet();
    const user = userEvent.setup();
    await user.press(screen.getByRole('radio', { name: 'Belästigung' }));
    expect(screen.getByRole('radio', { name: 'Belästigung' })).toBeChecked();
    await user.press(screen.getByRole('button', { name: 'Meldung senden' }));
    await waitFor(() =>
      expect(mockMutateAsync).toHaveBeenCalledWith({
        kind: target.kind,
        targetId: target.targetId,
        householdId: target.householdId,
        subtargetId: target.subtargetId,
        reason: 'harassment',
        userId: 'user-1',
      }),
    );
    expect(onClose).toHaveBeenCalled();
    expect(alert).toHaveBeenCalledWith(
      'Meldung eingegangen',
      'Ticket #142 ist eingegangen. Das Team prüft deine Meldung.',
    );
    alert.mockRestore();
  });

  it('lässt den Nutzer einen Fehler korrigieren', async () => {
    mockMutateAsync.mockRejectedValueOnce(new Error('Netzwerkfehler'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const onClose = await renderSheet();
    const user = userEvent.setup();
    await user.press(screen.getByRole('radio', { name: 'Private Daten' }));
    await user.press(screen.getByRole('button', { name: 'Meldung senden' }));
    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith('Meldung nicht gesendet', 'Netzwerkfehler'),
    );
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Meldung senden' })).toBeEnabled();
    alert.mockRestore();
  });
});
