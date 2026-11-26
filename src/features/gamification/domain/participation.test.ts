import {
  appendTimezoneRevision,
  type ConfirmedParticipationRevision,
  calculateDomainDay,
  createHouseholdParticipation,
  createPersonalParticipation,
  foldHouseholdParticipation,
  foldPersonalParticipation,
  isIanaTimezone,
  resolveTimezoneVersion,
} from './participation';

describe('Gamification participation and timezone contract', () => {
  const accountId = '11111111-1111-4111-8111-111111111111';
  const householdId = '33333333-3333-4333-8333-333333333333';

  const confirmed = (
    revision: number,
    state: 'enabled' | 'disabled',
    operationId: string,
    effectiveAt: string,
    intervals: ConfirmedParticipationRevision['intervals'],
  ): ConfirmedParticipationRevision => ({
    revision,
    state,
    operationId,
    effectiveAt,
    intervals,
  });

  it('starts Personal and Household Participation disabled with separate keys', () => {
    const personal = createPersonalParticipation(accountId);
    const household = createHouseholdParticipation(accountId, householdId);

    expect(personal).toEqual(
      expect.objectContaining({
        kind: 'personal',
        accountId,
        state: 'disabled',
        revision: 0,
        intervals: [],
      }),
    );
    expect(household).toEqual(
      expect.objectContaining({
        kind: 'household',
        accountId,
        householdId,
        state: 'disabled',
        revision: 0,
        intervals: [],
      }),
    );
    expect(foldPersonalParticipation(personal, '2026-11-24T12:00:00.000Z')).toBe(false);
    expect(foldHouseholdParticipation(household, '2026-11-24T12:00:00.000Z')).toBe(false);
  });

  it('folds only server-confirmed revisions and converges to the highest revision out of order', () => {
    const revisionOne = confirmed(
      1,
      'enabled',
      'participation-operation-1',
      '2026-11-24T12:00:00.000Z',
      [
        {
          startRevision: 1,
          startedAt: '2026-11-24T12:00:00.000Z',
          timezoneRevision: 1,
        },
      ],
    );
    const revisionTwo = confirmed(
      2,
      'disabled',
      'participation-operation-2',
      '2026-11-24T13:00:00.000Z',
      [
        {
          startRevision: 1,
          startedAt: '2026-11-24T12:00:00.000Z',
          endedAt: '2026-11-24T13:00:00.000Z',
          timezoneRevision: 1,
        },
      ],
    );
    const revisionThree = confirmed(
      3,
      'enabled',
      'participation-operation-3',
      '2026-11-24T14:00:00.000Z',
      [
        {
          startRevision: 3,
          startedAt: '2026-11-24T14:00:00.000Z',
          timezoneRevision: 1,
        },
        {
          startRevision: 1,
          startedAt: '2026-11-24T12:00:00.000Z',
          endedAt: '2026-11-24T13:00:00.000Z',
          timezoneRevision: 1,
        },
      ],
    );

    const initial = createPersonalParticipation(accountId);
    const forward = foldPersonalParticipation(
      foldPersonalParticipation(foldPersonalParticipation(initial, revisionOne), revisionTwo),
      revisionThree,
    );
    const reverse = foldPersonalParticipation(
      foldPersonalParticipation(foldPersonalParticipation(initial, revisionThree), revisionOne),
      revisionTwo,
    );

    expect(forward).toEqual(reverse);
    expect(reverse).toEqual(
      expect.objectContaining({
        state: 'enabled',
        revision: 3,
        operationId: 'participation-operation-3',
        effectiveAt: '2026-11-24T14:00:00.000Z',
        intervals: [
          {
            startRevision: 1,
            startedAt: '2026-11-24T12:00:00.000Z',
            endedAt: '2026-11-24T13:00:00.000Z',
            timezoneRevision: 1,
          },
          {
            startRevision: 3,
            startedAt: '2026-11-24T14:00:00.000Z',
            timezoneRevision: 1,
          },
        ],
      }),
    );
    expect(foldPersonalParticipation(reverse, revisionOne)).toEqual(reverse);
  });

  it('uses confirmed interval boundaries instead of the current Participation state', () => {
    const participation = foldPersonalParticipation(
      createPersonalParticipation(accountId),
      confirmed(2, 'disabled', 'participation-operation-2', '2026-11-24T13:00:00.000Z', [
        {
          startRevision: 1,
          startedAt: '2026-11-24T12:00:00.000Z',
          endedAt: '2026-11-24T13:00:00.000Z',
          timezoneRevision: 1,
        },
      ]),
    );

    expect(foldPersonalParticipation(participation, '2026-11-24T11:59:59.999Z')).toBe(false);
    expect(foldPersonalParticipation(participation, '2026-11-24T12:00:00.000Z')).toBe(true);
    expect(foldPersonalParticipation(participation, '2026-11-24T12:59:59.999Z')).toBe(true);
    expect(foldPersonalParticipation(participation, '2026-11-24T13:00:00.000Z')).toBe(false);
    expect(foldPersonalParticipation(participation, '2026-11-24T14:00:00.000Z')).toBe(false);
  });

  it('keeps Household Participation independent from Personal Participation', () => {
    const personal = foldPersonalParticipation(
      createPersonalParticipation(accountId),
      confirmed(1, 'enabled', 'personal-enable', '2026-11-24T12:00:00.000Z', [
        {
          startRevision: 1,
          startedAt: '2026-11-24T12:00:00.000Z',
          timezoneRevision: 1,
        },
      ]),
    );
    const household = createHouseholdParticipation(accountId, householdId);

    expect(foldPersonalParticipation(personal, '2026-11-24T12:01:00.000Z')).toBe(true);
    expect(foldHouseholdParticipation(household, '2026-11-24T12:01:00.000Z')).toBe(false);
  });

  it('accepts IANA zones, stores revisions, and resolves historical versions', () => {
    expect(isIanaTimezone('Europe/Berlin')).toBe(true);
    expect(isIanaTimezone('America/New_York')).toBe(true);
    expect(isIanaTimezone('not/a-timezone')).toBe(false);

    const first = appendTimezoneRevision([], {
      owner: { kind: 'account', id: accountId },
      timezoneName: 'Europe/Berlin',
      effectiveAt: '2026-11-24T12:00:00.000Z',
    });
    const second = appendTimezoneRevision(first, {
      owner: { kind: 'account', id: accountId },
      timezoneName: 'America/New_York',
      effectiveAt: '2026-11-24T13:00:00.000Z',
    });

    expect(second.map(({ revision, timezoneName }) => ({ revision, timezoneName }))).toEqual([
      { revision: 1, timezoneName: 'Europe/Berlin' },
      { revision: 2, timezoneName: 'America/New_York' },
    ]);
    expect(resolveTimezoneVersion(second, '2026-11-24T12:30:00.000Z')).toEqual(
      expect.objectContaining({ revision: 1, timezoneName: 'Europe/Berlin' }),
    );
    expect(resolveTimezoneVersion([second[1], second[0]], '2026-11-24T13:30:00.000Z')).toEqual(
      expect.objectContaining({ revision: 2, timezoneName: 'America/New_York' }),
    );
  });

  it('preserves a stored historical Domain Day after a timezone revision', () => {
    const history = appendTimezoneRevision([], {
      owner: { kind: 'account', id: accountId },
      timezoneName: 'Europe/Berlin',
      effectiveAt: '2026-11-24T00:00:00.000Z',
    });
    const later = appendTimezoneRevision(history, {
      owner: { kind: 'account', id: accountId },
      timezoneName: 'America/New_York',
      effectiveAt: '2026-11-25T00:00:00.000Z',
    });
    const occurredAt = '2026-11-24T23:30:00.000Z';

    expect(calculateDomainDay(occurredAt, history)).toBe('2026-11-25');
    expect(calculateDomainDay(occurredAt, later)).toBe('2026-11-25');
    expect(calculateDomainDay('2026-11-25T04:30:00.000Z', later)).toBe('2026-11-24');
  });

  it('rejects non-monotonic timezone revisions', () => {
    const history = appendTimezoneRevision([], {
      owner: { kind: 'household', id: householdId },
      timezoneName: 'UTC',
      effectiveAt: '2026-11-24T12:00:00.000Z',
    });

    expect(() =>
      appendTimezoneRevision(history, {
        owner: { kind: 'household', id: householdId },
        timezoneName: 'Europe/Berlin',
        effectiveAt: '2026-11-24T12:00:00.000Z',
      }),
    ).toThrow('invalid_timezone_revision');
  });
});
