import { render } from '@testing-library/react-native';

import { GamificationParticipationBootstrap } from './gamification-participation-bootstrap';

const mockMutate = jest.fn();
let mockAccountId: string | null = 'account-1';
let mockHouseholdId: string | null = 'household-1';
let mockPersonal: { personal: { state: string; provisional: boolean } } | undefined = {
  personal: { state: 'disabled', provisional: false },
};
let mockPersonalError = false;
let mockHousehold: {
  membershipKnown: boolean;
  state: string | null;
  provisional: boolean;
} = { membershipKnown: true, state: 'disabled', provisional: false };

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: mockAccountId ? { user: { id: mockAccountId } } : null }),
}));

jest.mock('@/features/household/active-household-provider', () => ({
  useOptionalActiveHousehold: () =>
    mockHouseholdId ? { activeHousehold: { id: mockHouseholdId } } : null,
}));

jest.mock('@/features/gamification/hooks/use-gamification-commands', () => ({
  useGamificationParticipationCommands: () => ({ mutate: mockMutate }),
}));

jest.mock('@/features/gamification/hooks/use-gamification-participation', () => ({
  useGamificationParticipation: () => ({ data: mockPersonal, isError: mockPersonalError }),
  useHouseholdParticipation: () => ({ data: mockHousehold }),
}));

describe('GamificationParticipationBootstrap', () => {
  beforeEach(() => {
    mockAccountId = 'account-1';
    mockHouseholdId = 'household-1';
    mockPersonal = { personal: { state: 'disabled', provisional: false } };
    mockPersonalError = false;
    mockHousehold = { membershipKnown: true, state: 'disabled', provisional: false };
    mockMutate.mockReset();
  });

  it('enrolls personal and household scopes once after membership is known', async () => {
    const view = await render(<GamificationParticipationBootstrap />);

    expect(mockMutate).toHaveBeenCalledTimes(2);
    expect(mockMutate).toHaveBeenNthCalledWith(
      1,
      { action: 'enable', target: { scope: 'personal' } },
      expect.any(Object),
    );
    expect(mockMutate).toHaveBeenNthCalledWith(
      2,
      { action: 'enable', target: { scope: 'household', householdId: 'household-1' } },
      expect.any(Object),
    );

    await view.rerender(<GamificationParticipationBootstrap />);
    expect(mockMutate).toHaveBeenCalledTimes(2);
  });

  it('waits for account data and avoids commands when already enabled or provisional', async () => {
    mockPersonal = undefined;
    mockHousehold.membershipKnown = false;
    const view = await render(<GamificationParticipationBootstrap />);
    expect(mockMutate).not.toHaveBeenCalled();

    mockPersonal = { personal: { state: 'enabled', provisional: false } };
    mockHousehold.membershipKnown = true;
    mockHousehold.state = 'enabled';
    await view.rerender(<GamificationParticipationBootstrap />);
    expect(mockMutate).not.toHaveBeenCalled();

    mockPersonal = { personal: { state: 'disabled', provisional: true } };
    mockHousehold.state = null;
    mockHousehold.provisional = true;
    await view.rerender(<GamificationParticipationBootstrap />);
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('skips errored sessions and resets enrollment tracking when the account changes', async () => {
    mockPersonalError = true;
    const view = await render(<GamificationParticipationBootstrap />);
    expect(mockMutate).not.toHaveBeenCalled();

    mockPersonalError = false;
    await view.rerender(<GamificationParticipationBootstrap />);
    expect(mockMutate).toHaveBeenCalledTimes(2);

    mockAccountId = 'account-2';
    await view.rerender(<GamificationParticipationBootstrap />);
    expect(mockMutate).toHaveBeenCalledTimes(4);
  });

  it('clears a failed enrollment key so a later render can retry', async () => {
    mockMutate.mockImplementationOnce((_command, callbacks) => callbacks.onError());
    const view = await render(<GamificationParticipationBootstrap />);
    expect(mockMutate).toHaveBeenCalledTimes(2);

    await view.rerender(<GamificationParticipationBootstrap />);
    expect(mockMutate).toHaveBeenCalledTimes(3);
  });
});
