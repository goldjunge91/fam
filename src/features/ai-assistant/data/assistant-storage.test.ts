import { getEncryptedAccountStorage } from '@/lib/storage/local-account-storage';
import type { AssistantThread } from '../types';
import {
  deleteAssistantThread,
  loadAssistantThreads,
  purgeAssistantThreadsForHouseholds,
  saveAssistantThreads,
} from './assistant-storage';

const values = new Map<string, string>();
const mockCloudRows: unknown[] = [];
const mockStorage = {
  getString: jest.fn((key: string) => values.get(key)),
  set: jest.fn((key: string, value: string) => values.set(key, value)),
  remove: jest.fn((key: string) => values.delete(key)),
};
const mockEqSecond = jest.fn(async () => ({ data: mockCloudRows, error: null }));
const mockEq = jest.fn(() => ({ order: mockOrder, eq: mockEqSecond, in: mockEqSecond }));
const mockOrder = jest.fn(async () => ({ data: mockCloudRows, error: null }));
const mockSelect = jest.fn(() => ({ eq: mockEq }));
const mockUpsert = jest.fn(async () => ({ error: null }));
const mockDelete = jest.fn(() => ({ eq: mockEq }));
const mockUpdateLte = jest.fn(async () => ({ error: null }));
type MockUpdateFilters = {
  is: () => MockUpdateFilters;
  lte: typeof mockUpdateLte;
};
const mockUpdateFilters: MockUpdateFilters = {
  is: jest.fn(() => mockUpdateFilters),
  lte: mockUpdateLte,
};
const mockUpdateEqSecond = jest.fn(() => mockUpdateFilters);
const mockUpdateEq = jest.fn(() => ({ eq: mockUpdateEqSecond }));
const mockUpdate = jest.fn(() => ({ eq: mockUpdateEq }));
const defaultSupabaseTable = () => ({
  select: mockSelect,
  upsert: mockUpsert,
  delete: mockDelete,
  update: mockUpdate,
});
const mockFrom = jest.fn(defaultSupabaseTable);

jest.mock('@/lib/storage/local-account-storage', () => ({
  getEncryptedAccountStorage: jest.fn(async () => mockStorage),
}));
jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: () => ({ from: mockFrom }),
}));

const validProposal = {
  kind: 'meal_plan_proposal.v1',
  foodRulesUpdatedAt: null,
  safetyNote: 'Prüft Zutaten vor dem Kochen.',
  meals: [
    {
      date: '2026-11-09',
      mealSlot: 'dinner',
      recipeId: 'recipe-1',
      recipeTitle: 'Suppe',
      recipeUpdatedAt: 'v1',
      portions: 4,
      rationale: 'Passt zum Vorrat.',
    },
  ],
};

const validShoppingItemProposal = {
  kind: 'shopping_list_item_proposal.v1',
  name: 'Hafermilch',
  quantity: 2,
  unit: 'package',
  foodRuleStatus: 'unknown',
};

const validRecipeAlternativeProposal = {
  kind: 'recipe_proposal.v1',
  alternative: true,
  title: 'Kartoffelpfanne',
  servings: 2,
  ingredients: [
    {
      name: 'Kartoffel',
      quantity: 2,
      unit: 'piece',
      confidence: 'high',
      inventoryCheck: {
        status: 'sufficient',
        availableQuantity: 3,
        missingQuantity: 0,
        unit: 'piece',
      },
    },
  ],
  steps: ['Kartoffeln garen.'],
  notes: null,
  warnings: ['Prüfe Zutaten und Verpackungen vor dem Kochen.'],
};

function thread(
  id: string,
  updatedAt: string,
  overrides: Record<string, unknown> = {},
): AssistantThread {
  return {
    id,
    title: id,
    model: 'model',
    messages: [],
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt,
    ...overrides,
  } as AssistantThread;
}

