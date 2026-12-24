import { i18n, setLanguageOverride } from '@/i18n';
import { getSupabase } from '@/lib/backend/supabase/remote-client';
import type { AssistantProposal } from '../types';
import {
  getAiCreditStatus,
  sendAssistantMessage,
  testAiModel,
  validateAssistantMealPlanProposal,
  validateAssistantRecipeProposal,
} from './assistant-api';

const mockInvoke = jest.fn();
const mockDebugWarn = jest.fn();
const mockDevModelSelection = jest.fn<
  { provider: 'openrouter' | 'groq'; model: string } | null,
  []
>();

jest.mock('@/lib/backend/supabase/remote-client', () => ({ getSupabase: jest.fn() }));
jest.mock('@/lib/observability/debug-log', () => ({
  debugWarn: (...args: unknown[]) => mockDebugWarn(...args),
}));
jest.mock('./dev-ai-model-selection', () => ({
  getDevAiModelSelection: () => mockDevModelSelection(),
}));

const meal = {
  date: '2026-11-09',
  mealSlot: 'dinner',
  recipeId: 'recipe-1',
  recipeTitle: 'Linsensuppe',
  recipeUpdatedAt: 'recipe-v1',
  portions: 4,
  rationale: 'Passt zu eurem Vorrat.',
};

const mealPlanProposal = {
  kind: 'meal_plan_proposal.v1',
  foodRulesUpdatedAt: 'rules-v2',
  foodRuleCoverage: {
    status: 'clear',
    rulesUpdatedAt: 'rules-v2',
    recipeVersions: [{ recipeId: 'recipe-1', recipeUpdatedAt: 'recipe-v1', coverageVersion: 'v1' }],
  },
  meals: [meal],
  safetyNote: 'Geprüfte Regeln wurden berücksichtigt.',
};

const shoppingItemProposal = {
  kind: 'shopping_list_item_proposal.v1',
  name: 'Hafermilch',
  quantity: 2,
  unit: 'package',
  foodRuleStatus: 'unknown',
};

const recipeDraftProposal = {
  kind: 'recipe_proposal.v1',
  title: 'Gemüsepfanne',
  servings: 2,
  ingredients: [
    { name: 'Zucchini', quantity: 1, unit: 'piece', confidence: 'high' },
    { name: 'Öl', quantity: null, unit: null, confidence: 'medium' },
  ],
  steps: ['Gemüse schneiden.', 'In einer Pfanne garen.'],
  notes: 'Nach Geschmack würzen.',
  warnings: ['Mengen prüfen.'],
};

function reply(overrides: Record<string, unknown> = {}) {
  return {
    skill: 'fam-assistant',
    requestId: 'request-1',
    model: 'test-model',
    result: {
      kind: 'assistant_reply.v1',
      text: 'Hier ist ein Vorschlag.',
      suggestions: ['Mehr Gemüse'],
      proposals: [mealPlanProposal],
      toolTrace: ['search_recipes', 'get_inventory', 'propose_meal_plan'],
    },
    ...overrides,
  };
}

