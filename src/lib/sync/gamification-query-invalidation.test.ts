import {
  gamificationDefinitionsQueryKey,
  gamificationHouseholdChallengesQueryKey,
  gamificationHouseholdParticipationQueryKey,
  gamificationHouseholdProgressQueryKey,
  gamificationParticipationQueryKey,
  gamificationPersonalQueryKey,
} from '@/features/gamification/domain/query-keys';
import { GAMIFICATION_ENTITIES, type GamificationEntity, metaOf } from '@/lib/db/entities';
import { gamificationInvalidationQueryKeys } from '@/lib/sync/gamification-query-invalidation';

/**
 * Smoke-Tests der verbindlichen Query-Praefixe (design.md Abschnitt 11.3) und
 * der Invalidierungs-Abbildung (Requirement 19.23): jede geaenderte Projection
 * erreicht ihren Query-Key, ohne private Daten in Household-Kanaele zu legen.
 */

const ACCOUNT_ID = 'account-1';
const HOUSEHOLD_ID = 'household-1';
const SCOPE = { accountId: ACCOUNT_ID, householdId: HOUSEHOLD_ID } as const;

describe('Gamification-Query-Praefixe', () => {
  it('bildet die verbindlichen Praefixe nach Design 11.3 exakt ab', () => {
    expect(gamificationDefinitionsQueryKey()).toEqual(['gamification', 'definitions']);
    expect(gamificationParticipationQueryKey(ACCOUNT_ID)).toEqual([
      'gamification',
      'participation',
      ACCOUNT_ID,
    ]);
    expect(gamificationPersonalQueryKey(ACCOUNT_ID)).toEqual([
      'gamification',
      'personal',
      ACCOUNT_ID,
    ]);
    expect(gamificationHouseholdParticipationQueryKey(ACCOUNT_ID, HOUSEHOLD_ID)).toEqual([
      'gamification',
      'household-participation',
      ACCOUNT_ID,
      HOUSEHOLD_ID,
    ]);
    expect(gamificationHouseholdProgressQueryKey(HOUSEHOLD_ID)).toEqual([
      'gamification',
      'household-progress',
      HOUSEHOLD_ID,
    ]);
    expect(gamificationHouseholdChallengesQueryKey(HOUSEHOLD_ID)).toEqual([
      'gamification',
      'household-challenges',
      HOUSEHOLD_ID,
    ]);
  });
});

describe('gamificationInvalidationQueryKeys', () => {
  it('deckt jede registrierte Gamification-Entity ab', () => {
    for (const entity of GAMIFICATION_ENTITIES) {
      const keys = gamificationInvalidationQueryKeys(entity, SCOPE);
      expect(keys.length).toBeGreaterThan(0);
      for (const key of keys) {
        expect(Array.isArray(key)).toBe(true);
        expect(key.length).toBeGreaterThan(0);
      }
    }
  });

  it('legt private Account-Daten nur auf Account-Praefixe, niemals auf Household-Kanaele', () => {
    for (const entity of GAMIFICATION_ENTITIES) {
      const scope = metaOf(entity).scope;
      const keys = gamificationInvalidationQueryKeys(entity, SCOPE).map((key) => [...key]);

      if (scope === 'account' || scope === 'global') {
        // Privacy-Grenze: Account-Daten invalidieren niemals Household-Kanaele.
        for (const key of keys) {
          expect(key).not.toContain(HOUSEHOLD_ID);
        }
      }
      if (scope === 'household') {
        // Keine Mitgliedzuordnung: Household-Projektionen enthalten keine Account-ID.
        for (const key of keys) {
          expect(key).toContain(HOUSEHOLD_ID);
          if (
            entity === 'gamification_household_timezone_versions' &&
            key[1] === 'household-participation'
          ) {
            expect(key).toContain(ACCOUNT_ID);
          } else {
            expect(key).not.toContain(ACCOUNT_ID);
          }
        }
      }
      if (scope === 'account-household') {
        for (const key of keys) {
          expect(key).toContain(ACCOUNT_ID);
          expect(key).toContain(HOUSEHOLD_ID);
        }
      }
    }
  });

  it('invalidiert Private Meal Logs ueber den bestehenden meal-logs Schluessel', () => {
    // Besitzer des Schluessels: privateMealLogsQueryKey (calorie-tracking/api.ts).
    expect(gamificationInvalidationQueryKeys('private_meal_logs', SCOPE)).toEqual([
      ['meal-logs', ACCOUNT_ID],
    ]);
    expect(gamificationInvalidationQueryKeys('gamification_private_evidence', SCOPE)).toEqual([
      ['meal-logs', ACCOUNT_ID],
    ]);
  });

  it('meldet Command- und Operations-Ledger an den Sync-Zustand', () => {
    expect(gamificationInvalidationQueryKeys('gamification_command_results', SCOPE)).toEqual([
      ['sync-status'],
    ]);
    expect(gamificationInvalidationQueryKeys('gamification_source_operations', SCOPE)).toEqual([
      ['sync-status'],
    ]);
  });

  it('bildet jede Aenderungsklasse auf ihren verbindlichen Praefix ab', () => {
    expect(gamificationInvalidationQueryKeys('gamification_xp_rules', SCOPE)).toEqual([
      ['gamification', 'definitions'],
    ]);
    expect(gamificationInvalidationQueryKeys('gamification_personal_participation', SCOPE)).toEqual(
      [['gamification', 'participation', ACCOUNT_ID]],
    );
    expect(gamificationInvalidationQueryKeys('gamification_xp_grants', SCOPE)).toEqual([
      ['gamification', 'personal', ACCOUNT_ID],
    ]);
    expect(
      gamificationInvalidationQueryKeys('gamification_household_participation', SCOPE),
    ).toEqual([['gamification', 'household-participation', ACCOUNT_ID, HOUSEHOLD_ID]]);
    expect(
      gamificationInvalidationQueryKeys('gamification_household_progress_weeks', SCOPE),
    ).toEqual([['gamification', 'household-progress', HOUSEHOLD_ID]]);
    expect(
      gamificationInvalidationQueryKeys('gamification_household_challenge_instances', SCOPE),
    ).toEqual([
      ['gamification', 'household-progress', HOUSEHOLD_ID],
      ['gamification', 'household-challenges', HOUSEHOLD_ID],
    ]);
    // Household-Zeitzonen speisen Domain Days beider Household-Projektionen.
    expect(
      gamificationInvalidationQueryKeys('gamification_household_timezone_versions', SCOPE),
    ).toEqual([
      ['gamification', 'household-participation', ACCOUNT_ID, HOUSEHOLD_ID],
      ['gamification', 'household-progress', HOUSEHOLD_ID],
      ['gamification', 'household-challenges', HOUSEHOLD_ID],
    ]);
  });

  it('verlangt fuer Household-Entities eine Household-ID', () => {
    const householdEntities = GAMIFICATION_ENTITIES.filter(
      (entity: GamificationEntity) =>
        metaOf(entity).scope !== 'account' && metaOf(entity).scope !== 'global',
    );
    expect(householdEntities.length).toBeGreaterThan(0);
    for (const entity of householdEntities) {
      expect(() => gamificationInvalidationQueryKeys(entity, { accountId: ACCOUNT_ID })).toThrow();
    }
  });
});