describe('assistant account storage', () => {
  beforeEach(() => {
    values.clear();
    mockCloudRows.length = 0;
    jest.clearAllMocks();
    mockFrom.mockImplementation(defaultSupabaseTable);
    jest.mocked(getEncryptedAccountStorage).mockResolvedValue(mockStorage as never);
  });

  it('entfernt Chat-Caches nur fuer verlorene Haushalte und alte Migrationen', async () => {
    values.set('ai-assistant.threads.v2.hh-a', 'verloren');
    values.set('ai-assistant.threads.v2.hh-b', 'erhalten');
    values.set('ai-assistant.threads.v2.legacy-household', 'hh-a');
    values.set('ai-assistant.threads.v1', 'alt');

    await purgeAssistantThreadsForHouseholds('user-a', ['hh-a']);

    expect(values.get('ai-assistant.threads.v2.hh-a')).toBeUndefined();
    expect(values.get('ai-assistant.threads.v2.hh-b')).toBe('erhalten');
    expect(values.get('ai-assistant.threads.v2.legacy-household')).toBeUndefined();
    expect(values.get('ai-assistant.threads.v1')).toBeUndefined();
  });

  it('returns empty history when there is no saved value or it cannot be parsed', async () => {
    await expect(loadAssistantThreads('user-1', 'household-1')).resolves.toEqual([]);
    values.set('ai-assistant.threads.v1', '{bad');
    await expect(loadAssistantThreads('user-1', 'household-1')).resolves.toEqual([]);
    values.set('ai-assistant.threads.v1', JSON.stringify({ not: 'an array' }));
    await expect(loadAssistantThreads('user-1', 'household-1')).resolves.toEqual([]);
  });

  it('keeps only valid threads and caps the restored history', async () => {
    const records = [
      thread('oldest', '2026-01-01'),
      thread('recent', '2026-11-08', {
        messages: [
          {
            id: 'message-1',
            role: 'assistant',
            text: 'Antwort',
            createdAt: '2026-11-08',
            proposals: [validProposal],
            toolTrace: ['get_inventory'],
            suggestions: ['Noch eine Idee'],
            attachments: [{ filename: 'rezept.jpg', mimeType: 'image/jpeg' }],
            pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
          },
          {
            id: 'shopping-message',
            role: 'assistant',
            text: 'Ich kann es vorschlagen.',
            createdAt: '2026-11-08',
            proposals: [validShoppingItemProposal],
            toolTrace: ['propose_shopping_list_item'],
            appliedProposalIndexes: [0],
          },
        ],
      }),
      thread('bad-role', '2026-11-07', {
        messages: [{ id: 'x', role: 'system', text: '', createdAt: '' }],
      }),
      thread('bad-proposal', '2026-11-06', {
        messages: [
          { id: 'x', role: 'assistant', text: '', createdAt: '', proposals: [{ kind: 'nope' }] },
        ],
      }),
      thread('bad-tool', '2026-11-05', {
        messages: [
          { id: 'x', role: 'assistant', text: '', createdAt: '', toolTrace: ['run_code'] },
        ],
      }),
      thread('bad-suggestions', '2026-11-04', {
        messages: [{ id: 'x', role: 'assistant', text: '', createdAt: '', suggestions: [4] }],
      }),
    ];
    values.set('ai-assistant.threads.v1', JSON.stringify(records));

    await expect(loadAssistantThreads('user-1', 'household-1')).resolves.toEqual([
      records[1],
      records[0],
    ]);
  });

  it('restores recipe context but rejects malformed lot selections', async () => {
    const contexts = [
      { focusedInventoryLotIds: ['lot-tomato'] },
      { inventoryFocus: 'soon_to_use' },
      {},
      { focusedInventoryLotIds: [4] },
      { inventoryFocus: 'all' },
    ];
    const records = contexts.map((recipeContext, index) =>
      thread(`recipe-${index}`, '2026-11-08', {
        messages: [
          { id: 'request', role: 'user', text: 'Kochen', createdAt: '2026-11-08', recipeContext },
        ],
      }),
    );
    values.set('ai-assistant.threads.v1', JSON.stringify(records));
    const restored = await loadAssistantThreads('user-1', 'household-1');
    expect(restored).toEqual(records.slice(0, 3));
  });

  it('keeps a saved chat when a recipe reference has malformed inventory units', async () => {
    values.set(
      'ai-assistant.threads.v1',
      JSON.stringify([
        thread('recipe-reference', '2026-11-08', {
          messages: [
            {
              id: 'reply',
              role: 'assistant',
              text: 'Der Vorrat wurde geprüft.',
              createdAt: '2026-11-08',
              recipeReferences: [
                {
                  recipeId: 'recipe-1',
                  title: 'Quiche Lorraine',
                  source: 'household',
                  inventory: [
                    {
                      id: 'recipe-1-0',
                      name: 'Milch',
                      recipeQuantity: 250,
                      recipeUnit: 'ml',
                      status: 'unknown',
                      availableQuantity: null,
                      missingQuantity: null,
                      unit: null,
                      incompatibleUnits: { malformed: true },
                    },
                  ],
                },
              ],
            },
          ],
        }),
      ]),
    );

    const restored = await loadAssistantThreads('user-1', 'household-1');

    expect(restored).toHaveLength(1);
    expect(restored[0]?.messages[0]).toMatchObject({
      id: 'reply',
      text: 'Der Vorrat wurde geprüft.',
    });
    expect(restored[0]?.messages[0]).not.toHaveProperty('recipeReferences');
  });

  it('rejects malformed meal proposals and accepts valid ingredient-swap history', async () => {
    const invalid = [
      { ...validProposal, foodRulesUpdatedAt: 4 },
      { ...validProposal, meals: [] },
      { ...validProposal, meals: [{ ...validProposal.meals[0], date: 4 }] },
      { ...validProposal, meals: [{ ...validProposal.meals[0], mealSlot: 'snack' }] },
      { ...validProposal, meals: [{ ...validProposal.meals[0], recipeId: 4 }] },
      { ...validProposal, meals: [{ ...validProposal.meals[0], date: '2026-02-30' }] },
      { ...validProposal, meals: [{ ...validProposal.meals[0], portions: 0 }] },
      { ...validProposal, meals: [{ ...validProposal.meals[0], portions: 13 }] },
      { ...validProposal, meals: [{ ...validProposal.meals[0], portions: -1 }] },
      { ...validProposal, meals: [{ ...validProposal.meals[0], portions: 2.5 }] },
    ];
    const validSwap = {
      kind: 'ingredient_swap_proposal.v1',
      foodRulesUpdatedAt: 'rules-v1',
      recipeId: 'recipe-1',
      recipeTitle: 'Suppe',
      ingredientName: 'Milch',
      replacement: 'Haferdrink',
      rationale: 'Laktosefrei',
      safetyNote: 'Etikett prüfen.',
    };
    values.set(
      'ai-assistant.threads.v1',
      JSON.stringify([
        thread('valid-swap', '2026-11-08', {
          messages: [
            {
              id: 'message-1',
              role: 'assistant',
              text: 'Vorschlag',
              createdAt: '2026-11-08',
              proposals: [validSwap],
            },
          ],
        }),
        ...invalid.map((proposal, index) =>
          thread(`bad-${index}`, `2026-11-0${index + 1}`, {
            messages: [
              { id: 'message', role: 'assistant', text: '', createdAt: '', proposals: [proposal] },
            ],
          }),
        ),
        thread('bad-swap', '2026-11-07', {
          messages: [
            {
              id: 'message',
              role: 'assistant',
              text: '',
              createdAt: '',
              proposals: [{ ...validSwap, replacement: null }],
            },
          ],
        }),
        thread('bad-timestamp', 'not-a-timestamp'),
      ]),
    );

    const restored = await loadAssistantThreads('user-1', 'household-1');
    expect(restored.map(({ id }) => id)).toEqual(['valid-swap']);
  });

  it('restores applied shopping proposals and rejects malformed proposal state', async () => {
    const valid = thread('valid-shopping', '2026-11-08', {
      messages: [
        {
          id: 'message-1',
          role: 'assistant',
          text: 'Übernommen.',
          createdAt: '2026-11-08',
          proposals: [validShoppingItemProposal],
          toolTrace: ['propose_shopping_list_item'],
          appliedProposalIndexes: [0],
        },
      ],
    });
    const invalid = [
      { ...validShoppingItemProposal, quantity: 0 },
      { ...validShoppingItemProposal, unit: 'crate' },
      { ...validShoppingItemProposal, foodRuleStatus: 'clear-ish' },
      { ...validShoppingItemProposal, name: ' '.repeat(201) },
    ].map((proposal, index) =>
      thread(`bad-proposal-${String(index)}`, `2026-11-0${String(index + 1)}`, {
        messages: [
          { id: 'message', role: 'assistant', text: '', createdAt: '', proposals: [proposal] },
        ],
      }),
    );
    const invalidAppliedIndexes = [[0, 0], [-1], [1]].map((appliedProposalIndexes, index) =>
      thread(`bad-application-state-${String(index)}`, `2026-11-0${String(index + 2)}`, {
        messages: [
          {
            id: 'message',
            role: 'assistant',
            text: '',
            createdAt: '',
            proposals: [validShoppingItemProposal],
            appliedProposalIndexes,
          },
        ],
      }),
    );
    values.set(
      'ai-assistant.threads.v1',
      JSON.stringify([valid, ...invalid, ...invalidAppliedIndexes]),
    );

    const restored = await loadAssistantThreads('user-1', 'household-1');
    expect(restored).toEqual([valid]);
    expect(restored[0]?.messages[0]?.appliedProposalIndexes).toEqual([0]);
  });

  it('restores only fully validated generated recipe alternatives', async () => {
    const valid = thread('valid-recipe-alternative', '2026-11-08', {
      messages: [
        {
          id: 'message-1',
          role: 'assistant',
          text: 'Eine passende Alternative ist verlinkt.',
          createdAt: '2026-11-08',
          recipeAlternative: validRecipeAlternativeProposal,
          toolTrace: ['propose_recipe'],
        },
      ],
    });
    const invalid = thread('invalid-recipe-alternative', '2026-11-07', {
      messages: [
        {
          id: 'message-2',
          role: 'assistant',
          text: 'Eine Alternative.',
          createdAt: '2026-11-07',
          recipeAlternative: {
            ...validRecipeAlternativeProposal,
            ingredients: [
              {
                ...validRecipeAlternativeProposal.ingredients[0],
                confidence: 'uncertain',
              },
            ],
          },
        },
      ],
    });
    const invalidUnit = thread('invalid-recipe-alternative-unit', '2026-11-06', {
      messages: [
        {
          id: 'message-3',
          role: 'assistant',
          text: 'Eine Alternative.',
          createdAt: '2026-11-06',
          recipeAlternative: {
            ...validRecipeAlternativeProposal,
            ingredients: [
              {
                ...validRecipeAlternativeProposal.ingredients[0],
                inventoryCheck: {
                  ...validRecipeAlternativeProposal.ingredients[0].inventoryCheck,
                  unit: 'g',
                },
              },
            ],
          },
        },
      ],
    });
    const invalidSufficiency = thread('invalid-recipe-alternative-sufficiency', '2026-11-05', {
      messages: [
        {
          id: 'message-4',
          role: 'assistant',
          text: 'Eine Alternative.',
          createdAt: '2026-11-05',
          recipeAlternative: {
            ...validRecipeAlternativeProposal,
            ingredients: [
              {
                ...validRecipeAlternativeProposal.ingredients[0],
                inventoryCheck: {
                  status: 'sufficient',
                  availableQuantity: 0,
                  missingQuantity: 0,
                  unit: 'piece',
                },
              },
            ],
          },
        },
      ],
    });
    const invalidLowerBound = thread('invalid-recipe-alternative-lower-bound', '2026-11-04', {
      messages: [
        {
          id: 'message-5',
          role: 'assistant',
          text: 'Eine Alternative.',
          createdAt: '2026-11-04',
          recipeAlternative: {
            ...validRecipeAlternativeProposal,
            ingredients: [
              {
                ...validRecipeAlternativeProposal.ingredients[0],
                inventoryCheck: {
                  ...validRecipeAlternativeProposal.ingredients[0].inventoryCheck,
                  isLowerBound: false,
                },
              },
            ],
          },
        },
      ],
    });
    values.set(
      'ai-assistant.threads.v1',
      JSON.stringify([valid, invalid, invalidUnit, invalidSufficiency, invalidLowerBound]),
    );

    const restored = await loadAssistantThreads('user-1', 'household-1');
    expect(restored).toHaveLength(5);
    expect(restored[0]).toEqual(valid);
    expect(restored.slice(1).map((entry) => entry.messages[0])).toEqual([
      {
        id: 'message-2',
        role: 'assistant',
        text: 'Eine Alternative.',
        createdAt: '2026-11-07',
      },
      {
        id: 'message-3',
        role: 'assistant',
        text: 'Eine Alternative.',
        createdAt: '2026-11-06',
      },
      {
        id: 'message-4',
        role: 'assistant',
        text: 'Eine Alternative.',
        createdAt: '2026-11-05',
      },
      {
        id: 'message-5',
        role: 'assistant',
        text: 'Eine Alternative.',
        createdAt: '2026-11-04',
      },
    ]);
    expect(restored[1]?.messages[0]?.recipeAlternative).toBeUndefined();
    expect(restored[2]?.messages[0]?.recipeAlternative).toBeUndefined();
    expect(restored[3]?.messages[0]?.recipeAlternative).toBeUndefined();
  });

  it('restores alternatives with floating-point conversion residue', async () => {
    const roundedAlternative = thread('rounded-recipe-alternative', '2026-11-08', {
      messages: [
        {
          id: 'message-1',
          role: 'assistant',
          text: 'Eine passende Alternative ist verlinkt.',
          createdAt: '2026-11-08',
          recipeAlternative: {
            ...validRecipeAlternativeProposal,
            ingredients: [
              {
                ...validRecipeAlternativeProposal.ingredients[0],
                quantity: 0.2,
                unit: 'l',
                inventoryCheck: {
                  status: 'sufficient',
                  availableQuantity: 0.19999999999999998,
                  missingQuantity: 0,
                  unit: 'l',
                },
              },
            ],
          },
          toolTrace: ['propose_recipe'],
        },
      ],
    });
    values.set('ai-assistant.threads.v1', JSON.stringify([roundedAlternative]));

    await expect(loadAssistantThreads('user-1', 'household-1')).resolves.toEqual([
      roundedAlternative,
    ]);
  });

  it('rejects malformed attachment and page context metadata while retaining valid meal-plan context', async () => {
    const message = (overrides: Record<string, unknown>) => ({
      id: 'message',
      role: 'assistant',
      text: 'Antwort',
      createdAt: '2026-11-08',
      ...overrides,
    });
    const invalidMessages = [
      message({ attachments: [] }),
      message({ attachments: [{ filename: ' ', mimeType: 'image/jpeg' }] }),
      message({ attachments: [{ filename: 'recipe.txt', mimeType: 'text/plain' }] }),
      message({ pageContext: { kind: 'recipe', recipeId: ' ' } }),
      message({ pageContext: { kind: 'recipe', recipeId: 'r'.repeat(129) } }),
      message({ pageContext: { kind: 'meal_plan', weekStartDate: '2026-02-30' } }),
    ];
    const valid = thread('valid-context', '2026-11-08', {
      messages: [message({ pageContext: { kind: 'meal_plan', weekStartDate: '2026-11-09' } })],
    });
    const cleared = thread('cleared-context', '2026-11-09', {
      messages: [message({ role: 'user', pageContext: null, recipeContext: null })],
    });
    values.set(
      'ai-assistant.threads.v1',
      JSON.stringify([
        cleared,
        valid,
        ...invalidMessages.map((entry, index) =>
          thread(`invalid-context-${index}`, `2026-11-0${index + 1}`, { messages: [entry] }),
        ),
      ]),
    );

    await expect(loadAssistantThreads('user-1', 'household-1')).resolves.toEqual([cleared, valid]);
  });

  it('sorts and caps saved threads to the 20 most recently updated', async () => {
    const threads = Array.from({ length: 25 }, (_, index) =>
      thread(`thread-${index}`, `2026-11-${String(index + 1).padStart(2, '0')}`),
    );
    await saveAssistantThreads('user-1', 'household-1', threads);
    const saved = JSON.parse(
      values.get('ai-assistant.threads.v2.household-1') ?? '[]',
    ) as AssistantThread[];
    expect(saved).toHaveLength(20);
    expect(saved[0]?.id).toBe('thread-24');
    expect(saved.at(-1)?.id).toBe('thread-5');
  });

  it('restores the answer language and the warning in a formatted recipe draft', async () => {
    const text = 'Recipe draft: Soup\nPlease note: Check ingredients and labels before cooking.';
    const savedThread = thread('language-thread', '2026-11-08', {
      messages: [
        {
          id: 'answer-1',
          role: 'assistant',
          text,
          createdAt: '2026-11-08T00:00:00.000Z',
          replyLanguage: 'en',
        },
      ],
    });

    await saveAssistantThreads('user-1', 'household-1', [savedThread]);

    const restored = await loadAssistantThreads('user-1', 'household-1');
    expect(restored[0]?.messages[0]?.replyLanguage).toBe('en');
    expect(restored[0]?.messages[0]?.text).toBe(text);
  });

  it('merges saved household chats with the local cache and keeps household caches separate', async () => {
    const localThread = thread('local-chat', '2026-12-05T10:00:00.000Z');
    const householdThread = thread('shared-chat', '2026-12-06T10:00:00.000Z');
    values.set('ai-assistant.threads.v2.household-1', JSON.stringify([localThread]));
    mockCloudRows.push({
      thread_id: householdThread.id,
      title: householdThread.title,
      model: householdThread.model,
      messages: householdThread.messages,
      created_at: householdThread.createdAt,
      updated_at: householdThread.updatedAt,
      deleted_at: null,
    });

    await expect(loadAssistantThreads('user-1', 'household-1')).resolves.toEqual([
      householdThread,
      localThread,
    ]);
    expect(values.has('ai-assistant.threads.v2.household-2')).toBe(false);
    expect(mockFrom).toHaveBeenCalledWith('assistant_threads');
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ household_id: 'household-1', thread_id: 'local-chat' }),
      ]),
      { onConflict: 'household_id,thread_id', ignoreDuplicates: true },
    );
  });

  it('keeps synchronized chats when an optional recipe alternative is invalid', async () => {
    const cloudThread = thread('cloud-chat-with-invalid-alternative', '2026-12-06T10:00:00.000Z', {
      messages: [
        {
          id: 'assistant-message',
          role: 'assistant',
          text: 'Der Vorrat reicht nicht vollständig.',
          createdAt: '2026-12-06T10:00:00.000Z',
          recipeAlternative: {
            ...validRecipeAlternativeProposal,
            ingredients: [
              {
                ...validRecipeAlternativeProposal.ingredients[0],
                inventoryCheck: {
                  status: 'insufficient',
                  availableQuantity: 0,
                  missingQuantity: 2,
                  unit: 'piece',
                },
              },
            ],
          },
        },
      ],
    });
    mockCloudRows.push({
      thread_id: cloudThread.id,
      title: cloudThread.title,
      model: cloudThread.model,
      messages: cloudThread.messages,
      created_at: cloudThread.createdAt,
      updated_at: cloudThread.updatedAt,
      deleted_at: null,
    });

    const restored = await loadAssistantThreads('user-1', 'household-1');

    expect(restored).toHaveLength(1);
    expect(restored[0]?.messages[0]).not.toHaveProperty('recipeAlternative');
    expect(restored[0]?.messages[0]?.text).toBe('Der Vorrat reicht nicht vollständig.');
  });

  it('migrates the old local chat list into only the first active household', async () => {
    const oldThread = thread('legacy-chat', '2026-12-05T10:00:00.000Z');
    values.set('ai-assistant.threads.v1', JSON.stringify([oldThread]));

    await expect(loadAssistantThreads('user-1', 'household-1')).resolves.toEqual([oldThread]);
    await expect(loadAssistantThreads('user-1', 'household-2')).resolves.toEqual([]);
    expect(values.get('ai-assistant.threads.v2.legacy-household')).toBe('household-1');
    expect(values.has('ai-assistant.threads.v1')).toBe(false);
  });

  it('does not restore a locally cached chat deleted by another household member', async () => {
    const deletedThread = thread('deleted-chat', '2026-12-05T10:00:00.000Z');
    values.set('ai-assistant.threads.v2.household-1', JSON.stringify([deletedThread]));
    mockCloudRows.push({
      thread_id: deletedThread.id,
      title: '',
      model: '',
      messages: [],
      created_at: deletedThread.createdAt,
      updated_at: '2026-12-06T10:00:00.000Z',
      deleted_at: '2026-12-06T10:00:00.000Z',
    });

    await expect(loadAssistantThreads('user-1', 'household-1')).resolves.toEqual([]);
    expect(values.get('ai-assistant.threads.v2.household-1')).toBe('[]');
    expect(mockUpsert).not.toHaveBeenCalled();
  });

  it('stores a household-wide deletion marker and clears deleted chat content', async () => {
    await deleteAssistantThread('household-1', 'chat-1');

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        deleted_at: expect.any(String),
        title: '',
        model: '',
        messages: [],
      }),
    );
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        household_id: 'household-1',
        thread_id: 'chat-1',
        deleted_at: expect.any(String),
      }),
      { onConflict: 'household_id,thread_id', ignoreDuplicates: true },
    );
    expect(mockUpdateEq).toHaveBeenCalledWith('household_id', 'household-1');
    expect(mockUpdateEqSecond).toHaveBeenCalledWith('thread_id', 'chat-1');
  });

  it('keeps deleted household chats hidden when an in-flight save arrives in either order', async () => {
    type CloudRow = {
      household_id: string;
      thread_id: string;
      title: string;
      model: string;
      messages: unknown[];
      created_at: string;
      updated_at: string;
      deleted_at: string | null;
    };

    for (const deleteFirst of [true, false]) {
      values.clear();
      const oldThread = thread('shared-chat', '2026-12-06T10:00:00.000Z');
      const newThread = thread('shared-chat', '2026-12-06T11:00:00.000Z');
      const otherThread = thread('other-chat', '2026-12-06T09:00:00.000Z');
      values.set('ai-assistant.threads.v2.household-1', JSON.stringify([oldThread, otherThread]));
      const rows = new Map<string, CloudRow>(
        [oldThread, otherThread].map((savedThread) => [
          savedThread.id,
          {
            household_id: 'household-1',
            thread_id: savedThread.id,
            title: savedThread.title,
            model: savedThread.model,
            messages: savedThread.messages,
            created_at: savedThread.createdAt,
            updated_at: savedThread.updatedAt,
            deleted_at: null,
          },
        ]),
      );
      let allowSaveUpdate = () => {};
      let signalSaveUpdate = () => {};
      const saveUpdateBlocked = new Promise<void>((resolve) => {
        allowSaveUpdate = resolve;
      });
      const saveUpdateEntered = new Promise<void>((resolve) => {
        signalSaveUpdate = resolve;
      });
      let shouldBlockSave = true;

      mockFrom.mockImplementation(
        () =>
          ({
            select: () => ({
              eq: () => ({
                in: async () => ({ data: [...rows.values()], error: null }),
                order: async () => ({
                  data: [...rows.values()].filter((row) => row.household_id === 'household-1'),
                  error: null,
                }),
              }),
            }),
            upsert: async (input: CloudRow | CloudRow[]) => {
              const inserts = Array.isArray(input) ? input : [input];
              for (const row of inserts) {
                if (!rows.has(row.thread_id)) rows.set(row.thread_id, { ...row });
              }
              return { error: null };
            },
            delete: () => ({ eq: async () => ({ error: null }) }),
            update: (patch: Partial<CloudRow>) => {
              const filters: Record<string, unknown> = {};
              const apply = () => {
                const row = rows.get(String(filters.thread_id));
                if (!row || row.household_id !== filters.household_id) return { error: null };
                if (patch.deleted_at === undefined) {
                  if (row.deleted_at !== null) return { error: null };
                  if (typeof filters.updated_at === 'string' && row.updated_at > filters.updated_at)
                    return { error: null };
                }
                Object.assign(row, patch);
                return { error: null };
              };
              const query = {
                eq: (column: string, value: unknown) => {
                  filters[column] = value;
                  if (patch.deleted_at !== undefined && column === 'thread_id') {
                    return Promise.resolve(apply());
                  }
                  return query;
                },
                is: (column: string, value: unknown) => {
                  filters[column] = value;
                  return query;
                },
                lte: async (column: string, value: unknown) => {
                  filters[column] = value;
                  if (shouldBlockSave) {
                    shouldBlockSave = false;
                    signalSaveUpdate();
                    await saveUpdateBlocked;
                  }
                  return apply();
                },
              };
              return query;
            },
          }) as never,
      );

      const save = saveAssistantThreads('user-1', 'household-1', [newThread, otherThread]);
      await saveUpdateEntered;
      if (deleteFirst) await deleteAssistantThread('household-1', 'shared-chat');
      allowSaveUpdate();
      await save;
      if (!deleteFirst) await deleteAssistantThread('household-1', 'shared-chat');

      await expect(loadAssistantThreads('user-1', 'household-1')).resolves.toEqual([otherThread]);
      expect(rows.get('shared-chat')?.deleted_at).not.toBeNull();
    }
  });

  it('keeps the newer content when two household saves create the same chat at once', async () => {
    type CloudRow = {
      household_id: string;
      thread_id: string;
      title: string;
      model: string;
      messages: unknown[];
      created_at: string;
      updated_at: string;
      deleted_at: string | null;
    };
    const rows = new Map<string, CloudRow>();
    let releaseInitialReads = () => {};
    const initialReadsReleased = new Promise<void>((resolve) => {
      releaseInitialReads = resolve;
    });
    let initialReadCount = 0;
    mockFrom.mockImplementation(
      () =>
        ({
          select: () => ({
            eq: (_column: string, householdId: string) => ({
              in: async (_column: string, threadIds: string[]) => {
                if (!rows.size && initialReadCount < 2) {
                  initialReadCount += 1;
                  if (initialReadCount === 2) releaseInitialReads();
                  await initialReadsReleased;
                }
                return {
                  data: threadIds.flatMap((id) => {
                    const row = rows.get(id);
                    return row?.household_id === householdId ? [row] : [];
                  }),
                  error: null,
                };
              },
              order: async () => ({
                data: [...rows.values()].filter((row) => row.household_id === householdId),
                error: null,
              }),
            }),
          }),
          upsert: async (input: CloudRow | CloudRow[]) => {
            const inserts = Array.isArray(input) ? input : [input];
            for (const row of inserts) {
              if (!rows.has(row.thread_id)) rows.set(row.thread_id, { ...row });
            }
            return { error: null };
          },
          update: (patch: Partial<CloudRow>) => {
            const filters: Record<string, unknown> = {};
            const apply = () => {
              const row = rows.get(String(filters.thread_id));
              if (!row || row.household_id !== filters.household_id || row.deleted_at !== null) {
                return { error: null };
              }
              if (typeof filters.updated_at === 'string' && row.updated_at > filters.updated_at) {
                return { error: null };
              }
              Object.assign(row, patch);
              return { error: null };
            };
            const query = {
              eq: (column: string, value: unknown) => {
                filters[column] = value;
                return query;
              },
              is: (column: string, value: unknown) => {
                filters[column] = value;
                return query;
              },
              lte: async (column: string, value: unknown) => {
                filters[column] = value;
                return apply();
              },
            };
            return query;
          },
        }) as never,
    );

    const olderThread = thread('concurrent-new-chat', '2026-12-06T10:00:00.000Z', {
      title: 'Older message',
    });
    const newerThread = thread('concurrent-new-chat', '2026-12-06T11:00:00.000Z', {
      title: 'Newest message',
    });
    const olderSave = saveAssistantThreads('user-1', 'household-1', [olderThread]);
    const newerSave = saveAssistantThreads('user-2', 'household-1', [newerThread]);

    await Promise.all([olderSave, newerSave]);
    values.clear();

    await expect(loadAssistantThreads('user-3', 'household-1')).resolves.toEqual([newerThread]);
  });

  it('keeps the legacy migration in the first household when Supabase is offline', async () => {
    const oldThread = thread('offline-legacy-chat', '2026-12-05T10:00:00.000Z');
    values.set('ai-assistant.threads.v1', JSON.stringify([oldThread]));
    mockOrder.mockRejectedValueOnce(new Error('network unavailable'));

    await expect(loadAssistantThreads('user-1', 'household-1')).resolves.toEqual([oldThread]);
    expect(values.get('ai-assistant.threads.v2.household-1')).toContain('offline-legacy-chat');
    expect(values.has('ai-assistant.threads.v1')).toBe(false);
    await expect(loadAssistantThreads('user-1', 'household-2')).resolves.toEqual([]);
  });

  it('distinguishes content rejection from a temporary sync failure', async () => {
    mockUpsert.mockRejectedValueOnce({
      code: '23514',
      message: 'Geteilter Text verletzt die Inhaltsregeln',
    });
    await expect(
      saveAssistantThreads('user-1', 'household-1', [
        thread('rejected', '2026-12-06T11:00:00.000Z'),
      ]),
    ).rejects.toMatchObject({ message: 'shared_text_rejected', retryable: false });
  });
  it('keeps the encrypted local copy if the household save fails', async () => {
    const pendingThread = thread('pending-chat', '2026-12-06T11:00:00.000Z');
    mockUpsert.mockRejectedValueOnce(new Error('network unavailable'));

    await expect(
      saveAssistantThreads('user-1', 'household-1', [pendingThread]),
    ).rejects.toMatchObject({ message: 'assistant_threads_sync_failed', retryable: true });
    expect(values.get('ai-assistant.threads.v2.household-1')).toContain('pending-chat');

    await expect(
      saveAssistantThreads('user-1', 'household-1', [pendingThread]),
    ).resolves.toBeUndefined();
    expect(mockUpsert).toHaveBeenCalledTimes(2);
  });
});