describe('assistant API', () => {
  afterEach(async () => {
    await setLanguageOverride(null);
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    await i18n.changeLanguage('de');
    mockDevModelSelection.mockReturnValue(null);
    mockDevModelSelection.mockReturnValue(null);
    jest.mocked(getSupabase).mockReturnValue({
      functions: { invoke: mockInvoke },
    } as never);
  });

  it('formats a delayed reply with the language captured when the request started', async () => {
    const warning =
      'Prüfe Zutaten und Verpackungen vor dem Kochen. Die App kann die Verträglichkeit nicht garantieren.';
    await i18n.changeLanguage('de');
    mockInvoke.mockImplementationOnce(async () => {
      await i18n.changeLanguage('en');
      return {
        data: reply({
          result: {
            ...reply().result,
            language: 'en',
            proposals: [{ ...recipeDraftProposal, warnings: [warning] }],
          },
        }),
        error: null,
      };
    });

    const result = await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Was kann ich kochen?',
      history: [],
      includeHouseholdContext: true,
    });

    expect(mockInvoke).toHaveBeenCalledWith(
      'ai-gateway',
      expect.objectContaining({ body: expect.objectContaining({ language: 'de' }) }),
    );
    expect(result.result.language).toBe('de');
    expect(result.result.text).toContain('Rezeptentwurf: Gemüsepfanne');
    expect(result.result.text).toContain('Zutaten');
    expect(result.result.text).toContain('Zubereitung');
    expect(result.result.text).toContain(`Bitte beachten: ${warning}`);
  });

  it('uses the language captured by the conversation before asynchronous persistence', async () => {
    await setLanguageOverride('en');
    mockInvoke.mockResolvedValue({ data: reply(), error: null });

    await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Was kann ich kochen?',
      language: 'de',
      history: [],
      includeHouseholdContext: true,
    });

    expect(mockInvoke).toHaveBeenCalledWith(
      'ai-gateway',
      expect.objectContaining({ body: expect.objectContaining({ language: 'de' }) }),
    );
  });

  it('sends the active app language with assistant and model-test requests', async () => {
    await setLanguageOverride('en');
    mockInvoke
      .mockResolvedValueOnce({ data: reply(), error: null })
      .mockResolvedValueOnce({
        data: {
          skill: 'fam-ai-model-test',
          provider: 'groq',
          model: 'test-model',
          text: 'A quick dinner.',
          durationMs: 120,
        },
        error: null,
      })
      .mockResolvedValueOnce({ data: reply(), error: null });

    try {
      await sendAssistantMessage({
        householdId: 'household-1',
        message: 'What can I cook?',
        history: [],
        includeHouseholdContext: true,
      });
      await testAiModel({
        householdId: 'household-1',
        provider: 'groq',
        model: 'test-model',
        prompt: 'Suggest dinner.',
      });
      await setLanguageOverride('de');
      await sendAssistantMessage({
        householdId: 'household-1',
        message: 'Was kann ich kochen?',
        history: [],
        includeHouseholdContext: true,
      });
    } finally {
      await setLanguageOverride(null);
    }

    expect(mockInvoke).toHaveBeenNthCalledWith(
      1,
      'ai-gateway',
      expect.objectContaining({ body: expect.objectContaining({ language: 'en' }) }),
    );
    expect(mockInvoke).toHaveBeenNthCalledWith(2, 'ai-gateway', {
      body: expect.objectContaining({
        skill: 'fam-ai-model-test',
        householdId: 'household-1',
        provider: 'groq',
        model: 'test-model',
        prompt: 'Suggest dinner.',
        language: 'en',
      }),
    });
    expect(mockInvoke).toHaveBeenNthCalledWith(
      3,
      'ai-gateway',
      expect.objectContaining({ body: expect.objectContaining({ language: 'de' }) }),
    );
  });

  it('localizes assistant gateway errors in the active app language and keeps the gateway code', async () => {
    await setLanguageOverride('en');
    mockInvoke.mockResolvedValue({
      data: { error: 'model_not_allowed' },
      error: { message: 'gateway failed' },
    });

    try {
      const error = await sendAssistantMessage({
        householdId: 'household-1',
        message: 'What can I cook?',
        history: [],
        includeHouseholdContext: true,
      }).catch((value: unknown) => value);
      expect(error).toMatchObject({
        message: 'This AI model is currently unavailable.',
        code: 'model_not_allowed',
        retryable: false,
      });
    } finally {
      await setLanguageOverride(null);
    }
  });

  it.each([
    [
      'de',
      'Die Zutaten dieses Rezepts konnten nicht vollständig geladen werden. Öffne das Rezept und prüfe Zutatenmengen und Produktverknüpfungen. Versuche es erst nach der Korrektur erneut.',
    ],
    [
      'en',
      'The ingredients for this recipe could not be fully loaded. Open the recipe and check ingredient amounts and product links. Try again only after correcting the recipe.',
    ],
  ] as const)(
    'localizes incomplete selected recipe errors in %s without allowing retry',
    async (language, expectedMessage) => {
      await i18n.changeLanguage(language);
      mockInvoke.mockResolvedValue({
        data: { error: 'recipe_ingredients_unavailable' },
        error: new Error('gateway failed'),
      });

      const error = await sendAssistantMessage({
        householdId: 'household-1',
        message: 'Please check this recipe.',
        history: [],
        includeHouseholdContext: true,
      }).catch((value: unknown) => value);

      expect(error).toMatchObject({
        message: expectedMessage,
        code: 'recipe_ingredients_unavailable',
        retryable: false,
      });
    },
  );

  it.each([
    ['recipe_not_found', 'Dieses Rezept ist in diesem Haushalt nicht gespeichert.'],
    ['recipe_name_ambiguous', 'Mehrere gespeicherte Rezepte passen zu diesem Namen.'],
    ['recipe_lookup_incomplete', 'Ich konnte nicht alle gespeicherten Rezepte prüfen.'],
  ])('shows a recipe lookup message for %s instead of a network error', async (code, message) => {
    mockInvoke.mockResolvedValue({ data: { error: code }, error: new Error('gateway failed') });
    await expect(
      sendAssistantMessage({
        householdId: 'household-1',
        message: 'Habe ich alles für die Quiche Lorraine?',
        history: [],
        includeHouseholdContext: true,
      }),
    ).rejects.toThrow(message);
  });

  it.each(['inventory_only', 'shopping_allowed'] as const)(
    'sends the explicit recipe mode %s',
    async (recipeShoppingMode) => {
      mockInvoke.mockResolvedValue({ data: reply(), error: null });
      await sendAssistantMessage({
        householdId: 'household-1',
        message: 'Kochen',
        history: [],
        includeHouseholdContext: true,
        recipeShoppingMode,
      });
      expect(mockInvoke).toHaveBeenCalledWith('ai-gateway', {
        body: expect.objectContaining({ recipeShoppingMode }),
      });
    },
  );

  it('accepts inventory details for saved recipe references', async () => {
    const base = reply();
    mockInvoke.mockResolvedValue({
      data: {
        ...base,
        result: {
          ...base.result,
          recipeReferences: [
            {
              recipeId: 'recipe-1',
              title: 'Brokkoli-Auflauf',
              source: 'household',
              alternative: true,
              inventoryComplete: true,
              inventory: [
                {
                  id: 'recipe-1-0',
                  name: 'Brokkoli',
                  recipeQuantity: 300,
                  recipeUnit: 'g',
                  status: 'unlinked',
                  availableQuantity: null,
                  missingQuantity: 300,
                  unit: 'g',
                },
                {
                  id: 'recipe-1-1',
                  name: 'Spinat',
                  recipeQuantity: 300,
                  recipeUnit: 'g',
                  status: 'insufficient',
                  availableQuantity: 125,
                  missingQuantity: 175,
                  unit: 'g',
                },
                {
                  id: 'recipe-1-2',
                  name: 'Gouda',
                  recipeQuantity: null,
                  recipeUnit: null,
                  status: 'unknown',
                  availableQuantity: null,
                  missingQuantity: null,
                  unit: null,
                },
                {
                  id: 'recipe-1-3',
                  name: 'Paprika',
                  recipeQuantity: 300,
                  recipeUnit: 'g',
                  status: 'unknown',
                  availableQuantity: 125,
                  missingQuantity: null,
                  unit: 'g',
                },
                {
                  id: 'recipe-1-4',
                  name: 'Sahne',
                  recipeQuantity: 2,
                  recipeUnit: 'x'.repeat(137),
                  status: 'unknown',
                  availableQuantity: null,
                  missingQuantity: null,
                  unit: null,
                },
              ],
            },
          ],
        },
      },
      error: null,
    });

    const result = await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Ein gespeichertes Rezept',
      history: [],
      includeHouseholdContext: true,
    });

    expect(result.result.recipeReferences[0]?.inventory?.[0]?.missingQuantity).toBe(300);
    expect(result.result.recipeReferences[0]?.inventory?.[1]).toMatchObject({
      recipeQuantity: 300,
      availableQuantity: 125,
      missingQuantity: 175,
    });
    expect(result.result.recipeReferences[0]?.inventory?.[2]?.missingQuantity).toBeNull();
    expect(result.result.recipeReferences[0]?.inventory?.[3]).toMatchObject({
      status: 'unknown',
      recipeQuantity: 300,
      availableQuantity: 125,
      missingQuantity: null,
      unit: 'g',
    });
    expect(result.result.recipeReferences[0]?.inventory?.[4]?.recipeUnit).toBe('x'.repeat(137));
    expect(result.result.recipeReferences[0]?.alternative).toBe(true);
  });

  it('keeps the original stock result and accepts conversion rounding in an alternative', async () => {
    mockInvoke.mockResolvedValue({
      data: reply({
        result: {
          ...reply().result,
          text: '',
          language: 'de',
          recipeReferenceStatus: 'linked',
          recipeReferences: [
            {
              recipeId: 'recipe-1',
              title: 'Spinatauflauf',
              source: 'household',
              inventory: [
                {
                  id: 'recipe-1-0',
                  name: 'Spinat',
                  recipeQuantity: 300,
                  recipeUnit: 'g',
                  status: 'insufficient',
                  availableQuantity: 125,
                  missingQuantity: 175,
                  unit: 'g',
                },
              ],
            },
          ],
          proposals: [],
          recipeAlternative: {
            ...recipeDraftProposal,
            alternative: true,
            title: 'Kartoffelpfanne',
            ingredients: [
              {
                name: 'Kartoffel',
                quantity: 0.2,
                unit: 'l',
                confidence: 'high',
                inventoryCheck: {
                  status: 'sufficient',
                  availableQuantity: 0.19999999999999998,
                  missingQuantity: 0,
                  unit: 'l',
                },
              },
            ],
          },
        },
      }),
      error: null,
    });

    const result = await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Reicht der Vorrat für dieses Rezept?',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'inventory_only',
    });

    expect(result.result.text).toBe(
      'Gespeicherte Rezepte zeigen Vorrat, Fehlmengen und offene Unsicherheiten.',
    );
    expect(result.result.recipeReferences[0]?.title).toBe('Spinatauflauf');
    expect(result.result.recipeAlternative).toMatchObject({
      kind: 'recipe_proposal.v1',
      alternative: true,
      title: 'Kartoffelpfanne',
    });
    expect(result.result.proposals).toEqual([]);
  });

  it.each([
    [
      'de',
      'en',
      'linked',
      'Gespeicherte Rezepte zeigen Vorrat, Fehlmengen und offene Unsicherheiten.',
    ],
    ['en', 'de', 'linked', 'Saved recipes show stock, missing amounts, and uncertainty.'],
    [
      'de',
      'en',
      'food_rules_checked',
      'Die angezeigten Rezepte wurden mit den Lebensmittelregeln aller Mitessenden abgeglichen.',
    ],
    [
      'en',
      'de',
      'food_rules_checked',
      'We checked these recipes against the food rules for everyone sharing the meal.',
    ],
    ['en', undefined, 'linked', 'Saved recipes show stock, missing amounts, and uncertainty.'],
  ] as const)(
    'renders verified recipe status for app %s, answer %s and status %s',
    async (appLanguage, language, recipeReferenceStatus, expectedText) => {
      await i18n.changeLanguage(appLanguage);
      const base = reply();
      mockInvoke.mockResolvedValue({
        data: {
          ...base,
          result: {
            ...base.result,
            proposals: [],
            text: '',
            language,
            recipeReferenceStatus,
            recipeReferences: [{ recipeId: 'recipe-1', title: 'Reis', source: 'household' }],
          },
        },
        error: null,
      });

      const result = await sendAssistantMessage({
        householdId: 'household-1',
        message: 'What is in stock?',
        history: [],
        includeHouseholdContext: true,
      });

      expect(result.result.language).toBe(appLanguage);
      expect(result.result.text).toBe(expectedText);
      expect(result.result.recipeReferences[0]?.recipeId).toBe('recipe-1');
    },
  );

  it.each([
    ['recipe_food_rules_unavailable', 'Die Lebensmittelregeln aller Mitessenden'],
    ['inventory_recipe_unavailable', 'Bitte wähle andere Vorräte.'],
    ['recipe_shopping_choice_required', 'Bitte wähle vor dem Rezeptvorschlag'],
  ])('explains the recipe gate %s without provider fallback', async (error, message) => {
    mockInvoke.mockResolvedValue({ data: { error }, error: new Error('gateway') });
    await expect(
      sendAssistantMessage({
        householdId: 'household-1',
        message: 'Kochen',
        history: [],
        includeHouseholdContext: true,
      }),
    ).rejects.toThrow(message);
  });

  it('sends a bounded conversation with household context and parses evidence-backed proposals', async () => {
    mockInvoke.mockResolvedValue({
      data: { ...reply(), usage: { total_tokens: 124, cost: 0.002 } },
      error: null,
    });
    const history = Array.from({ length: 15 }, (_, index) => ({
      role: index % 2 === 0 ? ('user' as const) : ('assistant' as const),
      text: `Nachricht ${index}`,
    }));

    const result = await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Was essen wir?',
      history,
      includeHouseholdContext: true,
      focusedInventoryLotIds: ['lot-selected'],
    });

    expect(mockInvoke).toHaveBeenCalledWith('ai-gateway', {
      body: {
        skill: 'fam-assistant',
        householdId: 'household-1',
        language: 'de',
        message: 'Was essen wir?',
        history: history.slice(-12),
        includeHouseholdContext: true,
        focusedInventoryLotIds: ['lot-selected'],
      },
    });
    expect(result.result.proposals).toEqual([mealPlanProposal]);
    expect(result.usage).toEqual({ total_tokens: 124, cost: 0.002 });
  });

  it('limits only the sent copy of long history entries and keeps exact-limit entries intact', async () => {
    mockInvoke.mockResolvedValue({ data: reply(), error: null });
    const ingredientLines = Array.from(
      { length: 60 },
      (_, index) =>
        `• ${index + 1} g Ingredient ${index + 1} with fresh herbs (Shopping needed: 1 g; in stock: 0 g)`,
    );
    const recipeText = [
      'Recipe draft: Lentil soup',
      'Ingredients',
      ...ingredientLines,
      'Method',
      ...Array.from({ length: 50 }, (_, index) => `${index + 1}. `.padEnd(120, 'cook')),
    ].join('\n');
    const atLimit = 'x'.repeat(4_000);
    const history = [
      { role: 'assistant' as const, text: recipeText },
      { role: 'user' as const, text: atLimit },
    ];

    await sendAssistantMessage({
      householdId: 'household-1',
      message: 'What can I cook with it?',
      history,
      includeHouseholdContext: true,
    });

    const sentHistory = mockInvoke.mock.calls[0]?.[1].body.history;
    expect(sentHistory[0].text.length).toBeLessThanOrEqual(4_000);
    expect(sentHistory[0].text).toContain('Recipe draft: Lentil soup');
    expect(sentHistory[0].text).toContain('• 60 g Ingredient 60');
    expect(sentHistory[0].text).not.toContain('Shopping needed:');
    expect(sentHistory[1]).toEqual(history[1]);
    expect(history[0]?.text).toBe(recipeText);
    expect(ingredientLines.join('\n').length).toBeGreaterThan(4_000);
    expect(
      ingredientLines.map((line) => line.replace(/\s+\([^)]*\)$/, '')).join('\n').length,
    ).toBeLessThan(4_000);
  });

  it('passes automatic soon-to-use inventory focus to the gateway', async () => {
    mockInvoke.mockResolvedValue({ data: reply(), error: null });

    await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Was kann ich heute kochen?',
      history: [],
      includeHouseholdContext: true,
      inventoryFocus: 'soon_to_use',
    });

    expect(mockInvoke).toHaveBeenCalledWith('ai-gateway', {
      body: {
        skill: 'fam-assistant',
        householdId: 'household-1',
        language: 'de',
        message: 'Was kann ich heute kochen?',
        history: [],
        includeHouseholdContext: true,
        inventoryFocus: 'soon_to_use',
      },
    });
  });

  it('does not retry an invalid gateway request without its inventory focus', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: null,
      error: {
        message: 'gateway rejected request',
        context: new Response(JSON.stringify({ error: 'invalid_request' }), { status: 400 }),
      },
    });

    await expect(
      sendAssistantMessage({
        householdId: 'household-1',
        message: 'Was kann ich heute kochen?',
        history: [],
        includeHouseholdContext: true,
        inventoryFocus: 'soon_to_use',
      }),
    ).rejects.toThrow(
      'Der Assistant ist gerade nicht erreichbar. Bitte prüfe deine Verbindung und versuche es erneut.',
    );

    expect(mockDebugWarn).toHaveBeenCalledWith('[Assistant] ai-gateway request failed', {
      code: 'invalid_request',
      status: 400,
      errorType: 'object',
    });
    expect(mockInvoke).toHaveBeenCalledTimes(1);
    expect(mockInvoke).toHaveBeenCalledWith('ai-gateway', {
      body: {
        skill: 'fam-assistant',
        householdId: 'household-1',
        language: 'de',
        message: 'Was kann ich heute kochen?',
        history: [],
        includeHouseholdContext: true,
        inventoryFocus: 'soon_to_use',
      },
    });
  });

  it('logs provider failures with gateway code, status, and error type only', async () => {
    const error = Object.assign(new Error('private request details'), {
      context: new Response(JSON.stringify({ error: 'provider_unavailable' }), { status: 502 }),
    });
    mockInvoke.mockResolvedValueOnce({ data: null, error });

    await expect(
      sendAssistantMessage({
        householdId: 'household-1',
        message: 'Was kann ich heute kochen?',
        history: [],
        includeHouseholdContext: true,
        inventoryFocus: 'soon_to_use',
      }),
    ).rejects.toThrow('Die KI ist gerade nicht erreichbar. Bitte versuche es später erneut.');

    expect(mockDebugWarn).toHaveBeenCalledWith('[Assistant] ai-gateway provider request failed', {
      code: 'provider_unavailable',
      status: 502,
      errorType: 'Error',
    });
  });

  it('parses a bounded shopping item proposal and its tool trace', async () => {
    mockInvoke.mockResolvedValue({
      data: reply({
        result: {
          ...reply().result,
          proposals: [shoppingItemProposal],
          toolTrace: ['propose_shopping_list_item'],
        },
      }),
      error: null,
    });

    const result = await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Setze Hafermilch auf die Liste.',
      history: [],
      includeHouseholdContext: true,
    });

    expect(result.result.proposals).toEqual([shoppingItemProposal]);
    expect(result.result.toolTrace).toEqual(['propose_shopping_list_item']);
  });

  it('erklärt abgelehnte Rezeptmengen als erneut prüfbaren Fehler', async () => {
    mockInvoke.mockResolvedValue({
      data: { error: 'invalid_recipe_proposal' },
      error: new Error('Rejected'),
    });
    await expect(
      sendAssistantMessage({
        householdId: 'household-1',
        message: 'Was kann ich kochen?',
        history: [],
        includeHouseholdContext: true,
      }),
    ).rejects.toMatchObject({
      message:
        'Die Rezeptmengen konnten nicht zuverlässig geprüft werden. Bitte versuche es erneut.',
      retryable: true,
    });
  });

  it('weist widersprüchliche Bestandsnachweise zurück', async () => {
    mockInvoke.mockResolvedValue({
      data: reply({
        result: {
          ...reply().result,
          proposals: [
            {
              ...recipeDraftProposal,
              ingredients: [
                {
                  ...recipeDraftProposal.ingredients[0],
                  inventoryCheck: {
                    status: 'sufficient',
                    availableQuantity: -1,
                    missingQuantity: 0,
                    unit: 'piece',
                  },
                },
              ],
            },
          ],
        },
      }),
      error: null,
    });
    await expect(
      sendAssistantMessage({
        householdId: 'household-1',
        message: 'Was kann ich kochen?',
        history: [],
        includeHouseholdContext: true,
      }),
    ).rejects.toThrow('Die Antwort des Assistant hatte ein ungültiges Format.');
  });

  it('ignores an invalid optional alternative and keeps the original response', async () => {
    mockInvoke.mockResolvedValue({
      data: reply({
        result: {
          ...reply().result,
          text: '',
          recipeReferenceStatus: 'linked',
          recipeReferences: [{ recipeId: 'recipe-1', title: 'Spinatauflauf', source: 'household' }],
          proposals: [
            {
              ...recipeDraftProposal,
              alternative: true,
              ingredients: [
                {
                  name: 'Kartoffel',
                  quantity: 2,
                  unit: 'piece',
                  confidence: 'high',
                  inventoryCheck: {
                    status: 'sufficient',
                    availableQuantity: 0,
                    missingQuantity: 0,
                    unit: 'piece',
                  },
                },
              ],
            },
          ],
        },
      }),
      error: null,
    });

    const result = await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Reicht der Vorrat für dieses Rezept?',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'inventory_only',
    });
    expect(result.result.text).toBe(
      'Gespeicherte Rezepte zeigen Vorrat, Fehlmengen und offene Unsicherheiten.',
    );
    expect(result.result.recipeReferences[0]?.title).toBe('Spinatauflauf');
    expect(result.result.recipeAlternative).toBeUndefined();
  });

  it('rejects a recipe draft that claims sufficiency below the requested amount', async () => {
    mockInvoke.mockResolvedValue({
      data: reply({
        result: {
          ...reply().result,
          proposals: [
            {
              ...recipeDraftProposal,
              ingredients: [
                {
                  name: 'Kartoffel',
                  quantity: 2,
                  unit: 'piece',
                  confidence: 'high',
                  inventoryCheck: {
                    status: 'sufficient',
                    availableQuantity: 0,
                    missingQuantity: 0,
                    unit: 'piece',
                  },
                },
              ],
            },
          ],
        },
      }),
      error: null,
    });

    await expect(
      sendAssistantMessage({
        householdId: 'household-1',
        message: 'Was kann ich kochen?',
        history: [],
        includeHouseholdContext: true,
      }),
    ).rejects.toThrow('Die Antwort des Assistant hatte ein ungültiges Format.');
  });

  it('keeps gateway recipe drafts readable in the assistant reply', async () => {
    mockInvoke.mockResolvedValue({
      data: reply({
        result: {
          ...reply().result,
          text: 'Der obige Entwurf bleibt also der Vorschlag.',
          proposals: [recipeDraftProposal],
          toolTrace: ['get_inventory', 'propose_recipe'],
        },
      }),
      error: null,
    });

    const result = await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Was kann ich kochen?',
      history: [],
      includeHouseholdContext: true,
    });

    expect(result.result.text).toContain('Gemüsepfanne');
    expect(result.result.text).not.toContain('Der obige Entwurf');
    expect(result.result.text).not.toContain('obige Entwurf');
    expect(result.result.text).toMatch(/Noch nicht gespeichert|Not saved yet/);
    expect(result.result.text).toContain('Zucchini');
    expect(result.result.text).toContain(
      '• 1 Stück Zucchini (Vorrat prüfen: Menge oder Einheit unklar)',
    );
    expect(result.result.text).toContain(
      '• Öl (Menge prüfen; Vorrat prüfen: Menge oder Einheit unklar)',
    );
    expect(result.result.text).not.toContain('piece');
    expect(result.result.text).toContain('Gemüse schneiden.');
    expect(result.result.text).toContain('Mengen prüfen.');
    expect(result.result.proposals).toEqual([]);
    expect(result.result.toolTrace).toEqual(['get_inventory', 'propose_recipe']);
  });

  it.each([
    ['de', 'Bitte prüfe deinen Vorrat.'],
    ['en', 'Please check your stock.'],
  ])(
    'summarizes zero lower bounds once in %s without claiming anything is missing',
    async (language, note) => {
      await i18n.changeLanguage(language);
      const ingredients = ['A', 'B'].map((name, index) => ({
        name,
        quantity: 125,
        unit: 'g',
        confidence: 'high',
        inventoryCheck: {
          status: 'unknown',
          missingQuantity: null,
          isLowerBound: true,
          ...(index === 0
            ? {
                availableQuantity: null,
                unit: null,
                availableLowerBound: { quantity: 0, unit: 'g' },
              }
            : { availableQuantity: 0, unit: 'g' }),
        },
      }));
      mockInvoke.mockResolvedValue({
        data: reply({
          result: { ...reply().result, proposals: [{ ...recipeDraftProposal, ingredients }] },
        }),
        error: null,
      });
      const { result } = await sendAssistantMessage({
        householdId: 'household-1',
        message: 'Was kann ich kochen?',
        history: [],
        includeHouseholdContext: true,
        recipeShoppingMode: 'shopping_allowed',
      });
      expect(result.text).toContain(`• 125 g A\n• 125 g B\n${note}`);
      expect(result.text).not.toMatch(/0 g|Einkauf nötig|Shopping needed/);
    },
  );

  it.each([
    ['de', 'Spinat', 'Mindestens 125 g vorhanden; Fehlmenge unklar'],
    ['en', 'Spinach', 'At least 125 g available; shortage unclear'],
  ])(
    'keeps partial stock amounts in %s without inventing a shopping quantity',
    async (language, name, stockText) => {
      await i18n.changeLanguage(language);
      mockInvoke.mockResolvedValue({
        data: reply({
          result: {
            ...reply().result,
            proposals: [
              {
                ...recipeDraftProposal,
                ingredients: [
                  {
                    name,
                    quantity: 300,
                    unit: 'g',
                    confidence: 'high',
                    inventoryCheck: {
                      status: 'unknown',
                      availableQuantity: null,
                      missingQuantity: null,
                      unit: null,
                      isLowerBound: true,
                      availableLowerBound: { quantity: 125, unit: 'g' },
                    },
                  },
                ],
              },
            ],
          },
        }),
        error: null,
      });

      const result = await sendAssistantMessage({
        householdId: 'household-1',
        message: 'Was kann ich kochen?',
        history: [],
        includeHouseholdContext: true,
      });

      expect(result.result.text).toContain(`• 300 g ${name} (${stockText})`);
      expect(result.result.text).not.toMatch(/Einkauf nötig: 175 g|Shopping needed: 175 g/);
    },
  );

  it('zeigt geprüfte Vorratsmengen und Fehlmengen je Zutat ohne widersprüchlichen Modelltext', async () => {
    mockInvoke.mockResolvedValue({
      data: reply({
        result: {
          ...reply().result,
          text: 'Alles ist ausreichend vorhanden.',
          proposals: [
            {
              ...recipeDraftProposal,
              ingredients: [
                {
                  name: 'Salz',
                  quantity: 3,
                  unit: 'g',
                  confidence: 'high',
                  inventoryCheck: {
                    status: 'unknown',
                    availableQuantity: null,
                    missingQuantity: null,
                    unit: null,
                    availableLowerBound: { quantity: 0, unit: 'g' },
                    isLowerBound: true,
                  },
                },
                {
                  name: 'Passierte Tomaten',
                  quantity: 750,
                  unit: 'g',
                  confidence: 'high',
                  inventoryCheck: {
                    status: 'insufficient',
                    availableQuantity: 500,
                    missingQuantity: 250,
                    unit: 'g',
                  },
                },
                {
                  name: 'Zwiebel',
                  quantity: 1,
                  unit: 'piece',
                  confidence: 'high',
                  inventoryCheck: {
                    status: 'sufficient',
                    availableQuantity: 2,
                    missingQuantity: 0,
                    unit: 'piece',
                  },
                },
                {
                  name: 'Reis',
                  quantity: 2,
                  unit: 'package',
                  confidence: 'high',
                  inventoryCheck: {
                    status: 'unknown',
                    availableQuantity: null,
                    missingQuantity: null,
                    unit: null,
                  },
                },
                {
                  name: 'Öl',
                  quantity: 1,
                  unit: 'portion',
                  confidence: 'low',
                  inventoryCheck: {
                    status: 'unlinked',
                    availableQuantity: null,
                    missingQuantity: null,
                    unit: null,
                  },
                },
              ],
            },
          ],
        },
      }),
      error: null,
    });
    const result = await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Was kann ich kochen?',
      history: [],
      includeHouseholdContext: true,
    });
    expect(result.result.text).toContain(
      '• 750 g Passierte Tomaten (Einkauf nötig: 250 g; im Vorrat: 500 g)',
    );
    expect(result.result.text).toContain('• 1 Stück Zwiebel (Vorrat reicht: 2 Stück)');
    expect(result.result.text).toContain('• 3 g Salz (Bestand prüfen)');
    expect(result.result.text).not.toContain('Bitte prüfe deinen Vorrat.');
    expect(result.result.text).toContain(
      '• 2 Packungen Reis (Vorrat prüfen: Menge oder Einheit unklar)',
    );
    expect(result.result.text).toContain(
      '• 1 Portion Öl (Vorrat prüfen: Menge oder Einheit unklar)',
    );
    expect(result.result.text).not.toContain('Alles ist ausreichend vorhanden.');
  });

  it('sends the optional recipe page reference with the household request', async () => {
    mockInvoke.mockResolvedValue({ data: reply(), error: null });

    await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Wie kann ich das Rezept anpassen?',
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
    });

    expect(mockInvoke).toHaveBeenCalledWith('ai-gateway', {
      body: expect.objectContaining({
        skill: 'fam-assistant',
        householdId: 'household-1',
        pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
      }),
    });
  });

  it('omits usage when the provider returned no token or cost data', async () => {
    mockInvoke.mockResolvedValue({
      data: reply({ result: { ...reply().result, proposals: [] } }),
      error: null,
    });
    const result = await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Hallo',
      history: [],
      includeHouseholdContext: false,
    });
    expect(result.usage).toBeUndefined();
  });

  it('omits malformed non-finite usage metadata instead of exposing it to the UI', async () => {
    mockInvoke.mockResolvedValue({
      data: {
        ...reply({ result: { ...reply().result, proposals: [] } }),
        usage: {
          total_tokens: Number.NaN,
          cost: Number.POSITIVE_INFINITY,
          prompt_tokens: '12',
        },
      },
      error: null,
    });

    const result = await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Hallo',
      history: [],
      includeHouseholdContext: false,
    });

    expect(result.usage).toBeUndefined();
  });

  it.each([
    ['ai_subscription_required', 'Für den Assistant brauchst du das AI-Abo dieses Haushalts.'],
    ['ai_credit_limit_exceeded', 'Das monatliche AI-Credit-Limit ist erreicht.'],
    [
      'food_rule_snapshot_incomplete',
      'Die Lebensmittelregeln aller Mitessenden konnten nicht vollständig geprüft werden. Deshalb erstellt der Assistant gerade keinen Essensvorschlag.',
    ],
    [
      'food_rule_snapshot_unavailable',
      'Die Lebensmittelregeln aller Mitessenden konnten nicht vollständig geprüft werden. Deshalb erstellt der Assistant gerade keinen Essensvorschlag.',
    ],
    [
      'food_rule_snapshot_changed',
      'Mitessende oder Lebensmittelregeln haben sich während der Anfrage geändert. Bitte sende sie erneut.',
    ],
    ['model_not_allowed', 'Dieses AI-Modell ist derzeit nicht verfügbar.'],
    [
      'model_override_unavailable',
      'Die Modellauswahl ist für den gehosteten Assistant nicht freigegeben. Deaktiviere den Modell-Override in den Entwicklerwerkzeugen.',
    ],
    ['provider_invalid_json', 'Die KI konnte gerade keine passende Antwort erstellen.'],
    [
      'invalid_assistant_reply',
      'Die KI hat gerade eine ungültige Antwort geliefert. Bitte versuche es erneut.',
    ],
    [
      'provider_not_configured',
      'Der ausgewählte KI-Anbieter ist serverseitig nicht konfiguriert. Bitte wähle ein anderes Modell.',
    ],
    ['provider_invalid_response', 'Die KI konnte gerade keine passende Antwort erstellen.'],
    ['provider_empty_response', 'Die KI konnte gerade keine passende Antwort erstellen.'],
    [
      'provider_unavailable',
      'Die KI ist gerade nicht erreichbar. Bitte versuche es später erneut.',
    ],
    [
      'provider_rate_limited',
      'Die KI ist gerade stark ausgelastet. Bitte versuche es später erneut.',
    ],
    [
      'provider_request_failed',
      'Die Anfrage konnte gerade nicht verarbeitet werden. Bitte versuche es später erneut.',
    ],
  ])('maps the gateway error %s to user-facing copy', async (code, expected) => {
    mockInvoke.mockResolvedValue({ data: { error: code }, error: { message: 'gateway failed' } });
    await expect(
      sendAssistantMessage({
        householdId: 'household-1',
        message: 'Hallo',
        history: [],
        includeHouseholdContext: true,
      }),
    ).rejects.toThrow(expected);
  });

  it('marks refunded provider response errors as safe to retry', async () => {
    mockInvoke.mockResolvedValue({
      data: { error: 'provider_invalid_response' },
      error: { message: 'gateway failed' },
    });
    const error = await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Was essen wir heute?',
      history: [],
      includeHouseholdContext: true,
    }).catch((value: unknown) => value);
    expect(error).toMatchObject({
      message: 'Die KI konnte gerade keine passende Antwort erstellen.',
      retryable: true,
    });
    expect(mockDebugWarn).toHaveBeenCalledWith(
      '[Assistant] ai-gateway returned an unusable provider response',
      {
        code: 'provider_invalid_response',
        status: null,
        errorType: 'object',
      },
    );
  });

  it('distinguishes retryable invalid replies from a missing provider configuration', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { error: 'invalid_assistant_reply' },
      error: { message: 'gateway failed' },
    });
    const invalidReply = await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Hallo',
      history: [],
      includeHouseholdContext: true,
    }).catch((value: unknown) => value);
    expect(invalidReply).toMatchObject({
      message: 'Die KI hat gerade eine ungültige Antwort geliefert. Bitte versuche es erneut.',
      retryable: true,
    });

    mockInvoke.mockResolvedValueOnce({
      data: { error: 'provider_not_configured' },
      error: { message: 'gateway failed' },
    });
    const missingProvider = await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Hallo',
      history: [],
      includeHouseholdContext: true,
    }).catch((value: unknown) => value);
    expect(missingProvider).toMatchObject({
      message:
        'Der ausgewählte KI-Anbieter ist serverseitig nicht konfiguriert. Bitte wähle ein anderes Modell.',
      retryable: false,
    });
  });

  it('reads a gateway error from the response body and falls back to the invoke message', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: null,
      error: {
        message: 'request failed',
        context: new Response(JSON.stringify({ error: 'ai_credit_limit_exceeded' })),
      },
    });
    await expect(
      sendAssistantMessage({
        householdId: 'household-1',
        message: 'Hallo',
        history: [],
        includeHouseholdContext: true,
      }),
    ).rejects.toThrow('Das monatliche AI-Credit-Limit ist erreicht.');

    mockInvoke.mockResolvedValueOnce({ data: null, error: { message: 'network down' } });
    await expect(
      sendAssistantMessage({
        householdId: 'household-1',
        message: 'Hallo',
        history: [],
        includeHouseholdContext: true,
      }),
    ).rejects.toThrow(
      'Der Assistant ist gerade nicht erreichbar. Bitte prüfe deine Verbindung und versuche es erneut.',
    );

    mockInvoke.mockResolvedValueOnce({
      data: null,
      error: { message: 'bad response', context: new Response('not json') },
    });
    await expect(
      sendAssistantMessage({
        householdId: 'household-1',
        message: 'Hallo',
        history: [],
        includeHouseholdContext: true,
      }),
    ).rejects.toThrow(
      'Der Assistant ist gerade nicht erreichbar. Bitte prüfe deine Verbindung und versuche es erneut.',
    );
  });

  it.each([
    { skill: 'other' },
    { result: { ...reply().result, toolTrace: ['unknown_tool'] } },
    { result: { ...reply().result, suggestions: [5] } },
    { result: { ...reply().result, proposals: [{ kind: 'other' }] } },
    {
      result: {
        ...reply().result,
        proposals: [{ ...shoppingItemProposal, quantity: -1 }],
      },
    },
    {
      result: {
        ...reply().result,
        proposals: [{ ...shoppingItemProposal, quantity: Number.NaN }],
      },
    },
    {
      result: {
        ...reply().result,
        proposals: [{ ...shoppingItemProposal, quantity: Number.POSITIVE_INFINITY }],
      },
    },
    {
      result: {
        ...reply().result,
        proposals: [{ ...shoppingItemProposal, unit: 'box' }],
      },
    },
    {
      result: {
        ...reply().result,
        toolTrace: ['propose_shopping_list_item'],
        proposals: [{ ...shoppingItemProposal, foodRuleStatus: 'pass' }],
      },
    },
    {
      result: {
        ...reply().result,
        proposals: [
          {
            ...mealPlanProposal,
            foodRuleCoverage: { ...mealPlanProposal.foodRuleCoverage, recipeVersions: [] },
          },
        ],
      },
    },
    {
      result: {
        ...reply().result,
        proposals: [
          {
            ...mealPlanProposal,
            meals: [{ ...meal, date: '2026-02-30' }],
          },
        ],
      },
    },
    {
      result: {
        ...reply().result,
        proposals: [
          {
            ...mealPlanProposal,
            meals: [{ ...meal, portions: -1 }],
          },
        ],
      },
    },
    {
      result: {
        ...reply().result,
        proposals: [
          {
            ...mealPlanProposal,
            meals: [{ ...meal, portions: 13 }],
          },
        ],
      },
    },
    {
      result: {
        ...reply().result,
        proposals: [
          {
            ...mealPlanProposal,
            meals: [{ ...meal, portions: 0 }],
          },
        ],
      },
    },
    {
      result: {
        ...reply().result,
        proposals: [
          {
            kind: 'ingredient_swap_proposal.v1',
            foodRulesUpdatedAt: null,
            foodRuleCoverage: {
              status: 'clear',
              rulesUpdatedAt: null,
              recipeVersions: [{ recipeId: 'other', recipeUpdatedAt: 'v1', coverageVersion: 'v1' }],
            },
            recipeId: 'recipe-1',
            recipeTitle: 'Suppe',
            ingredientName: 'Milch',
            replacement: 'Haferdrink',
            rationale: 'Passt',
            safetyNote: 'Zutat prüfen',
          },
        ],
      },
    },
  ])('rejects malformed assistant reply payloads', async (overrides) => {
    mockInvoke.mockResolvedValue({ data: reply(overrides), error: null });
    await expect(
      sendAssistantMessage({
        householdId: 'household-1',
        message: 'Hallo',
        history: [],
        includeHouseholdContext: true,
      }),
    ).rejects.toThrow('Die Antwort des Assistant hatte ein ungültiges Format.');
  });

  it('reads a FunctionsHttpError body without relying on the global Response constructor', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: null,
      error: {
        name: 'FunctionsHttpError',
        context: {
          status: 402,
          json: async () => ({ error: 'ai_credit_limit_exceeded' }),
        },
      },
    });

    await expect(
      sendAssistantMessage({
        householdId: 'household-1',
        message: 'Hallo',
        history: [],
        includeHouseholdContext: true,
      }),
    ).rejects.toThrow('Das monatliche AI-Credit-Limit ist erreicht.');
  });

  it('uses the locally selected provider and model only when the developer selection exists', async () => {
    mockDevModelSelection.mockReturnValue({ provider: 'groq', model: 'qwen/qwen3.8-27b' });
    mockInvoke.mockResolvedValue({ data: reply(), error: null });

    await sendAssistantMessage({
      householdId: 'household-1',
      message: 'Was essen wir?',
      history: [],
      includeHouseholdContext: true,
    });

    expect(mockInvoke).toHaveBeenCalledWith(
      'ai-gateway',
      expect.objectContaining({
        body: expect.objectContaining({
          provider: 'groq',
          model: 'qwen/qwen3.8-27b',
        }),
      }),
    );
  });

  it('tests a selected provider and model without adding household context to the test prompt', async () => {
    mockInvoke.mockResolvedValue({
      data: {
        skill: 'fam-ai-model-test',
        provider: 'groq',
        model: 'openai/gpt-oss-120b',
        text: 'Eine schnelle Linsenpfanne.',
        durationMs: 280,
        usage: { prompt_tokens: 20, completion_tokens: 12, total_tokens: 32 },
      },
      error: null,
    });

    const result = await testAiModel({
      householdId: 'household-1',
      provider: 'groq',
      model: 'openai/gpt-oss-120b',
      prompt: 'Schlage ein schnelles Gericht mit Linsen vor.',
    });

    expect(mockInvoke).toHaveBeenCalledWith('ai-gateway', {
      body: {
        skill: 'fam-ai-model-test',
        householdId: 'household-1',
        language: 'de',
        provider: 'groq',
        model: 'openai/gpt-oss-120b',
        prompt: 'Schlage ein schnelles Gericht mit Linsen vor.',
      },
    });
    expect(result).toEqual({
      provider: 'groq',
      model: 'openai/gpt-oss-120b',
      text: 'Eine schnelle Linsenpfanne.',
      durationMs: 280,
      usage: { prompt_tokens: 20, completion_tokens: 12, total_tokens: 32 },
    });
  });

  it.each([
    [
      'provider_not_configured',
      'Der Groq-API-Key fehlt in der lokalen Supabase-Functions-Umgebung.',
    ],
    [
      'model_testing_unavailable',
      'Modelltests sind nur mit der lokalen Supabase-Instanz verfügbar.',
    ],
    ['model_not_allowed', 'Dieses AI-Modell ist derzeit nicht verfügbar.'],
    ['unknown_model_error', 'Der Modelltest konnte nicht abgeschlossen werden.'],
  ])('maps local model test error %s', async (code, expected) => {
    mockInvoke.mockResolvedValue({ data: { error: code }, error: { message: 'invoke failed' } });
    await expect(
      testAiModel({ householdId: 'household-1', provider: 'groq', model: 'model', prompt: 'test' }),
    ).rejects.toThrow(expected);
  });

  it('marks missing model-test provider configuration as non-retryable', async () => {
    mockInvoke.mockResolvedValue({
      data: { error: 'provider_not_configured' },
      error: { message: 'invoke failed' },
    });
    const error = await testAiModel({
      householdId: 'household-1',
      provider: 'groq',
      model: 'model',
      prompt: 'test',
    }).catch((value: unknown) => value);
    expect(error).toMatchObject({
      message: 'Der Groq-API-Key fehlt in der lokalen Supabase-Functions-Umgebung.',
      retryable: false,
      code: 'provider_not_configured',
    });
  });

  it('validates ingredient swaps against fresh recipe evidence and reports invalid snapshots', async () => {
    const proposal = {
      kind: 'ingredient_swap_proposal.v1',
      foodRulesUpdatedAt: 'rules-v2',
      foodRuleCoverage: mealPlanProposal.foodRuleCoverage,
      recipeId: 'recipe-1',
      recipeTitle: 'Linsensuppe',
      ingredientItemId: 'ingredient-1',
      ingredientName: 'Butter',
      replacement: 'Olivenöl',
      rationale: 'Pflanzliche Alternative',
      safetyNote: 'Allergene wurden geprüft.',
    } as Extract<AssistantProposal, { kind: 'ingredient_swap_proposal.v1' }>;

    mockInvoke.mockResolvedValueOnce({
      data: { skill: 'fam-assistant-proposal-validation', valid: true },
      error: null,
    });
    await expect(
      validateAssistantRecipeProposal({ householdId: 'household-1', proposal }),
    ).resolves.toEqual({ valid: true });
    expect(mockInvoke).toHaveBeenLastCalledWith('ai-gateway', {
      body: {
        skill: 'fam-assistant-proposal-validation',
        householdId: 'household-1',
        foodRulesUpdatedAt: 'rules-v2',
        coverageRulesUpdatedAt: 'rules-v2',
        recipeIds: ['recipe-1'],
        recipeVersions: mealPlanProposal.foodRuleCoverage.recipeVersions,
      },
    });

    const staleSnapshot = {
      ...proposal,
      foodRuleCoverage: { ...proposal.foodRuleCoverage, recipeVersions: [] },
    } as unknown as typeof proposal;
    await expect(
      validateAssistantRecipeProposal({ householdId: 'household-1', proposal: staleSnapshot }),
    ).resolves.toEqual({ valid: false, reason: 'invalid_proposal_snapshot' });

    mockInvoke.mockResolvedValueOnce({
      data: { skill: 'wrong', valid: 'yes' },
      error: null,
    });
    await expect(
      validateAssistantRecipeProposal({ householdId: 'household-1', proposal }),
    ).rejects.toThrow('Der Vorschlag konnte nicht auf Aktualität geprüft werden.');
  });

  it('reads validated credit status and maps errors', async () => {
    const status = {
      creditsUsed: 3,
      creditsRemaining: 7,
      creditLimit: 10,
      warningReached: false,
      blocked: false,
    };
    mockInvoke.mockResolvedValueOnce({
      data: { skill: 'fam-ai-credit-status', status },
      error: null,
    });
    await expect(getAiCreditStatus('household-1')).resolves.toEqual(status);
    expect(mockInvoke).toHaveBeenCalledWith('ai-gateway', {
      body: { skill: 'fam-ai-credit-status', householdId: 'household-1' },
    });

    mockInvoke.mockResolvedValueOnce({ data: { skill: 'wrong', status }, error: null });
    await expect(getAiCreditStatus('household-1')).rejects.toThrow(
      'Das AI-Guthaben ist nicht verfügbar.',
    );

    mockInvoke.mockResolvedValueOnce({
      data: { error: 'ai_subscription_required' },
      error: { message: 'failed' },
    });
    await expect(getAiCreditStatus('household-1')).rejects.toThrow('ai_subscription_required');
  });

  it('validates only current, unique meal-plan evidence and sends unique recipe ids', async () => {
    const proposal = {
      ...mealPlanProposal,
      meals: [meal, { ...meal, date: '2026-11-10' }],
    } as Extract<AssistantProposal, { kind: 'meal_plan_proposal.v1' }>;
    mockInvoke.mockResolvedValueOnce({
      data: { skill: 'fam-assistant-proposal-validation', valid: true },
      error: null,
    });
    await expect(
      validateAssistantMealPlanProposal({ householdId: 'household-1', proposal }),
    ).resolves.toEqual({ valid: true });
    expect(mockInvoke).toHaveBeenLastCalledWith('ai-gateway', {
      body: {
        skill: 'fam-assistant-proposal-validation',
        householdId: 'household-1',
        foodRulesUpdatedAt: 'rules-v2',
        coverageRulesUpdatedAt: 'rules-v2',
        recipeIds: ['recipe-1'],
        recipeVersions: mealPlanProposal.foodRuleCoverage.recipeVersions,
      },
    });

    mockInvoke.mockResolvedValueOnce({
      data: { skill: 'fam-assistant-proposal-validation', valid: false, reason: 'recipe_changed' },
      error: null,
    });
    await expect(
      validateAssistantMealPlanProposal({ householdId: 'household-1', proposal }),
    ).resolves.toEqual({ valid: false, reason: 'recipe_changed' });

    const oldProposal = {
      ...proposal,
      foodRuleCoverage: undefined,
    } as unknown as Extract<AssistantProposal, { kind: 'meal_plan_proposal.v1' }>;
    await expect(
      validateAssistantMealPlanProposal({ householdId: 'household-1', proposal: oldProposal }),
    ).resolves.toEqual({ valid: false, reason: 'invalid_proposal_snapshot' });
  });
});
