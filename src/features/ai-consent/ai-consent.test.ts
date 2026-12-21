import { Alert } from 'react-native';
import { queryClient } from '@/lib/data/query-client';
import { ensureAiConsent, readAiConsent, writeAiConsent } from './ai-consent';

const mockRead = jest.fn();
const mockRpc = jest.fn();
const mockSession = jest.fn();
const mockEq = jest.fn(() => ({ maybeSingle: mockRead }));
jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: () => ({
    auth: { getSession: mockSession },
    from: () => ({ select: () => ({ eq: mockEq }) }),
    rpc: mockRpc,
  }),
}));
jest.mock('@/lib/data/query-client', () => ({
  queryClient: { cancelQueries: jest.fn(), setQueryData: jest.fn() },
}));

describe('account AI consent', () => {
  const account = { data: { session: { user: { id: 'alice' } } } };
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession.mockResolvedValue(account);
    mockRead.mockResolvedValue({ data: null });
    mockRpc.mockResolvedValue({ error: null });
  });
  afterEach(() => jest.restoreAllMocks());

  it('uses the active version without showing another prompt', async () => {
    const prompt = jest.spyOn(Alert, 'alert');
    mockRead.mockResolvedValue({ data: { consent_version: 1, revoked_at: null } });
    await expect(ensureAiConsent('alice')).resolves.toBe(true);
    expect(mockEq).toHaveBeenCalledWith('user_id', 'alice');
    expect(prompt).not.toHaveBeenCalled();
    await writeAiConsent('alice', false);
    expect(mockRpc).toHaveBeenCalledWith('set_ai_consent', { p_granted: false, p_version: 1 });
    expect(queryClient.setQueryData).toHaveBeenCalledWith(['ai-consent', 'alice', 1], false);
  });

  it.each([
    null,
    { consent_version: 1, revoked_at: 'yesterday' },
    { consent_version: 0, revoked_at: null },
  ])('requires explicit acceptance for %j', async (data) => {
    mockRead.mockResolvedValue({ data });
    jest
      .spyOn(Alert, 'alert')
      .mockImplementation((_title, _message, buttons) => buttons?.[0]?.onPress?.());
    await expect(ensureAiConsent('alice')).resolves.toBe(false);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it('shares a prompt and waits for the grant to be saved', async () => {
    const prompt = jest
      .spyOn(Alert, 'alert')
      .mockImplementation((_title, _message, buttons) => buttons?.[1]?.onPress?.());
    await expect(
      Promise.all([ensureAiConsent('alice'), ensureAiConsent('alice')]),
    ).resolves.toEqual([true, true]);
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(mockRpc).toHaveBeenCalledWith('set_ai_consent', { p_granted: true, p_version: 1 });
  });

  it('keeps processing disabled after dismissal or failed writes', async () => {
    jest
      .spyOn(Alert, 'alert')
      .mockImplementationOnce((_title, _message, _buttons, options) => options?.onDismiss?.())
      .mockImplementation((_title, _message, buttons) => buttons?.[1]?.onPress?.());
    await expect(ensureAiConsent('alice')).resolves.toBe(false);
    mockRpc.mockResolvedValue({ error: new Error('offline') });
    await expect(ensureAiConsent('alice')).resolves.toBe(false);
    expect(queryClient.setQueryData).not.toHaveBeenCalled();
  });

  it('does not save to a different account or proceed after a read failure', async () => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await expect(writeAiConsent('bob', true)).rejects.toThrow('account_changed');
    expect(mockRpc).not.toHaveBeenCalled();
    mockRead.mockResolvedValue({ error: new Error('offline') });
    await expect(readAiConsent('alice')).rejects.toThrow('offline');
    await expect(ensureAiConsent('alice')).resolves.toBe(false);
  });
});
