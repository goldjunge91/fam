import { render } from '@testing-library/react-native';

import { GamificationParticipationBootstrap } from './gamification-participation-bootstrap';

const mockMutate = jest.fn();
const mockUseHouseholdMembers = jest.fn();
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
  timezoneName: string | null;
} = {
  membershipKnown: true,
  state: 'disabled',
  provisional: false,
  timezoneName: 'Europe/Berlin',
};
let mockMembers: Array<{ user_id: string; role: string }> | undefined = [
  { user_id: 'account-1', role: 'member' },
];

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: mockAccountId ? { user: { id: mockAccountId } } : null }),
}));

jest.mock('@/features/household/active-household-provider', () => ({
  useOptionalActiveHousehold: () =>
    mockHouseholdId ? { activeHousehold: { id: mockHouseholdId } } : null,
}));

jest.mock('@/features/household/api', () => ({
  useHouseholdMembers: (...args: unknown[]) => {
    mockUseHouseholdMembers(...args);
    return { data: mockMembers };
  },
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
    mockHousehold = {
      membershipKnown: true,
      state: 'disabled',
      provisional: false,
      timezoneName: 'Europe/Berlin',
    };
    mockMembers = [{ user_id: 'account-1', role: 'member' }];
    mockMutate.mockReset();
    mockUseHouseholdMembers.mockReset();
  });

  it('enrolls personal and household scopes once after membership is known', async () => {
    const view = await render(<GamificationParticipationBootstrap />);

    expect(mockUseHouseholdMembers).toHaveBeenLastCalledWith('household-1', false);
    expect(mockMutate).toHaveBeenCalledTimes(2);
    expect(mockMutate).toHaveBeenNthCalledWith(
      1,
      { action: 'enable', target: { scope: 'personal' } },
      expect.any(Object),
    );
    expect(mockMutate).toHaveBeenNthCalledWith(
      2,
      {
        action: 'enable',
        target: {
          scope: 'household',
          householdId: 'household-1',
          initializeTimezone: false,
        },
      },
      expect.any(Object),
    );

    await view.rerender(<GamificationParticipationBootstrap />);
    expect(mockMutate).toHaveBeenCalledTimes(2);
  });

  it('waits for account data and avoids commands when already enabled or provisional', async () => {
    mockPersonal = undefined;
    mockHousehold.membershipKnown = false;
    mockHousehold.timezoneName = null;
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

  it('does not enroll a member before the household timezone exists', async () => {
    mockHousehold.timezoneName = null;

    await render(<GamificationParticipationBootstrap />);

    expect(mockMutate).toHaveBeenCalledTimes(1);
    expect(mockMutate).toHaveBeenCalledWith(
      { action: 'enable', target: { scope: 'personal' } },
      expect.any(Object),
    );
  });

  it('sets a missing household timezone before an admin enrollment', async () => {
    mockHousehold.timezoneName = null;
    mockMembers = [{ user_id: 'account-1', role: 'admin' }];

    await render(<GamificationParticipationBootstrap />);

    expect(mockUseHouseholdMembers).toHaveBeenLastCalledWith('household-1', true);
    expect(mockMutate).toHaveBeenNthCalledWith(
      2,
      {
        action: 'enable',
        target: {
          scope: 'household',
          householdId: 'household-1',
          initializeTimezone: true,
        },
      },
      expect.any(Object),
    );
  });

  it('waits for the role before initializing a missing household timezone', async () => {
    mockHousehold.timezoneName = null;
    mockMembers = undefined;
    const view = await render(<GamificationParticipationBootstrap />);

    expect(mockMutate).toHaveBeenCalledTimes(1);

    mockMembers = [{ user_id: 'account-1', role: 'admin' }];
    await view.rerender(<GamificationParticipationBootstrap />);

    expect(mockMutate).toHaveBeenCalledTimes(2);
    expect(mockMutate).toHaveBeenLastCalledWith(
      {
        action: 'enable',
        target: {
          scope: 'household',
          householdId: 'household-1',
          initializeTimezone: true,
        },
      },
      expect.any(Object),
    );
  });
});
