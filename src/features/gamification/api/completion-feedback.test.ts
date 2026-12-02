import {
  challengeCompletionFeedbackKeysForCommand,
  completionFeedbackKeyForCommand,
  completionFeedbackKeyForInventoryConsume,
} from './completion-feedback';

const ACCOUNT_ID = 'account-1';
const HOUSEHOLD_ID = 'household-1';

function payload(rpc: string, args: Record<string, unknown>) {
  return { operationId: 'op-1', rpc, args };
}

describe('completionFeedbackKeyForCommand', () => {
  describe('aktivierende Aktionen', () => {
    it('complete_cooking_session liefert cooking-Feedback-Key', () => {
      const result = completionFeedbackKeyForCommand(
        payload('complete_cooking_session', {
          p_action: 'complete',
          p_household_id: HOUSEHOLD_ID,
          p_cooking_session_id: 'session-1',
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).toEqual({
        accountId: ACCOUNT_ID,
        scopeType: 'household',
        scopeId: HOUSEHOLD_ID,
        sourceType: 'cooking_session_completed',
        sourceCompletionId: 'session-1',
      });
    });

    it('recomplete wird ebenfalls als aktivierend behandelt', () => {
      const result = completionFeedbackKeyForCommand(
        payload('complete_cooking_session', {
          p_action: 'recomplete',
          p_household_id: HOUSEHOLD_ID,
          p_cooking_session_id: 'session-2',
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result?.sourceType).toBe('cooking_session_completed');
    });

    it('restore wird als aktivierend behandelt', () => {
      const result = completionFeedbackKeyForCommand(
        payload('complete_cooking_session', {
          p_action: 'restore',
          p_household_id: HOUSEHOLD_ID,
          p_cooking_session_id: 'session-3',
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).not.toBeNull();
    });

    it('apply_shopping_run liefert shopping-Feedback-Key', () => {
      const result = completionFeedbackKeyForCommand(
        payload('apply_shopping_run', {
          p_action: 'complete',
          p_household_id: HOUSEHOLD_ID,
          p_shopping_run_id: 'run-1',
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).toEqual({
        accountId: ACCOUNT_ID,
        scopeType: 'household',
        scopeId: HOUSEHOLD_ID,
        sourceType: 'shopping_run_completed',
        sourceCompletionId: 'run-1',
      });
    });

    it('publish_recipe liefert recipe-Feedback-Key', () => {
      const result = completionFeedbackKeyForCommand(
        payload('publish_recipe', {
          p_action: 'complete',
          p_household_id: HOUSEHOLD_ID,
          p_publication_id: 'pub-1',
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).toEqual({
        accountId: ACCOUNT_ID,
        scopeType: 'household',
        scopeId: HOUSEHOLD_ID,
        sourceType: 'recipe_contributed',
        sourceCompletionId: 'pub-1',
      });
    });

    it('save_private_meal_log liefert account-scoped Key', () => {
      const result = completionFeedbackKeyForCommand(
        payload('save_private_meal_log', {
          p_action: 'complete',
          p_meal_log_id: 'log-1',
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).toEqual({
        accountId: ACCOUNT_ID,
        scopeType: 'account',
        scopeId: ACCOUNT_ID,
        sourceType: 'private_meal_log_saved',
        sourceCompletionId: 'log-1',
      });
    });

    it('set_meal_plan_completion liest completion_id aus Serverantwort (Objekt)', () => {
      const data = { completion_id: 'cpl-1', result_code: 'accepted' };
      const result = completionFeedbackKeyForCommand(
        payload('set_meal_plan_completion', {
          p_action: 'complete',
          p_household_id: HOUSEHOLD_ID,
        }),
        data,
        ACCOUNT_ID,
      );
      expect(result?.sourceCompletionId).toBe('cpl-1');
    });

    it('set_meal_plan_completion liest completion_id aus Serverantwort (Array)', () => {
      const data = [{ completion_id: 'cpl-2' }];
      const result = completionFeedbackKeyForCommand(
        payload('set_meal_plan_completion', {
          p_action: 'complete',
          p_household_id: HOUSEHOLD_ID,
        }),
        data,
        ACCOUNT_ID,
      );
      expect(result?.sourceCompletionId).toBe('cpl-2');
    });
  });

  describe('keine Feedback-Schluessel fuer Reversals und fehlende Felder', () => {
    it('undo erzeugt null', () => {
      const result = completionFeedbackKeyForCommand(
        payload('complete_cooking_session', {
          p_action: 'undo',
          p_household_id: HOUSEHOLD_ID,
          p_cooking_session_id: 'session-1',
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).toBeNull();
    });

    it('unbekannte Aktion erzeugt null', () => {
      const result = completionFeedbackKeyForCommand(
        payload('complete_cooking_session', {
          p_action: 'other',
          p_household_id: HOUSEHOLD_ID,
          p_cooking_session_id: 'session-1',
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).toBeNull();
    });

    it('complete_cooking_session ohne household_id erzeugt null', () => {
      const result = completionFeedbackKeyForCommand(
        payload('complete_cooking_session', {
          p_action: 'complete',
          p_cooking_session_id: 'session-1',
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).toBeNull();
    });

    it('complete_cooking_session ohne session_id erzeugt null', () => {
      const result = completionFeedbackKeyForCommand(
        payload('complete_cooking_session', {
          p_action: 'complete',
          p_household_id: HOUSEHOLD_ID,
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).toBeNull();
    });

    it('apply_shopping_run ohne run_id erzeugt null', () => {
      const result = completionFeedbackKeyForCommand(
        payload('apply_shopping_run', {
          p_action: 'complete',
          p_household_id: HOUSEHOLD_ID,
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).toBeNull();
    });

    it('publish_recipe ohne publication_id erzeugt null', () => {
      const result = completionFeedbackKeyForCommand(
        payload('publish_recipe', {
          p_action: 'complete',
          p_household_id: HOUSEHOLD_ID,
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).toBeNull();
    });

    it('save_private_meal_log ohne meal_log_id erzeugt null', () => {
      const result = completionFeedbackKeyForCommand(
        payload('save_private_meal_log', {
          p_action: 'complete',
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).toBeNull();
    });

    it('set_meal_plan_completion ohne completion_id in Serverantwort erzeugt null', () => {
      const result = completionFeedbackKeyForCommand(
        payload('set_meal_plan_completion', {
          p_action: 'complete',
          p_household_id: HOUSEHOLD_ID,
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).toBeNull();
    });

    it('set_meal_plan_completion ohne household_id erzeugt null', () => {
      const result = completionFeedbackKeyForCommand(
        payload('set_meal_plan_completion', {
          p_action: 'complete',
        }),
        { completion_id: 'cpl-1' },
        ACCOUNT_ID,
      );
      expect(result).toBeNull();
    });

    it('unbekannte RPC erzeugt null', () => {
      const result = completionFeedbackKeyForCommand(
        payload('apply_gamification_command', {
          p_action: 'complete',
          p_household_id: HOUSEHOLD_ID,
        }),
        null,
        ACCOUNT_ID,
      );
      expect(result).toBeNull();
    });
  });
});

describe('completionFeedbackKeyForInventoryConsume', () => {
  it('gibt einen gueltigen Key zurueck', () => {
    const result = completionFeedbackKeyForInventoryConsume({
      accountId: ACCOUNT_ID,
      householdId: HOUSEHOLD_ID,
      consumeOperationId: 'consume-1',
    });
    expect(result).toEqual({
      accountId: ACCOUNT_ID,
      scopeType: 'household',
      scopeId: HOUSEHOLD_ID,
      sourceType: 'inventory_consumed',
      sourceCompletionId: 'consume-1',
    });
  });
});

describe('challengeCompletionFeedbackKeysForCommand', () => {
  const command = payload('complete_cooking_session', {
    p_action: 'complete',
    p_household_id: HOUSEHOLD_ID,
    p_cooking_session_id: 'session-1',
  });

  it('liefert Keys fuer neu abgeschlossene Challenges aus bestaetigter Projektion', () => {
    expect(
      challengeCompletionFeedbackKeysForCommand(
        command,
        {
          resultCode: 'accepted',
          response: {
            projectionState: 'projection_confirmed',
            newlyCompletedHouseholdChallengeInstanceIds: ['challenge-1', 'challenge-2'],
          },
        },
        ACCOUNT_ID,
      ),
    ).toEqual([
      {
        accountId: ACCOUNT_ID,
        scopeType: 'household',
        scopeId: HOUSEHOLD_ID,
        sourceType: 'household_challenge_completed',
        sourceCompletionId: 'challenge-1',
      },
      {
        accountId: ACCOUNT_ID,
        scopeType: 'household',
        scopeId: HOUSEHOLD_ID,
        sourceType: 'household_challenge_completed',
        sourceCompletionId: 'challenge-2',
      },
    ]);
  });

  it('ignoriert wartende, fehlgeschlagene oder unvollstaendige Antworten', () => {
    expect(
      challengeCompletionFeedbackKeysForCommand(
        command,
        {
          resultCode: 'projection_pending',
          response: {
            projectionState: 'projection_pending',
            newlyCompletedHouseholdChallengeInstanceIds: ['challenge-1'],
          },
        },
        ACCOUNT_ID,
      ),
    ).toEqual([]);
    expect(
      challengeCompletionFeedbackKeysForCommand(
        command,
        {
          resultCode: 'accepted',
          response: {
            projectionState: 'projection_confirmed',
            newlyCompletedHouseholdChallengeInstanceIds: [null, ''],
          },
        },
        ACCOUNT_ID,
      ),
    ).toEqual([]);
  });

  it('ignoriert Reversals und Commands ausserhalb der Household-Completions', () => {
    const confirmedResponse = {
      resultCode: 'accepted',
      response: {
        projectionState: 'projection_confirmed',
        newlyCompletedHouseholdChallengeInstanceIds: ['challenge-1'],
      },
    };
    expect(
      challengeCompletionFeedbackKeysForCommand(
        payload('complete_cooking_session', {
          ...command.args,
          p_action: 'reverse',
        }),
        confirmedResponse,
        ACCOUNT_ID,
      ),
    ).toEqual([]);
    expect(
      challengeCompletionFeedbackKeysForCommand(
        payload('apply_gamification_command', {
          p_action: 'complete',
          p_household_id: HOUSEHOLD_ID,
        }),
        confirmedResponse,
        ACCOUNT_ID,
      ),
    ).toEqual([]);
  });
});
