import {
  gamificationDefinitionsQueryKey,
  gamificationHouseholdChallengesQueryKey,
  gamificationHouseholdParticipationQueryKey,
  gamificationHouseholdProgressQueryKey,
  gamificationParticipationQueryKey,
  gamificationPersonalQueryKey,
  gamificationPrivateChallengesQueryKey,
} from './query-keys';

describe('Gamification query keys', () => {
  it('keeps definition keys global and account keys scoped', () => {
    expect(gamificationDefinitionsQueryKey()).toEqual(['gamification', 'definitions']);
    expect(gamificationParticipationQueryKey('account-1')).toEqual([
      'gamification',
      'participation',
      'account-1',
    ]);
    expect(gamificationPersonalQueryKey('account-1')).toEqual([
      'gamification',
      'personal',
      'account-1',
    ]);
    expect(gamificationPrivateChallengesQueryKey('account-1')).toEqual([
      'gamification',
      'private-challenges',
      'account-1',
    ]);
  });

  it('keeps household caches scoped by household and participation by both owners', () => {
    expect(gamificationHouseholdParticipationQueryKey('account-1', 'home-1')).toEqual([
      'gamification',
      'household-participation',
      'account-1',
      'home-1',
    ]);
    expect(gamificationHouseholdProgressQueryKey('home-1')).toEqual([
      'gamification',
      'household-progress',
      'home-1',
    ]);
    expect(gamificationHouseholdChallengesQueryKey('home-1')).toEqual([
      'gamification',
      'household-challenges',
      'home-1',
    ]);
  });
});
