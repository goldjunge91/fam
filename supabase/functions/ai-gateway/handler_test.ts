import { assert, assertEquals, assertObjectMatch, assertStringIncludes } from 'jsr:@std/assert@1';

import {
  ALLOWED_MODELS,
  createAiGatewayHandler,
  type GatewayCookingContext,
  type GatewayCreditAction,
  type GatewayFoodRules,
  type GatewayInventoryContext,
  type GatewayProvider,
  GROQ_ALLOWED_MODELS,
  type HouseholdRecipeSelection,
  type ProviderResponseFormat,
  type ProviderTool,
} from './handler.ts';
import {
  AI_GATEWAY_FLOWS,
  type AiGatewayFlow,
  PROVIDER_DEFAULT_MODELS,
  resolveAiGatewayFlowConfig,
  SHARED_COMPLETION_MAX_TOKENS,
} from './config.ts';
import { decideRecipeResult } from './recipe-result.ts';
import {
  AI_ASSISTANT_GENERAL_INVENTORY_QUESTIONS,
  AI_ASSISTANT_OPEN_RECIPE_VARIANT_MESSAGES,
  AI_ASSISTANT_RECIPE_INTENT_CASES,
  AI_ASSISTANT_RECIPE_STOCK_CHECK_CASES,
} from '../../../test/contracts/ai-assistant-recipe-intent.ts';
import dashboardDe from '../../../src/i18n/features/dashboard.de.json' with { type: 'json' };
import dashboardEn from '../../../src/i18n/features/dashboard.en.json' with { type: 'json' };

const CONTEXT: GatewayCookingContext = {
  inventory: {
    source: 'inventory',
    fetchedAt: '2026-09-01T10:00:00.000Z',
    lots: [
      {
        lotId: 'lot-tomato',
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 2,
        unit: 'piece',
        bestBefore: '2026-09-03',
        useBy: null,
        storage: 'fridge',
      },
    ],
  } satisfies GatewayInventoryContext,
  recipes: [
    {
      recipeId: 'recipe-1',
      title: 'Tomatenpfanne',
      estimatedMinutes: 20,
      servings: 2,
      dietaryTags: ['vegetarian'],
      allergens: [],
      ingredients: [
        {
          productId: 'product-tomato',
          normalizedName: 'Tomate',
          quantity: 1,
          unit: 'piece',
        },
      ],
    },
  ],
};

const DEFAULT_ASSISTANT_REPLY = {
  kind: 'assistant_reply.v1',
  text: 'Ich helfe dir gern.',
  suggestions: [],
};

const RECIPE_IMPORT_RESULT = {
  kind: 'recipe_import_draft.v1',
  title: 'Linsensuppe',
  servings: 4,
  difficulty: null,
  dishTypes: [],
  dietaryTags: [],
  hashtags: [],
  ingredients: [{ name: 'Linsen', quantity: 200, unit: 'g', confidence: 'high' }],
  steps: ['Linsen weich kochen.'],
  notes: null,
  warnings: [],
};

function request(body: unknown, method = 'POST') {
  return new Request('http://localhost/ai-gateway', {
    method,
    headers: {
      Authorization: 'Bearer user-token',
      'Content-Type': 'application/json',
    },
    ...(method === 'POST' ? { body: JSON.stringify(body) } : {}),
  });
}

const ASSISTANT_RECIPE_REQUEST = {
  skill: 'fam-assistant',
  householdId: 'household-1',
  message: 'Was kann ich heute kochen?',
  history: [],
  includeHouseholdContext: true,
  recipeShoppingMode: 'shopping_allowed',
};

function setup(
  options: {
    providerContent?: string;
    providerContents?: string[];
    providerToolCalls?: Array<{ id: string; name: string; arguments: string }>;
    providerToolRounds?: Array<Array<{ id: string; name: string; arguments: string }>>;
    context?: GatewayCookingContext;
    updatedFoodRules?: GatewayFoodRules;
    contextError?: { status: number; error: string; message?: string };
    model?: string;
    defaultProvider?: GatewayProvider;
    groqModels?: readonly string[];
    providerModel?: string;
    rateLimited?: boolean;
    hasAiConsent?: (id: string, authorization: string) => Promise<boolean>;
    memberAllowed?: boolean;
    entitlementAllowed?: boolean;
    entitlementUnavailable?: boolean;
    bookingAllowed?: boolean;
    providerFailed?: boolean;
    providerInvalidToolCallResponses?: number;
    providerInvalidToolCallAt?: number[];
    providerEmptyResponses?: number;
    providerInvalidJsonResponses?: number;
    providerThrows?: boolean;
    refundThrows?: boolean;
    recipePage?:
      | {
        ok: true;
        text: string;
        draft: unknown;
        videoUrl?: string | null;
        instagramCaption?: string;
      }
      | { ok: false; status: number; error: string };
    transcriptionText?: string | null;
    transcriptionError?: { status: number; error: string };
    transcriptionThrows?: boolean;
    publicUrlAllowed?: boolean;
    modelTestingEnabled?: boolean;
    modelOverridesEnabled?: boolean;
    mediaFallback?: { provider: GatewayProvider; model: string } | null;
  } = {},
) {
  const calls: Array<{
    flow: AiGatewayFlow;
    model: string;
    provider: GatewayProvider | undefined;
    maxTokens: number;
    responseFormat: ProviderResponseFormat | undefined;
    hideReasoning: boolean;
    system: string;
    user: string;
    transcript: string;
    roles: string[];
    toolMessageNames: Array<string | null>;
    toolCallIds: string[];
    assistantToolCallIds: string[];
    tools: ProviderTool[];
    parallelToolCalls?: false;
    toolResults: string[];
  }> = [];
  const bookings: Array<{
    action: GatewayCreditAction;
    householdId: string;
    requestId: string;
    subscriberUserId: string;
  }> = [];
  const refunds: Array<{ requestId: string; subscriberUserId: string }> = [];
  const transcriptionUrls: string[] = [];
  let foodRuleReads = 0;
  const usageRecords: Array<{
    userId: string;
    subscriberUserId: string | null;
    householdId: string;
    requestId: string;
    providerCallIndex: number;
    provider: GatewayProvider;
    model: string;
    skill: string;
    isTest: boolean;
    usage: unknown;
  }> = [];
  let contextReads = 0;
  const defaultFoodRules: GatewayFoodRules = options.context?.foodRules ?? {
    allergies: [],
    intolerances: [],
    avoidFoods: [],
    updatedAt: null,
  };
  const contextCalls: Array<{
    pageContext: unknown;
    focusedInventoryLotIds: readonly string[] | undefined;
    householdRecipeSelection: HouseholdRecipeSelection | undefined;
    inventoryFocus: 'soon_to_use' | undefined;
    selectedRecipeForStockCheck: boolean | undefined;
  }> = [];
  const handler = createAiGatewayHandler({
    hasAiConsent: options.hasAiConsent ?? (() => Promise.resolve(true)),
    authenticate: (request) =>
      Promise.resolve(
        request.headers.get('Authorization')
          ? {
            ok: true as const,
            userId: 'user-1',
            authorization: request.headers.get('Authorization')!,
          }
          : { ok: false as const, status: 401, error: 'missing_authorization' },
      ),
    assertHouseholdMember: () =>
      Promise.resolve(
        options.memberAllowed === false
          ? { ok: false as const, status: 403, error: 'household_forbidden' }
          : {
            ok: true as const,
            userId: 'user-1',
            authorization: 'Bearer user-token',
          },
      ),
    authorizeAiEntitlement: () =>
      Promise.resolve(
        options.entitlementUnavailable
          ? { ok: false as const, status: 503, error: 'ai_status_unavailable' }
          : options.entitlementAllowed === false
          ? { ok: false as const, status: 402, error: 'ai_subscription_required' }
          : { ok: true as const, subscriberUserId: 'subscriber-1' },
      ),
    bookAiCredit: (input) => {
      bookings.push(input);
      return Promise.resolve(
        options.bookingAllowed === false
          ? { ok: false as const, status: 429, error: 'ai_credit_limit_exceeded' }
          : { ok: true as const },
      );
    },
    refundAiCredit: (subscriberUserId, requestId) => {
      refunds.push({ requestId, subscriberUserId });
      return options.refundThrows ? Promise.reject(new Error('refund failed')) : Promise.resolve();
    },
    recordAiUsage: (input) => {
      usageRecords.push(input);
      return Promise.resolve();
    },
    loadHouseholdFoodRules: () => {
      foodRuleReads += 1;
      const foodRules = foodRuleReads > 1 && options.updatedFoodRules
        ? options.updatedFoodRules
        : defaultFoodRules;
      return Promise.resolve({ ok: true as const, foodRules });
    },
    loadCookingContext: (
      _householdId,
      _authorization,
      foodRules,
      pageContext,
      _clientOverride,
      focusedInventoryLotIds,
      householdRecipeSelection,
      inventoryFocus,
      selectedRecipeForStockCheck,
    ) => {
      contextReads += 1;
      contextCalls.push({
        pageContext,
        focusedInventoryLotIds,
        householdRecipeSelection,
        inventoryFocus,
        selectedRecipeForStockCheck,
      });
      return Promise.resolve(
        options.contextError ? { ok: false as const, ...options.contextError } : {
          ok: true as const,
          context: { ...(options.context ?? CONTEXT), foodRules },
        },
      );
    },
    ...(options.recipePage === undefined
      ? {}
      : { loadRecipePage: () => Promise.resolve(options.recipePage!) }),
    transcribeAudio: (url) => {
      transcriptionUrls.push(url);
      if (options.transcriptionThrows) throw new Error('private transcription failure');
      if (options.transcriptionError) {
        return Promise.resolve({ ok: false as const, ...options.transcriptionError });
      }
      return Promise.resolve({ ok: true as const, text: options.transcriptionText ?? null });
    },
    ...(options.publicUrlAllowed === undefined
      ? {}
      : { validatePublicUrl: () => Promise.resolve(options.publicUrlAllowed!) }),
    complete: ({ flow, provider, model, messages, responseFormat, tools, parallelToolCalls }) => {
      const contentAsText = (content: unknown) =>
        typeof content === 'string' ? content : JSON.stringify(content ?? '');
      const resolved = resolveAiGatewayFlowConfig(flow, {
        provider: provider ?? 'openrouter',
        model,
      });
      const callIndex = calls.length;
      calls.push({
        flow,
        model,
        provider,
        maxTokens: resolved.maxTokens,
        responseFormat,
        hideReasoning: resolved.reasoning.groq !== undefined,
        system: contentAsText(messages[0]?.content),
        user: contentAsText(messages[1]?.content),
        transcript: messages.map((message) =>
          [
            contentAsText(message.content),
            ...(message.role === 'assistant'
              ? (message.tool_calls ?? []).map((call) => call.function.arguments)
              : []),
          ].join('\n')
        ).join('\n'),
        roles: messages.map((message) => message.role),
        toolMessageNames: messages.flatMap((message) =>
          message.role === 'tool'
            ? [
              'name' in message && typeof message.name === 'string' ? message.name : null,
            ]
            : []
        ),
        toolCallIds: messages.flatMap((message) =>
          message.role === 'tool' && message.tool_call_id ? [message.tool_call_id] : []
        ),
        assistantToolCallIds: messages.flatMap((message) =>
          message.role === 'assistant' ? (message.tool_calls ?? []).map((call) => call.id) : []
        ),
        tools: tools ?? [],
        parallelToolCalls,
        toolResults: messages.flatMap((message) =>
          message.role === 'tool' ? [contentAsText(message.content)] : []
        ),
      });
      if (options.providerThrows) throw new Error('provider failed');
      if (options.providerFailed) {
        return Promise.resolve({
          ok: false as const,
          status: 502,
          error: 'provider_unavailable',
        });
      }
      if (
        callIndex < (options.providerInvalidToolCallResponses ?? 0) ||
        options.providerInvalidToolCallAt?.includes(callIndex)
      ) {
        return Promise.resolve({
          ok: false as const,
          status: 502,
          error: 'provider_request_failed',
          recoverableToolCallGeneration: true as const,
        });
      }
      if (callIndex < (options.providerInvalidJsonResponses ?? 0)) {
        return Promise.resolve({ ok: false as const, status: 502, error: 'provider_invalid_json' });
      }
      if (callIndex < (options.providerEmptyResponses ?? 0)) {
        return Promise.resolve({
          ok: false as const,
          status: 502,
          error: 'provider_empty_response',
        });
      }
      const toolCalls = options.providerToolRounds?.[callIndex] ??
        (callIndex === 0 ? options.providerToolCalls : undefined);
      if (toolCalls) {
        return Promise.resolve({
          ok: true as const,
          content: null,
          toolCalls,
          model: options.providerModel ?? model,
        });
      }
      const content = options.providerContents?.[callIndex] ?? options.providerContent ??
        JSON.stringify(DEFAULT_ASSISTANT_REPLY);
      return Promise.resolve({
        ok: true as const,
        content,
        model: options.providerModel ?? model,
        usage: { prompt_tokens: 12, completion_tokens: 7, total_tokens: 19, cost: 0.0001 },
      });
    },
    isRateLimited: () => options.rateLimited ?? false,
    defaultModel: options.model ?? PROVIDER_DEFAULT_MODELS[options.defaultProvider ?? 'openrouter'],
    defaultProvider: options.defaultProvider ?? 'openrouter',
    providerModels: { openrouter: ALLOWED_MODELS, groq: options.groqModels ?? GROQ_ALLOWED_MODELS },
    providerDefaultModels: PROVIDER_DEFAULT_MODELS,
    modelOverridesEnabled: options.modelOverridesEnabled ?? false,
    modelTestingEnabled: options.modelTestingEnabled ?? false,
    modelTestModels: { openrouter: ALLOWED_MODELS, groq: GROQ_ALLOWED_MODELS },
    mediaFallback: options.mediaFallback === null
      ? undefined
      : options.mediaFallback ?? { provider: 'openrouter', model: 'qwen/qwen3.8-flash' },
    now: () => '2026-09-01T10:00:00.000Z',
    requestId: () => 'request-1',
  });
  return {
    handler,
    calls,
    bookings,
    refunds,
    transcriptionUrls,
    usageRecords,
    getContextReads: () => contextReads,
    getContextCalls: () => contextCalls,
    getFoodRuleReads: () => foodRuleReads,
  };
}

Deno.test('recipe result policy accepts valid drafts and allows one correction', () => {
  assertEquals(
    decideRecipeResult({
      outcome: { kind: 'valid' },
      correctionsUsed: 0,
      hasOriginalRecipe: false,
      shoppingMode: 'shopping_allowed',
    }),
    { action: 'accept' },
  );
  assertEquals(
    decideRecipeResult({
      outcome: { kind: 'invalid', retryable: true },
      correctionsUsed: 0,
      hasOriginalRecipe: false,
      shoppingMode: 'shopping_allowed',
    }),
    { action: 'retry' },
  );
  assertEquals(
    decideRecipeResult({
      outcome: { kind: 'invalid', retryable: true },
      correctionsUsed: 1,
      hasOriginalRecipe: false,
      shoppingMode: 'shopping_allowed',
    }),
    {
      action: 'refund',
      failure: { error: 'invalid_recipe_proposal', status: 502 },
    },
  );
});

Deno.test('recipe result policy preserves terminal errors and provider failures', () => {
  assertEquals(
    decideRecipeResult({
      outcome: {
        kind: 'invalid',
        retryable: false,
        terminalFailure: { error: 'recipe_shopping_choice_required', status: 422 },
      },
      correctionsUsed: 0,
      hasOriginalRecipe: false,
    }),
    {
      action: 'refund',
      failure: { error: 'recipe_shopping_choice_required', status: 422 },
    },
  );
  assertEquals(
    decideRecipeResult({
      outcome: { kind: 'invalid', retryable: true },
      correctionsUsed: 1,
      hasOriginalRecipe: false,
      shoppingMode: 'inventory_only',
    }),
    {
      action: 'refund',
      failure: { error: 'inventory_recipe_unavailable', status: 422 },
    },
  );
  assertEquals(
    decideRecipeResult({
      outcome: {
        kind: 'provider_failure',
        failure: { error: 'provider_unavailable', status: 502 },
      },
      correctionsUsed: 1,
      hasOriginalRecipe: false,
      shoppingMode: 'shopping_allowed',
    }),
    {
      action: 'refund',
      failure: { error: 'provider_unavailable', status: 502 },
    },
  );
});

Deno.test('recipe result policy keeps the original when an optional alternative fails', () => {
  for (
    const outcome of [
      { kind: 'invalid', retryable: true } as const,
      {
        kind: 'provider_failure',
        failure: { error: 'provider_unavailable', status: 502 },
      } as const,
    ]
  ) {
    assertEquals(
      decideRecipeResult({
        outcome,
        correctionsUsed: 0,
        hasOriginalRecipe: true,
        shoppingMode: 'inventory_only',
      }),
      { action: 'preserve_original' },
    );
  }
});

Deno.test('AI requires current consent from the caller before booking credits', async () => {
  for (const unavailable of [false, true]) {
    const { handler, bookings, calls } = setup({
      hasAiConsent: (id, token) => {
        assertEquals(id, 'user-1');
        assertEquals(token, 'Bearer user-token');
        return unavailable ? Promise.reject(new Error('offline')) : Promise.resolve(false);
      },
    });
    const response = await handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Hallo',
      history: [],
      includeHouseholdContext: false,
    }));
    assertEquals(response.status, unavailable ? 503 : 403);
    assertEquals(await response.json(), {
      error: unavailable ? 'ai_consent_unavailable' : 'ai_consent_required',
    });
    assertEquals(bookings, []);
    assertEquals(calls, []);
  }
});

Deno.test('rejects unauthenticated requests before parsing the body', async () => {
  const { handler } = setup();
  const response = await handler(
    new Request('http://localhost/ai-gateway', {
      method: 'POST',
      body: '{}',
    }),
  );

  assertEquals(response.status, 401);
  assertEquals(await response.json(), { error: 'missing_authorization' });
});

Deno.test('rejects invalid requests and disallowed models', async () => {
  const { handler, calls } = setup();
  const invalid = await handler(request({ skill: 'fam-assistant', householdId: 'h' }));
  assertEquals(invalid.status, 400);

  const disallowed = await handler(
    request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Wie funktioniert die App?',
      history: [],
      includeHouseholdContext: false,
      model: 'unknown/provider',
    }),
  );
  assertEquals(disallowed.status, 400);
  assertEquals(calls, []);
});

Deno.test('rejects the retired cooking skill before credits or provider calls', async () => {
  const { handler, calls, bookings } = setup();
  const response = await handler(request({
    skill: 'fam-cook-from-inventory',
    householdId: 'household-1',
    userText: 'Was kann ich kochen?',
    servings: null,
    maxMinutes: null,
    dietaryPattern: null,
    allergies: [],
  }));

  assertEquals(response.status, 400);
  assertEquals(await response.json(), { error: 'invalid_request' });
  assertEquals(calls, []);
  assertEquals(bookings, []);
});

Deno.test('model test endpoint is local-only, allowlisted, and does not bill household credits', async () => {
  const payload = {
    skill: 'fam-ai-model-test',
    householdId: 'household-1',
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
    prompt: 'Gib mir eine kurze Linsengericht-Idee.',
  };
  const disabled = setup();
  const disabledResponse = await disabled.handler(request(payload));
  assertEquals(disabledResponse.status, 403);
  assertEquals(await disabledResponse.json(), { error: 'model_testing_unavailable' });
  assertEquals(disabled.calls, []);
  assertEquals(disabled.bookings, []);

  const enabled = setup({ modelTestingEnabled: true });
  const response = await enabled.handler(request(payload));
  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.skill, 'fam-ai-model-test');
  assertEquals(body.provider, 'groq');
  assertEquals(body.model, 'qwen/qwen3.8-27b');
  assertEquals(body.text, JSON.stringify(DEFAULT_ASSISTANT_REPLY));
  assertEquals(enabled.calls[0]?.provider, 'groq');
  assertEquals(enabled.calls[0]?.flow, AI_GATEWAY_FLOWS.localModelTest);
  assertEquals(enabled.calls[0]?.maxTokens, 1_024);
  assertEquals(enabled.calls[0]?.responseFormat, null);
  assertEquals(enabled.bookings, []);
  assertEquals(enabled.getContextReads(), 0);
  assertEquals(enabled.usageRecords, [{
    userId: 'user-1',
    subscriberUserId: null,
    householdId: 'household-1',
    requestId: 'request-1',
    providerCallIndex: 0,
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
    skill: 'fam-ai-model-test',
    isTest: true,
    usage: { prompt_tokens: 12, completion_tokens: 7, total_tokens: 19, cost: 0.0001 },
  }]);
});

Deno.test('assistant and model tests follow the requested language with a German legacy fallback', async () => {
  const englishAssistant = setup({
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Here is a short answer.',
      suggestions: [],
      language: 'de',
    }),
  });
  const assistantResponse = await englishAssistant.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Wie funktioniert die App?',
    history: [],
    includeHouseholdContext: false,
    language: 'en',
  }));
  assertEquals(assistantResponse.status, 200);
  const assistantBody = await assistantResponse.json();
  assertEquals(assistantBody.result.language, 'en');
  assertEquals(assistantBody.result.text, 'Here is a short answer.');
  assertEquals(englishAssistant.refunds.length, 0);
  assertStringIncludes(
    englishAssistant.calls[0]?.system ?? '',
    'Reply only in English, regardless of the language in the user message or history.',
  );

  const modelTest = setup({ modelTestingEnabled: true });
  const modelTestResponse = await modelTest.handler(request({
    skill: 'fam-ai-model-test',
    householdId: 'household-1',
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
    prompt: 'Bitte schlage ein schnelles Abendessen vor.',
    language: 'en',
  }));
  assertEquals(modelTestResponse.status, 200);
  assertStringIncludes(
    modelTest.calls[0]?.system ?? '',
    'Reply only in English, regardless of the language in the user message or history.',
  );

  const legacyModelTest = setup({ modelTestingEnabled: true });
  const legacyResponse = await legacyModelTest.handler(request({
    skill: 'fam-ai-model-test',
    householdId: 'household-1',
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
    prompt: 'Suggest dinner.',
  }));
  assertEquals(legacyResponse.status, 200);
  assertStringIncludes(legacyModelTest.calls[0]?.system ?? '', 'Antworte auf Deutsch');

  const invalidLanguage = await legacyModelTest.handler(request({
    skill: 'fam-ai-model-test',
    householdId: 'household-1',
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
    prompt: 'Suggest dinner.',
    language: 'fr',
  }));
  assertEquals(invalidLanguage.status, 400);
  assertEquals(await invalidLanguage.json(), { error: 'invalid_request' });
});

Deno.test('rejects clear assistant language mismatches and filters mismatched suggestions', async () => {
  for (
    const [language, text] of [
      [
        'de',
        'Here is a simple recipe for your family. First heat the pan and add the vegetables.',
      ],
      [
        'en',
        'Hier ist ein einfaches Rezept für euch. Erhitze die Pfanne und gib das Gemüse dazu.',
      ],
    ] as const
  ) {
    const mismatch = setup({
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text,
        suggestions: [],
        language: language === 'de' ? 'en' : 'de',
      }),
    });
    const response = await mismatch.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Wie funktioniert die App?',
      history: [],
      includeHouseholdContext: false,
      language,
    }));

    assertEquals(response.status, 502);
    assertEquals(await response.json(), { error: 'provider_invalid_response' });
    assertEquals(mismatch.bookings.length, 1);
    assertEquals(mismatch.refunds.length, 1);
  }

  const validEnglish = setup({
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'The stock includes Kartoffeln: 300 g and is ready to use.',
      suggestions: ['Was kann ich damit kochen?', 'What can I cook with this?'],
      language: 'de',
    }),
  });
  const englishResponse = await validEnglish.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'What is in stock?',
    history: [],
    includeHouseholdContext: false,
    language: 'en',
  }));
  const englishBody = await englishResponse.json();
  assertEquals(englishResponse.status, 200);
  assertEquals(englishBody.result.language, 'en');
  assertEquals(
    englishBody.result.text,
    'The stock includes Kartoffeln: 300 g and is ready to use.',
  );
  assertEquals(englishBody.result.suggestions, ['What can I cook with this?']);
  assertEquals(validEnglish.refunds.length, 0);

  const neutralText = setup({
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Kartoffeln, 300 g.',
      suggestions: [],
      language: 'de',
    }),
  });
  const neutralResponse = await neutralText.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'How much is available?',
    history: [],
    includeHouseholdContext: false,
    language: 'en',
  }));
  assertEquals(neutralResponse.status, 200);
  assertEquals((await neutralResponse.json()).result.text, 'Kartoffeln, 300 g.');

  const mismatchedProposal = setup({
    providerToolCalls: [{
      id: 'english-shopping-summary',
      name: 'propose_shopping_list_items',
      arguments: JSON.stringify({
        summary: 'Add oats and milk to the shopping list.',
        items: [{ name: 'Hafermilch', quantity: 1, unit: 'package' }],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Hier ist der Vorschlag für die Einkaufsliste.',
      suggestions: [],
      language: 'en',
    }),
  });
  const proposalResponse = await mismatchedProposal.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Füge Hafermilch zur Einkaufsliste hinzu.',
    history: [],
    includeHouseholdContext: true,
    language: 'de',
  }));
  assertEquals(proposalResponse.status, 502);
  assertEquals(await proposalResponse.json(), { error: 'provider_invalid_response' });
  assertEquals(mismatchedProposal.refunds.length, 1);
});

Deno.test('Groq free chat models are available to the local model tester', async () => {
  for (const model of GROQ_ALLOWED_MODELS) {
    const { handler } = setup({ modelTestingEnabled: true });
    const response = await handler(request({
      skill: 'fam-ai-model-test',
      householdId: 'household-1',
      provider: 'groq',
      model,
      prompt: 'Antworte kurz auf Deutsch.',
    }));

    assertEquals(response.status, 200, `Expected ${model} to be allowlisted`);
  }
});

Deno.test('applies the local provider and model selection to the regular assistant flow', async () => {
  const assistantOutput = {
    kind: 'assistant_reply.v1',
    text: 'Eine schnelle Antwort.',
    suggestions: [],
  };
  const { handler, calls, bookings, usageRecords } = setup({
    modelOverridesEnabled: true,
    providerContent: JSON.stringify(assistantOutput),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Wie funktioniert die App?',
    history: [],
    includeHouseholdContext: false,
    provider: 'groq',
    model: 'openai/gpt-oss-120b',
  }));

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.provider, 'groq');
  assertEquals(body.model, 'openai/gpt-oss-120b');
  assertEquals(calls[0]?.provider, 'groq');
  assertEquals(calls[0]?.model, 'openai/gpt-oss-120b');
  assertEquals(calls[0]?.flow, AI_GATEWAY_FLOWS.assistant);
  assertEquals(calls[0]?.maxTokens, SHARED_COMPLETION_MAX_TOKENS);
  assertEquals(bookings.length, 1);
  assertEquals(usageRecords, [{
    userId: 'user-1',
    subscriberUserId: 'subscriber-1',
    householdId: 'household-1',
    requestId: 'request-1',
    providerCallIndex: 0,
    provider: 'groq',
    model: 'openai/gpt-oss-120b',
    skill: 'fam-assistant',
    isTest: false,
    usage: { prompt_tokens: 12, completion_tokens: 7, total_tokens: 19, cost: 0.0001 },
  }]);
});

Deno.test('rejects unsupported Groq recipe media before booking an AI call', async () => {
  const { handler, calls, bookings } = setup({
    defaultProvider: 'groq',
    mediaFallback: null,
  });
  const response = await handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'pdf',
    attachments: [{ filename: 'recipe.pdf', mimeType: 'application/pdf', data: 'aGVsbG8=' }],
  }));

  assertEquals(response.status, 400);
  assertEquals(await response.json(), { error: 'model_unsupported_input' });
  assertEquals(calls, []);
  assertEquals(bookings, []);
});

Deno.test('rejects provider and model overrides outside the local developer gateway', async () => {
  const { handler, calls, bookings } = setup();
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was kann ich kochen?',
    history: [],
    includeHouseholdContext: false,
    recipeShoppingMode: 'shopping_allowed',
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
  }));

  assertEquals(response.status, 403);
  assertEquals(await response.json(), { error: 'model_override_unavailable' });
  assertEquals(calls, []);
  assertEquals(bookings, []);
});

Deno.test('recipe import validates text, links, and attachment metadata before billing', async () => {
  const { handler, calls, bookings } = setup();
  const base = {
    skill: 'fam-recipe-import',
    householdId: 'household-1',
  };
  const validAttachment = {
    filename: 'recipe.jpg',
    mimeType: 'image/jpeg',
    data: 'aGVsbG8=',
  };
  const invalidRequests = [
    { ...base, sourceType: 'text' },
    { ...base, sourceType: 'text', sourceText: ' ' },
    { ...base, sourceType: 'text', sourceText: 'Rezept', sourceUrl: 'https://example.test' },
    { ...base, extra: true, sourceType: 'text', sourceText: 'Rezept' },
    { ...base, sourceType: 'url' },
    { ...base, sourceType: 'url', sourceUrl: 'http://example.test' },
    { ...base, sourceType: 'url', sourceUrl: 'https://user:secret@example.test' },
    { ...base, sourceType: 'url', sourceUrl: 'https://example.test', sourceText: 'extra' },
    { ...base, sourceType: 'url', sourceUrl: 'not a URL' },
    { ...base, sourceType: 'image', attachments: [] },
    { ...base, sourceType: 'image', attachments: [null] },
    {
      ...base,
      sourceType: 'image',
      attachments: [{ ...validAttachment, filename: 'x'.repeat(101) }],
    },
    { ...base, sourceType: 'image', attachments: [{ ...validAttachment, data: 'not base64!' }] },
    { ...base, sourceType: 'image', attachments: [{ ...validAttachment, mimeType: 'image/gif' }] },
    { ...base, sourceType: 'image', attachments: [validAttachment], sourceText: 'not allowed' },
    {
      ...base,
      sourceType: 'image',
      attachments: Array.from({ length: 6 }, () => validAttachment),
    },
    {
      ...base,
      sourceType: 'image',
      attachments: [{ ...validAttachment, data: 'a'.repeat(8_000_001) }],
    },
    { ...base, sourceType: 'pdf', attachments: [validAttachment, validAttachment] },
    {
      ...base,
      sourceType: 'pdf',
      attachments: [{ ...validAttachment, mimeType: 'image/jpeg' }],
    },
    { ...base, sourceType: 'unknown', sourceText: 'Rezept' },
    { ...base, sourceType: 'text', sourceText: 'a'.repeat(50_001) },
  ];

  for (const payload of invalidRequests) {
    const response = await handler(request(payload));
    assertEquals(response.status, 400);
    assertEquals((await response.json()).error, 'invalid_request');
  }
  assertEquals(calls, []);
  assertEquals(bookings, []);
});

Deno.test('accepts recipe request boundaries and keeps invalid provider drafts refundable', async () => {
  const boundary = setup({ providerContent: JSON.stringify(RECIPE_IMPORT_RESULT) });
  const textResponse = await boundary.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'text',
    sourceText: 'x'.repeat(50_000),
  }));
  assertEquals(textResponse.status, 200);
  assertEquals(boundary.bookings.length, 1);
  assertEquals(boundary.refunds, []);

  const fivePages = setup({ providerContent: JSON.stringify(RECIPE_IMPORT_RESULT) });
  const pagesResponse = await fivePages.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'image',
    attachments: Array.from({ length: 5 }, (_, index) => ({
      filename: `page-${String(index)}.jpg`,
      mimeType: 'image/jpeg',
      data: 'aA==',
    })),
  }));
  assertEquals(pagesResponse.status, 200);

  const invalidDrafts = [
    { ...RECIPE_IMPORT_RESULT, ingredients: [] },
    {
      ...RECIPE_IMPORT_RESULT,
      ingredients: [{ text: 200, confidence: 'high' }],
    },
    {
      ...RECIPE_IMPORT_RESULT,
      ingredients: [{ name: 'Linsen', quantity: '200', unit: 'g', confidence: 'high' }],
    },
    {
      ...RECIPE_IMPORT_RESULT,
      ingredients: [{ name: 'Linsen', quantity: 200, unit: 42, confidence: 'high' }],
    },
    {
      ...RECIPE_IMPORT_RESULT,
      ingredients: [{ name: 'Linsen', quantity: 200, unit: '', confidence: 'high' }],
    },
    {
      ...RECIPE_IMPORT_RESULT,
      ingredients: [{ name: '', quantity: 200, unit: 'g', confidence: 'high' }],
    },
    {
      ...RECIPE_IMPORT_RESULT,
      ingredients: [{ text: '200 g', confidence: 'high' }],
    },
    { ...RECIPE_IMPORT_RESULT, steps: [] },
    { ...RECIPE_IMPORT_RESULT, servings: 0 },
    { ...RECIPE_IMPORT_RESULT, title: 'x'.repeat(161) },
    { ...RECIPE_IMPORT_RESULT, unexpected: true },
  ];
  for (const draft of invalidDrafts) {
    const configured = setup({ providerContent: JSON.stringify(draft) });
    const response = await configured.handler(request({
      skill: 'fam-recipe-import',
      householdId: 'household-1',
      sourceType: 'text',
      sourceText: 'Linsen kochen.',
    }));
    assertEquals(response.status, 502);
    assertEquals(await response.json(), { error: 'invalid_recipe_import_draft' });
    assertEquals(configured.bookings.length, 1);
    assertEquals(configured.refunds, [{
      requestId: 'request-1',
      subscriberUserId: 'subscriber-1',
    }]);
  }
});

Deno.test('normalizes recoverable recipe import warning shapes', async () => {
  const logs: string[] = [];
  const originalInfo = console.info;
  console.info = ((...values: unknown[]) => {
    logs.push(values.map(String).join(' '));
  }) as typeof console.info;
  const cases = [
    { warnings: null, expected: [] },
    { warnings: 'Die Menge ist unklar.', expected: ['Die Menge ist unklar.'] },
    {
      warnings: Array.from({ length: 21 }, (_, index) => `Warnung ${index + 1}`),
      expected: Array.from({ length: 20 }, (_, index) => `Warnung ${index + 1}`),
    },
  ];

  try {
    for (const { warnings, expected } of cases) {
      const configured = setup({
        providerContent: JSON.stringify({ ...RECIPE_IMPORT_RESULT, warnings }),
      });
      const response = await configured.handler(request({
        skill: 'fam-recipe-import',
        householdId: 'household-1',
        sourceType: 'text',
        sourceText: 'Linsen kochen.',
      }));

      assertEquals(response.status, 200);
      assertEquals((await response.json()).result.warnings, expected);
    }
  } finally {
    console.info = originalInfo;
  }

  const normalizations = logs
    .map((log) => JSON.parse(log))
    .filter((entry) => entry.event === 'normalized_recipe_import_warnings');
  assertEquals(normalizations, [
    {
      event: 'normalized_recipe_import_warnings',
      skill: 'fam-recipe-import',
      sourceType: 'text',
      reason: 'null_to_empty',
    },
    {
      event: 'normalized_recipe_import_warnings',
      skill: 'fam-recipe-import',
      sourceType: 'text',
      reason: 'string_to_array',
    },
    {
      event: 'normalized_recipe_import_warnings',
      skill: 'fam-recipe-import',
      sourceType: 'text',
      reason: 'limit_truncated',
      receivedCount: 21,
      keptCount: 20,
    },
  ]);
});

Deno.test('logs the exact warning validation failure without logging warning text', async () => {
  const warningText = 'WARNUNG-NICHT-LOGGEN';
  const logs: string[] = [];
  const originalWarn = console.warn;
  console.warn = ((...values: unknown[]) => {
    logs.push(values.map(String).join(' '));
  }) as typeof console.warn;

  try {
    const configured = setup({
      providerContent: JSON.stringify({
        ...RECIPE_IMPORT_RESULT,
        warnings: { detail: warningText },
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-recipe-import',
      householdId: 'household-1',
      sourceType: 'text',
      sourceText: 'Linsen kochen.',
    }));
    assertEquals(response.status, 502);
    assertEquals(await response.json(), { error: 'invalid_recipe_import_draft' });
  } finally {
    console.warn = originalWarn;
  }

  const entry = logs.find((log) => log.includes('"event":"invalid_recipe_import_draft"'));
  assert(entry);
  assertEquals(JSON.parse(entry), {
    event: 'invalid_recipe_import_draft',
    skill: 'fam-recipe-import',
    sourceType: 'text',
    checks: ['warnings.type'],
  });
  assertEquals(logs.join('\n').includes(warningText), false);
});

Deno.test('fails closed when a selected media model has no usable fallback', async () => {
  const noFallback = setup({
    modelOverridesEnabled: true,
    mediaFallback: null,
    providerContent: JSON.stringify(RECIPE_IMPORT_RESULT),
  });
  const response = await noFallback.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'image',
    attachments: Array.from({ length: 4 }, (_, index) => ({
      filename: `page-${String(index)}.jpg`,
      mimeType: 'image/jpeg',
      data: 'aA==',
    })),
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
  }));
  assertEquals(response.status, 400);
  assertEquals(await response.json(), { error: 'model_unsupported_input' });
  assertEquals(noFallback.calls, []);
  assertEquals(noFallback.bookings, []);

  const invalidFallback = setup({
    modelOverridesEnabled: true,
    mediaFallback: { provider: 'openrouter', model: 'not-allowlisted' },
  });
  const invalidFallbackResponse = await invalidFallback.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'pdf',
    attachments: [{ filename: 'recipe.pdf', mimeType: 'application/pdf', data: 'aA==' }],
    provider: 'groq',
    model: 'openai/gpt-oss-120b',
  }));
  assertEquals(invalidFallbackResponse.status, 400);
  assertEquals(await invalidFallbackResponse.json(), { error: 'model_unsupported_input' });
  assertEquals(invalidFallback.calls, []);
  assertEquals(invalidFallback.bookings, []);
});

Deno.test('imports recipe text and sends a source-grounded recipe prompt', async () => {
  const { handler, calls, bookings } = setup({
    providerContent: JSON.stringify(RECIPE_IMPORT_RESULT),
  });
  const response = await handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'text',
    sourceText: '  Linsen weich kochen.  ',
    model: ' z-ai/glm-5.3-flash ',
  }));

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.source, 'ai');
  assertEquals(body.result, RECIPE_IMPORT_RESULT);
  assertEquals(calls[0]?.flow, AI_GATEWAY_FLOWS.recipeImport);
  assertEquals(calls[0]?.maxTokens, SHARED_COMPLETION_MAX_TOKENS);
  assertEquals(bookings[0]?.action, 'recipe_import');
  assertStringIncludes(calls[0]?.system ?? '', 'Erfinde keine Mengen');
  assertStringIncludes(calls[0]?.user ?? '', 'Linsen weich kochen.');
});

Deno.test('imports PDF and image attachments as media content parts', async () => {
  const { handler, calls } = setup({
    providerContent: JSON.stringify(RECIPE_IMPORT_RESULT),
  });
  for (
    const [sourceType, mimeType, contentType] of [
      ['pdf', 'application/pdf', 'file'],
      ['image', 'image/png', 'image_url'],
    ] as const
  ) {
    const response = await handler(request({
      skill: 'fam-recipe-import',
      householdId: 'household-1',
      sourceType,
      attachments: [{ filename: 'seite.png', mimeType, data: 'cGFnZQ==' }],
    }));
    assertEquals(response.status, 200);
    assertStringIncludes(calls.at(-1)?.transcript ?? '', contentType);
  }
});

Deno.test('imports an Instagram recipe found only in the Whisper transcript through Groq', async () => {
  const instagramUrl = 'https://www.instagram.com/reel/abc123/';
  const mediaUrl = 'https://scontent.cdninstagram.com/reel.mp4?token=signed';
  const { handler, calls, bookings, refunds, transcriptionUrls } = setup({
    publicUrlAllowed: true,
    recipePage: { ok: true, text: '', draft: null, videoUrl: mediaUrl },
    transcriptionText: 'Für die Suppe 200 g Linsen weich kochen.',
    providerContent: JSON.stringify(RECIPE_IMPORT_RESULT),
  });

  const response = await handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'video',
    sourceUrl: instagramUrl,
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
  }));

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.provider, 'groq');
  assertEquals(body.model, 'qwen/qwen3.8-27b');
  assertEquals(transcriptionUrls, [mediaUrl]);
  assertStringIncludes(calls[0]?.transcript ?? '', '200 g Linsen weich kochen.');
  assertEquals((calls[0]?.transcript ?? '').includes(mediaUrl), false);
  assertEquals((calls[0]?.transcript ?? '').includes('video_url'), false);
  assertEquals(bookings.length, 1);
  assertEquals(bookings[0]?.action, 'recipe_import');
  assertEquals(refunds, []);
});

Deno.test('prioritizes exact Instagram caption facts and adds Whisper preparation steps', async () => {
  const mediaUrl = 'https://scontent.cdninstagram.com/gurkensalat.mp4?token=signed';
  const caption = [
    'Cremiger Gurkensalat',
    '2 Portionen',
    '150 g Gurke',
    '120 g Cocktailtomaten',
    '140 g Mais',
    '50 ml Creme mit 7 % Fett',
  ].join('\n');
  const transcript = [
    'Eine Salatgurke, kleine Tomaten und ein bisschen Mais.',
    'Zuerst das Dressing anrühren, dann alle Zutaten zusammenführen und gründlich umrühren.',
    'Anschließend 10 Minuten ziehen lassen.',
  ].join(' ');
  const expectedResult = {
    kind: 'recipe_import_draft.v1',
    title: 'Cremiger Gurkensalat',
    servings: 2,
    difficulty: null,
    dishTypes: [],
    dietaryTags: [],
    hashtags: [],
    ingredients: [
      { name: 'Gurke', quantity: 150, unit: 'g', confidence: 'high' },
      { name: 'Cocktailtomaten', quantity: 120, unit: 'g', confidence: 'high' },
      { name: 'Mais', quantity: 140, unit: 'g', confidence: 'high' },
      { name: 'Creme mit 7 % Fett', quantity: 50, unit: 'ml', confidence: 'high' },
    ],
    steps: [
      'Dressing anrühren.',
      'Alle Zutaten zusammenführen und gründlich umrühren.',
      '10 Minuten ziehen lassen.',
    ],
    notes: null,
    warnings: [],
  };
  const { handler, calls, bookings, transcriptionUrls } = setup({
    publicUrlAllowed: true,
    recipePage: {
      ok: true,
      text: 'Instagram',
      draft: null,
      videoUrl: mediaUrl,
      instagramCaption: caption,
    },
    transcriptionText: transcript,
    providerContent: JSON.stringify(expectedResult),
  });

  const response = await handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'video',
    sourceUrl: 'https://www.instagram.com/reel/merge123/',
  }));

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.result, expectedResult);
  assertEquals(calls[0]?.provider, 'groq');
  assertEquals(calls[0]?.model, 'qwen/qwen3.8-27b');
  assertEquals(transcriptionUrls, [mediaUrl]);
  assertEquals(bookings[0]?.action, 'recipe_import');
  assertStringIncludes(calls[0]?.user ?? '', '150 g Gurke');
  assertStringIncludes(calls[0]?.user ?? '', '10 Minuten ziehen lassen.');
  assertStringIncludes(
    calls[0]?.system ?? '',
    'Die öffentliche Caption ist die Primärquelle für exakte Fakten wie Mengen, Einheiten, konkrete Zutaten, Titel und Portionen.',
  );
  assertStringIncludes(
    calls[0]?.system ?? '',
    'Whisper ergänzt fehlende Zutaten und vor allem Zubereitungsdetails wie Reihenfolge, Zusammenführen, Rühren, Kochen, Backen und Zeiten.',
  );
  assertStringIncludes(
    calls[0]?.system ?? '',
    'Führe Caption und Whisper zu einem Rezept zusammen, ohne doppelte Zutaten oder Schritte zu erzeugen.',
  );
  assertStringIncludes(
    calls[0]?.system ?? '',
    'Wenn die Caption eine Whisper-Angabe präzisiert, übernimm die Caption-Angabe ohne Warnung und ohne Meta-Erklärung in notes.',
  );
  assertStringIncludes(
    calls[0]?.system ?? '',
    'warnings enthält ausschließlich kurze, aus der Quelle belegte ungelöste Unsicherheiten.',
  );
  assertStringIncludes(
    calls[0]?.system ?? '',
    'notes enthält ausschließlich echte, aus der Quelle belegte Rezeptnotizen wie Hinweise zum Servieren oder Aufbewahren.',
  );
  assertStringIncludes(
    calls[0]?.system ?? '',
    'notes und warnings enthalten niemals Überlegungen, Prüfungen, Schema-, Feld- oder Einheitenkommentare.',
  );
});

Deno.test('preserves genuine recipe notes and unresolved source warnings', async () => {
  const result = {
    ...RECIPE_IMPORT_RESULT,
    notes: 'Das Dressing kann am Vortag vorbereitet werden.',
    warnings: ['Die Caption nennt keine Menge für die Kräuter.'],
  };
  const configured = setup({ providerContent: JSON.stringify(result) });
  const response = await configured.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'text',
    sourceText: 'Rezepttext',
  }));

  assertEquals(response.status, 200);
  assertEquals((await response.json()).result, result);
});

Deno.test('preserves first-person recipe notes verbatim', async () => {
  const result = {
    ...RECIPE_IMPORT_RESULT,
    notes: 'Ich serviere den Salat gut gekühlt. I serve this cold.',
    warnings: ['Die Kräutermenge ist im Video nicht eindeutig.'],
  };
  const configured = setup({ providerContent: JSON.stringify(result) });
  const response = await configured.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'text',
    sourceText: 'Rezepttext',
  }));

  assertEquals(response.status, 200);
  assertEquals((await response.json()).result, result);
});

Deno.test('removes raw protocol commentary from a mixed recipe warning', async () => {
  const warning =
    "Menge für Senf ist im Transkript unbestimmt ('ein bisschen'), im Caption als '1 TL' angegeben; Caption wird bevorzugt, aber 1 TL ist keine Standard-Einheit in der Liste, daher null gesetzt.";
  const result = {
    ...RECIPE_IMPORT_RESULT,
    warnings: [warning],
  };
  const configured = setup({ providerContent: JSON.stringify(result) });
  const response = await configured.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'text',
    sourceText: 'Rezepttext',
  }));

  assertEquals(response.status, 200);
  assertEquals((await response.json()).result.warnings, [
    "Menge für Senf ist im Transkript unbestimmt ('ein bisschen'), im Caption als '1 TL' angegeben",
  ]);
});

Deno.test('does not return protocol-only recipe narrative fields', async () => {
  const result = {
    ...RECIPE_IMPORT_RESULT,
    notes: '{"quantity":null,"unit":null,"confidence":"low"}',
    warnings: ['{"kind":"recipe_import_draft.v1","warnings":[]}'],
  };
  const configured = setup({ providerContent: JSON.stringify(result) });
  const response = await configured.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'text',
    sourceText: 'Rezepttext',
  }));

  assertEquals(response.status, 200);
  assertEquals((await response.json()).result, {
    ...RECIPE_IMPORT_RESULT,
    notes: null,
    warnings: [],
  });
});

Deno.test('normalizes legacy Instagram ingredients without changing caption and Whisper inputs', async () => {
  const mediaUrl = 'https://scontent.cdninstagram.com/legacy-recipe.mp4?token=signed';
  const caption = 'Linsensuppe mit 200 g Linsen.';
  const transcript = 'Linsen weich kochen.';
  const legacyResult = {
    ...RECIPE_IMPORT_RESULT,
    ingredients: [{ text: '200 g Linsen', confidence: 'high' }],
  };
  const { handler, calls, transcriptionUrls } = setup({
    publicUrlAllowed: true,
    recipePage: {
      ok: true,
      text: 'Instagram',
      draft: null,
      videoUrl: mediaUrl,
      instagramCaption: caption,
    },
    transcriptionText: transcript,
    providerContent: JSON.stringify(legacyResult),
  });

  const response = await handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'video',
    sourceUrl: 'https://www.instagram.com/reel/legacy123/',
  }));

  assertEquals(response.status, 200);
  assertEquals((await response.json()).result, RECIPE_IMPORT_RESULT);
  assertEquals(transcriptionUrls, [mediaUrl]);
  assertStringIncludes(calls[0]?.user ?? '', caption);
  assertStringIncludes(calls[0]?.user ?? '', transcript);
});

Deno.test('accepts raw import values without mapping or quantity gates', async () => {
  const result = {
    ...RECIPE_IMPORT_RESULT,
    ingredients: [
      { name: 'Gurke', quantity: 150, unit: 'g', confidence: 'high' },
      { name: 'Mehl', quantity: -2, unit: 'cup', confidence: 'low' },
      { name: 'Wasser', quantity: 3, confidence: 'medium' },
      { name: 'Salz', unit: 'Prise', confidence: 'low' },
      { name: 'Pfeffer', quantity: null, unit: null, confidence: 'low' },
    ],
  };
  const configured = setup({ providerContent: JSON.stringify(result) });
  const response = await configured.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'text',
    sourceText: 'Freie Mengen aus dem Rezept.',
  }));

  assertEquals(response.status, 200);
  assertEquals((await response.json()).result, {
    ...result,
    ingredients: [
      { name: 'Gurke', quantity: 150, unit: 'g', confidence: 'high' },
      { name: 'Mehl', quantity: -2, unit: 'cup', confidence: 'low' },
      { name: 'Wasser', quantity: 3, unit: null, confidence: 'medium' },
      { name: 'Salz', quantity: null, unit: 'Prise', confidence: 'low' },
      { name: 'Pfeffer', quantity: null, unit: null, confidence: 'low' },
    ],
  });
  assertStringIncludes(configured.calls[0]?.system ?? '', 'endliche Zahl oder null');
  assertStringIncludes(configured.calls[0]?.system ?? '', 'unbekannte Einheiten als Text');
});
Deno.test('accepts an Instagram draft with a source unit and missing quantity', async () => {
  const mediaUrl = 'https://scontent.cdninstagram.com/redacted-recipe.mp4?token=signed';
  const result = {
    ...RECIPE_IMPORT_RESULT,
    ingredients: [{ name: 'Zutat', quantity: null, unit: 'EL', confidence: 'medium' }],
  };
  const configured = setup({
    publicUrlAllowed: true,
    recipePage: {
      ok: true,
      text: 'Instagram',
      draft: null,
      videoUrl: mediaUrl,
      instagramCaption: 'Rezept mit unklarer Menge.',
    },
    transcriptionText: 'Zutat nach Gefühl verwenden.',
    providerContent: JSON.stringify(result),
  });

  const response = await configured.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'video',
    sourceUrl: 'https://www.instagram.com/reel/redacted/',
  }));

  assertEquals(response.status, 200);
  assertEquals((await response.json()).result, result);
  assertEquals(configured.bookings[0]?.action, 'recipe_import');
});
Deno.test('keeps signed quantities and unknown units in legacy import lines', async () => {
  const configured = setup({
    providerContent: JSON.stringify({
      ...RECIPE_IMPORT_RESULT,
      ingredients: [{ text: '-2 cup Mehl', confidence: 'low' }],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'text',
    sourceText: 'Mehl verwenden.',
  }));

  assertEquals(response.status, 200);
  assertEquals((await response.json()).result.ingredients, [
    { name: 'Mehl', quantity: -2, unit: 'cup', confidence: 'low' },
  ]);
});
Deno.test('accepts unquantified legacy ingredients without inventing amounts', async () => {
  const result = {
    ...RECIPE_IMPORT_RESULT,
    ingredients: [{ text: 'Eine Gurke', confidence: 'medium' }],
  };
  const configured = setup({ providerContent: JSON.stringify(result) });
  const response = await configured.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'text',
    sourceText: 'eine Gurke vermengen.',
  }));

  assertEquals(response.status, 200);
  assertEquals((await response.json()).result, {
    ...RECIPE_IMPORT_RESULT,
    ingredients: [{ name: 'Eine Gurke', quantity: null, unit: null, confidence: 'medium' }],
  });
});

Deno.test('keeps missing and unclear ingredient amounts empty instead of combining fields', async () => {
  const result = {
    ...RECIPE_IMPORT_RESULT,
    ingredients: [
      { name: 'Gurke', quantity: null, unit: null, confidence: 'medium' },
      { name: 'Mais', quantity: null, unit: null, confidence: 'low' },
    ],
  };
  const configured = setup({ providerContent: JSON.stringify(result) });
  const response = await configured.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'text',
    sourceText: 'eine Gurke und ein bisschen Mais vermengen.',
  }));

  assertEquals(response.status, 200);
  assertEquals((await response.json()).result, result);

  const combined = setup({
    providerContent: JSON.stringify({
      ...result,
      ingredients: [{ name: 'Gurke', quantity: 'eine Gurke', unit: 'g', confidence: 'low' }],
    }),
  });
  const invalidResponse = await combined.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'text',
    sourceText: 'eine Gurke vermengen.',
  }));
  assertEquals(invalidResponse.status, 502);
  assertEquals(await invalidResponse.json(), { error: 'invalid_recipe_import_draft' });
});

Deno.test('logs violated checks when a recipe import draft is rejected', async () => {
  const sourceText = 'QUELLTEXT-NICHT-LOGGEN';
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = ((...values: unknown[]) => {
    warnings.push(values.map(String).join(' '));
  }) as typeof console.warn;
  const configured = setup({
    providerContent: JSON.stringify({
      ...RECIPE_IMPORT_RESULT,
      ingredients: [{ name: 'Linsen', quantity: '200', unit: 'g', confidence: 'high' }],
      steps: [],
    }),
  });
  try {
    const response = await configured.handler(request({
      skill: 'fam-recipe-import',
      householdId: 'household-1',
      sourceType: 'text',
      sourceText,
    }));
    assertEquals(response.status, 502);
    assertEquals(await response.json(), { error: 'invalid_recipe_import_draft' });
  } finally {
    console.warn = originalWarn;
  }

  assertEquals(configured.refunds, [{
    requestId: 'request-1',
    subscriberUserId: 'subscriber-1',
  }]);
  const entry = warnings.find((warning) =>
    warning.includes('"event":"invalid_recipe_import_draft"')
  );
  assert(entry);
  assertEquals(JSON.parse(entry), {
    event: 'invalid_recipe_import_draft',
    skill: 'fam-recipe-import',
    sourceType: 'text',
    checks: ['ingredients.quantity', 'steps'],
  });
  assertEquals(warnings.join('\n').includes(sourceText), false);
});

Deno.test('omits model text and url query from a rejected recipe import log', async () => {
  const modelText = 'GEHEIMER-REZEPTTEXT-NICHT-LOGGEN';
  const queryValue = 'signed-token-nicht-loggen';
  const sourceUrl = `https://recipes.example/suppe?token=${queryValue}`;
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = ((...values: unknown[]) => {
    warnings.push(values.map(String).join(' '));
  }) as typeof console.warn;
  const configured = setup({
    providerContent: JSON.stringify({
      ...RECIPE_IMPORT_RESULT,
      title: modelText,
      notes: modelText,
      steps: [''],
    }),
    recipePage: { ok: true, text: 'Seite ohne Modelltext.', draft: null },
  });
  try {
    const response = await configured.handler(request({
      skill: 'fam-recipe-import',
      householdId: 'household-1',
      sourceType: 'url',
      sourceUrl,
    }));
    assertEquals(response.status, 502);
    assertEquals(await response.json(), { error: 'invalid_recipe_import_draft' });
  } finally {
    console.warn = originalWarn;
  }

  const logText = warnings.join('\n');
  assertEquals(logText.includes(modelText), false);
  assertEquals(logText.includes(queryValue), false);
  assertEquals(logText.includes(sourceUrl), false);
  assertEquals(logText.includes('token='), false);
  assertEquals(logText.includes('/suppe'), false);
  const entry = warnings.find((warning) =>
    warning.includes('"event":"invalid_recipe_import_draft"')
  );
  assert(entry);
  assertEquals(JSON.parse(entry), {
    event: 'invalid_recipe_import_draft',
    skill: 'fam-recipe-import',
    sourceType: 'url',
    sourceHost: 'recipes.example',
    checks: ['steps.entry'],
  });
});

Deno.test('imports an Instagram recipe caption when Whisper finds no speech', async () => {
  const mediaUrl = 'https://scontent.cdninstagram.com/music.mp4?token=signed';
  const caption = 'Linsensuppe: 200 g Linsen. Linsen weich kochen.';
  const { handler, calls, bookings, transcriptionUrls } = setup({
    publicUrlAllowed: true,
    recipePage: {
      ok: true,
      text: 'Instagram',
      draft: null,
      videoUrl: mediaUrl,
      instagramCaption: caption,
    },
    transcriptionText: null,
    providerContent: JSON.stringify(RECIPE_IMPORT_RESULT),
  });

  const response = await handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'video',
    sourceUrl: 'https://www.instagram.com/reel/music123/',
  }));

  assertEquals(response.status, 200);
  assertEquals(transcriptionUrls, [mediaUrl]);
  assertEquals(bookings[0]?.action, 'recipe_import');
  assertStringIncludes(calls[0]?.transcript ?? '', caption);
  assertStringIncludes(calls[0]?.transcript ?? '', 'Keine verwertbare Sprache erkannt.');
});

Deno.test('rejects Instagram media when neither speech nor caption contains a recipe', async () => {
  const mediaUrl = 'https://scontent.cdninstagram.com/no-recipe.mp4';
  const empty = setup({
    publicUrlAllowed: true,
    recipePage: { ok: true, text: 'Instagram', draft: null, videoUrl: mediaUrl },
    transcriptionText: null,
  });
  const emptyResponse = await empty.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'video',
    sourceUrl: 'https://www.instagram.com/reel/empty123/',
  }));
  assertEquals(emptyResponse.status, 422);
  assertEquals(await emptyResponse.json(), { error: 'instagram_recipe_not_found' });
  assertEquals(empty.calls, []);
  assertEquals(empty.bookings.length, 1);
  assertEquals(empty.refunds.length, 1);

  const classified = setup({
    publicUrlAllowed: true,
    recipePage: {
      ok: true,
      text: 'Instagram',
      draft: null,
      videoUrl: mediaUrl,
      instagramCaption: 'Ein schöner Sonntag.',
    },
    transcriptionText: 'Musik spielt.',
    providerContent: JSON.stringify({
      kind: 'recipe_import_unavailable.v1',
      reason: 'no_recipe_in_audio_or_caption',
    }),
  });
  const classifiedResponse = await classified.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'video',
    sourceUrl: 'https://www.instagram.com/reel/no-recipe123/',
  }));
  assertEquals(classifiedResponse.status, 422);
  assertEquals(await classifiedResponse.json(), { error: 'instagram_recipe_not_found' });
  assertEquals(classified.refunds.length, 1);
});

Deno.test('returns an actionable error and refunds when Whisper fails', async () => {
  const { handler, calls, bookings, refunds } = setup({
    publicUrlAllowed: true,
    recipePage: {
      ok: true,
      text: 'Instagram',
      draft: null,
      videoUrl: 'https://scontent.cdninstagram.com/reel.mp4',
      instagramCaption: 'Linsensuppe: 200 g Linsen. Linsen weich kochen.',
    },
    transcriptionError: { status: 429, error: 'groq_transcription_rate_limited' },
  });

  const response = await handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'video',
    sourceUrl: 'https://www.instagram.com/reel/rate-limited/',
  }));

  assertEquals(response.status, 429);
  assertEquals(await response.json(), { error: 'groq_transcription_rate_limited' });
  assertEquals(calls, []);
  assertEquals(bookings.length, 1);
  assertEquals(refunds.length, 1);
});

Deno.test('returns a Shortcut-to-Photos fallback when an Instagram Reel has no public media URL', async () => {
  const { handler, calls, bookings } = setup({
    publicUrlAllowed: true,
    recipePage: { ok: true, text: '', draft: null, videoUrl: null },
  });

  const response = await handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'video',
    sourceUrl: 'https://www.instagram.com/reel/private123/',
  }));

  assertEquals(response.status, 422);
  assertEquals(await response.json(), { error: 'instagram_video_unavailable' });
  assertEquals(calls, []);
  assertEquals(bookings, []);
});

Deno.test('revocation after credit booking stops the provider and refunds the credit', async () => {
  let checks = 0;
  const { handler, calls, bookings, refunds } = setup({
    hasAiConsent: () => Promise.resolve(++checks === 1),
  });
  const response = await handler(request(ASSISTANT_RECIPE_REQUEST));
  assertEquals(response.status, 403);
  assertEquals(calls, []);
  assertEquals(bookings.length, 1);
  assertEquals(refunds.length, 1);
});

Deno.test('saved recipe fallback never masks lost consent after booking', async () => {
  const saved = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Tomate', quantity: 3, unit: 'piece' }],
  };
  for (const unavailable of [false, true]) {
    let checks = 0;
    const { handler, calls, bookings, refunds } = setup({
      context: { ...CONTEXT, recipes: [], householdRecipes: [saved] },
      hasAiConsent: () => {
        if (++checks === 1) return Promise.resolve(true);
        return unavailable ? Promise.reject(new Error('offline')) : Promise.resolve(false);
      },
    });
    const response = await handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Reicht der Vorrat für dieses Rezept?',
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: saved.recipeId },
      recipeShoppingMode: 'inventory_only',
    }));
    assertEquals(response.status, unavailable ? 503 : 403);
    assertEquals(await response.json(), {
      error: unavailable ? 'ai_consent_unavailable' : 'ai_consent_required',
    });
    assertEquals(calls, []);
    assertEquals(bookings.length, 1);
    assertEquals(refunds.length, 1);
  }
});

Deno.test('reads structured URL imports first and falls back to safe page text', async () => {
  const structured = setup({
    hasAiConsent: () => Promise.resolve(false),
    recipePage: { ok: true, text: 'Rezept', draft: RECIPE_IMPORT_RESULT },
  });
  const structuredResponse = await structured.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'url',
    sourceUrl: 'https://example.test/recipe',
  }));
  assertEquals(structuredResponse.status, 200);
  assertEquals((await structuredResponse.json()).source, 'structured');
  assertEquals(structured.bookings, []);
  assertEquals(structured.calls, []);

  const extracted = setup({
    providerContent: JSON.stringify(RECIPE_IMPORT_RESULT),
    recipePage: { ok: true, text: 'Mehl und Wasser vermischen.', draft: null },
  });
  const extractedResponse = await extracted.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'url',
    sourceUrl: 'https://example.test/recipe',
  }));
  assertEquals(extractedResponse.status, 200);
  assertStringIncludes(extracted.calls[0]?.user ?? '', 'Mehl und Wasser vermischen.');
});

Deno.test('handles failed and empty recipe pages and validates video source URLs', async () => {
  const unavailablePage = setup({
    recipePage: { ok: false, status: 502, error: 'source_unavailable' },
  });
  const pageFailure = await unavailablePage.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'url',
    sourceUrl: 'https://example.test/recipe',
  }));
  assertEquals(pageFailure.status, 502);

  const emptyPage = setup({ recipePage: { ok: true, text: '  ', draft: null } });
  const noText = await emptyPage.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'url',
    sourceUrl: 'https://example.test/recipe',
  }));
  assertEquals(noText.status, 422);

  const unsafeVideo = setup();
  const rejectedVideo = await unsafeVideo.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'video',
    sourceUrl: 'https://video.example/reel',
  }));
  assertEquals(rejectedVideo.status, 400);

  const video = setup({
    publicUrlAllowed: true,
    providerContent: JSON.stringify(RECIPE_IMPORT_RESULT),
  });
  const importedVideo = await video.handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'video',
    sourceUrl: 'https://video.example/reel',
  }));
  assertEquals(importedVideo.status, 200);
  assertStringIncludes(video.calls[0]?.transcript ?? '', 'video_url');
});

Deno.test('returns a context lookup error before booking credits or calling the provider', async () => {
  const { handler, calls, bookings, getContextReads } = setup({
    contextError: {
      status: 500,
      error: 'recipe_ingredients_lookup_failed',
      message: 'ingredient lookup failed',
    },
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was kann ich kochen?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));

  assertEquals(response.status, 500);
  assertEquals(await response.json(), {
    error: 'recipe_ingredients_lookup_failed',
  });
  assertEquals(getContextReads(), 1);
  assertEquals(bookings, []);
  assertEquals(calls, []);
});

Deno.test('rejects a provider model that differs from the allowlisted request', async () => {
  const { handler, refunds } = setup({ providerModel: 'google/gemma-4-31b-it' });
  const response = await handler(request(ASSISTANT_RECIPE_REQUEST));

  assertEquals(response.status, 502);
  assertEquals(await response.json(), { error: 'provider_model_mismatch' });
  assertEquals(refunds.length, 1);
});

Deno.test('does not call the provider or book credits without an active AI entitlement', async () => {
  const { handler, calls, bookings } = setup({ entitlementAllowed: false });
  const response = await handler(request(ASSISTANT_RECIPE_REQUEST));

  assertEquals(response.status, 402);
  assertEquals(calls, []);
  assertEquals(bookings, []);
});

Deno.test('rejects non-members before entitlement, context, booking, or provider calls', async () => {
  const { handler, calls, bookings, getContextReads } = setup({ memberAllowed: false });
  const response = await handler(request(ASSISTANT_RECIPE_REQUEST));

  assertEquals(response.status, 403);
  assertEquals(calls, []);
  assertEquals(bookings, []);
  assertEquals(getContextReads(), 0);
});

Deno.test('denies access when RevenueCat cannot confirm the current AI status', async () => {
  const { handler, calls, bookings } = setup({ entitlementUnavailable: true });
  const response = await handler(request(ASSISTANT_RECIPE_REQUEST));

  assertEquals(response.status, 503);
  assertEquals(calls, []);
  assertEquals(bookings, []);
});

Deno.test('does not call the provider when the credit booking is rejected', async () => {
  const { handler, calls, bookings } = setup({ bookingAllowed: false });
  const response = await handler(request(ASSISTANT_RECIPE_REQUEST));

  assertEquals(response.status, 429);
  assertEquals(bookings[0]?.action, 'suggestion');
  assertEquals(calls, []);
});

Deno.test('retries one empty provider response before refunding the assistant request', async () => {
  const { handler, calls, bookings, refunds, usageRecords } = setup({
    providerEmptyResponses: 1,
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Ich helfe dir gern.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Kannst du mir helfen?',
    history: [],
    includeHouseholdContext: false,
  }));

  assertEquals(response.status, 200);
  assertEquals((await response.json()).result.text, 'Ich helfe dir gern.');
  assertEquals(calls.length, 2);
  assertEquals(bookings.length, 1);
  assertEquals(refunds, []);
  assertEquals(usageRecords.length, 1);
});

Deno.test('recovers once from a rejected tool generation and bills one successful request', async () => {
  const configured = setup({
    providerInvalidToolCallResponses: 1,
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'I checked your stock.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Tell me a joke.',
    language: 'en',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 200);
  assertEquals((await response.json()).result.text, 'I checked your stock.');
  assertEquals(configured.calls.length, 2);
  assertEquals(configured.calls[0]?.tools.length, 8);
  assertEquals(configured.calls[1]?.tools.length, 8);
  assertStringIncludes(
    configured.calls[1]?.transcript ?? '',
    'The last request was rejected because tool-call arguments were not valid JSON.',
  );
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
  assertEquals(configured.usageRecords.length, 1);
});

Deno.test('refunds once when a rejected tool generation stays invalid after one retry', async () => {
  const configured = setup({ providerInvalidToolCallResponses: 2 });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Tell me a joke.',
    language: 'en',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));

  assertEquals(response.status, 502);
  assertEquals(await response.json(), { error: 'provider_request_failed' });
  assertEquals(configured.calls.length, 2);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, [{ requestId: 'request-1', subscriberUserId: 'subscriber-1' }]);
});

Deno.test('refunds once when the provider stays empty after the single retry', async () => {
  const { handler, calls, bookings, refunds } = setup({ providerEmptyResponses: 2 });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was kann ich kochen?',
    history: [],
    includeHouseholdContext: false,
    recipeShoppingMode: 'shopping_allowed',
  }));

  assertEquals(response.status, 502);
  assertEquals(await response.json(), { error: 'provider_empty_response' });
  assertEquals(calls.length, 2);
  assertEquals(bookings.length, 1);
  assertEquals(refunds, [{ requestId: 'request-1', subscriberUserId: 'subscriber-1' }]);
});

Deno.test('retries tool-shaped provider text once without executing the text as a tool', async () => {
  const pseudoCall = JSON.stringify({
    arguments: { query: 'Kartoffel' },
    kind: 'function_call',
    language: 'en',
    tool: 'search_recipes',
  });
  const configured = setup({
    providerContents: [
      pseudoCall,
      JSON.stringify({ kind: 'assistant_reply.v1', text: 'I checked the stock.', suggestions: [] }),
    ],
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Tell me a joke.',
    language: 'en',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.result.text, 'I checked the stock.');
  assertEquals(body.result.toolTrace, []);
  assertEquals(configured.calls.length, 2);
  assertEquals(configured.calls[1]?.toolMessageNames, []);
  assertEquals(configured.calls[1]?.transcript.includes(pseudoCall), true);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
  assertEquals(configured.usageRecords.length, 2);
});

Deno.test('retries code-fenced tool-shaped provider text without executing it', async () => {
  const pseudoCall = JSON.stringify({
    arguments: { query: 'Kartoffel' },
    kind: 'function_call',
    language: 'en',
    tool: 'search_recipes',
  });
  const configured = setup({
    providerContents: [
      `\`\`\`json\n${pseudoCall}\n\`\`\``,
      JSON.stringify({ kind: 'assistant_reply.v1', text: 'I checked the stock.', suggestions: [] }),
    ],
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Tell me a joke.',
    language: 'en',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.result.text, 'I checked the stock.');
  assertEquals(body.result.toolTrace, []);
  assertEquals(configured.calls.length, 2);
  assertEquals(configured.calls[1]?.toolMessageNames, []);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
});

Deno.test('retries tool JSON nested inside an assistant reply without executing it', async () => {
  const pseudoCall = JSON.stringify({
    arguments: { query: 'Milk' },
    kind: 'function_call',
    language: 'en',
    tool: 'get_inventory',
  });
  const configured = setup({
    providerContents: [
      JSON.stringify({
        kind: 'assistant_reply.v1',
        text: `I'll check the stock.\n\`\`\`json\n${pseudoCall}\n\`\`\``,
        suggestions: [],
      }),
      JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'I checked the stock.',
        suggestions: [],
      }),
    ],
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Tell me a joke.',
    language: 'en',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.result.text, 'I checked the stock.');
  assertEquals(body.result.toolTrace, []);
  assertEquals(configured.calls.length, 2);
  assertEquals(configured.calls[1]?.toolMessageNames, []);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
});

Deno.test('refunds when nested tool JSON remains in the assistant reply after recovery', async () => {
  const pseudoCall = JSON.stringify({
    arguments: {},
    kind: 'function_call',
    language: 'en',
    tool: 'get_inventory',
  });
  const repeatedReply = JSON.stringify({
    kind: 'assistant_reply.v1',
    text: `I checked the stock.\n\`\`\`json\n${pseudoCall}\n\`\`\``,
    suggestions: [],
  });
  const configured = setup({ providerContents: [repeatedReply, repeatedReply] });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Tell me a joke.',
    language: 'en',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 502);
  assertEquals(await response.json(), { error: 'invalid_assistant_reply' });
  assertEquals(configured.calls.length, 2);
  assertEquals(configured.calls[1]?.toolMessageNames, []);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, [{ requestId: 'request-1', subscriberUserId: 'subscriber-1' }]);
  assertEquals(configured.usageRecords.length, 2);
});

Deno.test('refunds when the provider repeats tool-shaped text after one recovery', async () => {
  const pseudoCall = JSON.stringify({
    arguments: {},
    kind: 'function_call',
    language: 'de',
    tool: 'get_inventory',
  });
  const configured = setup({ providerContents: [pseudoCall, pseudoCall] });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was ist im Vorrat?',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 502);
  assertEquals(await response.json(), { error: 'invalid_assistant_reply' });
  assertEquals(configured.calls.length, 2);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, [{ requestId: 'request-1', subscriberUserId: 'subscriber-1' }]);
  assertEquals(configured.usageRecords.length, 2);
});

Deno.test('refunds credits when the provider throws or a refund itself fails', async () => {
  const providerFailure = setup({ providerThrows: true });
  const providerResponse = await providerFailure.handler(request(ASSISTANT_RECIPE_REQUEST));
  assertEquals(providerResponse.status, 502);
  assertEquals(providerFailure.refunds.length, 1);

  const refundFailure = setup({ providerFailed: true, refundThrows: true });
  const refundResponse = await refundFailure.handler(request(ASSISTANT_RECIPE_REQUEST));
  assertEquals(refundResponse.status, 500);
  assertEquals(await refundResponse.json(), {
    error: 'credit_refund_failed',
    requestId: 'request-1',
    message: 'refund failed',
  });
});

Deno.test('applies the gateway rate limit before loading context or calling the provider', async () => {
  const { handler, calls, getContextReads } = setup({ rateLimited: true });
  const response = await handler(request(ASSISTANT_RECIPE_REQUEST));

  assertEquals(response.status, 429);
  assertEquals(await response.json(), { error: 'rate_limited' });
  assertEquals(calls, []);
  assertEquals(getContextReads(), 0);
});

Deno.test('capture remains read-only and does not load inventory context', async () => {
  const capture = {
    kind: 'inventory_capture_proposal.v1',
    items: [
      {
        rawText: 'etwas Spinat',
        normalizedName: 'Spinat',
        quantity: null,
        unit: null,
        perishability: 'perishable',
        storage: 'unknown',
        date: null,
        dateKind: null,
        confidence: 0.8,
        evidence: 'etwas Spinat',
        missingFields: ['quantity', 'unit', 'storage', 'date'],
      },
    ],
    questions: [],
    warnings: [],
  };
  const { handler, calls, bookings, getContextReads } = setup({
    providerContent: JSON.stringify(capture),
  });
  const response = await handler(
    request({
      skill: 'fam-inventory-capture',
      householdId: 'household-1',
      text: 'Ich habe etwas Spinat',
      locale: 'de-DE',
    }),
  );

  assertEquals(response.status, 200);
  assertEquals(calls[0]?.flow, AI_GATEWAY_FLOWS.inventoryCapture);
  assertEquals(calls[0]?.maxTokens, SHARED_COMPLETION_MAX_TOKENS);
  assert((await response.json()).result.items.length === 1);
  assertEquals(bookings[0]?.action, 'suggestion');
  assertEquals(getContextReads(), 0);
});

Deno.test('rejects capture evidence that is not present in the user text', async () => {
  const capture = {
    kind: 'inventory_capture_proposal.v1',
    items: [
      {
        rawText: 'etwas Spinat',
        normalizedName: 'Spinat',
        quantity: null,
        unit: null,
        perishability: 'perishable',
        storage: 'unknown',
        date: null,
        dateKind: null,
        confidence: 0.8,
        evidence: 'drei Tomaten',
        missingFields: ['quantity', 'unit', 'storage', 'date'],
      },
    ],
    questions: [],
    warnings: [],
  };
  const { handler } = setup({ providerContent: JSON.stringify(capture) });
  const response = await handler(
    request({
      skill: 'fam-inventory-capture',
      householdId: 'household-1',
      text: 'Ich habe etwas Spinat',
      locale: 'de-DE',
    }),
  );

  assertEquals(response.status, 502);
  assertEquals(await response.json(), {
    error: 'capture_evidence_not_grounded',
  });
});

Deno.test('extracts an embedded assistant JSON envelope without leaking it into the reply', async () => {
  const { handler } = setup({
    providerContent:
      'Hier ist die Antwort.\n```json\n{"kind":"assistant_reply.v1","text":"Frische Pilze bleiben im Kühlschrank am längsten haltbar.","suggestions":["Soll ich eine Portionszahl vorschlagen?","Soll ich sie in den Wochenplan einbauen?"]}\n```',
  });
  const response = await handler(
    request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Wie lagere ich frische Pilze am besten?',
      history: [],
      includeHouseholdContext: false,
    }),
  );

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.result, {
    kind: 'assistant_reply.v1',
    text: 'Frische Pilze bleiben im Kühlschrank am längsten haltbar.',
    suggestions: [
      'Soll ich eine Portionszahl vorschlagen?',
      'Soll ich sie in den Wochenplan einbauen?',
    ],
    proposals: [],
    recipeReferences: [],
    toolTrace: [],
    language: 'de',
  });
});

Deno.test('extracts pseudo-structured suggestions from an assistant text fallback', async () => {
  const { handler } = setup({
    providerContent:
      'Eine passende Pfanne.\nSuggestions: ["Soll ich sie in den Wochenplan aufnehmen?", "Was kochen wir morgen?"]',
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was hältst du davon?',
    history: [],
    includeHouseholdContext: false,
  }));

  assertEquals(response.status, 200);
  assertEquals((await response.json()).result, {
    kind: 'assistant_reply.v1',
    text: 'Eine passende Pfanne.',
    suggestions: ['Soll ich sie in den Wochenplan aufnehmen?', 'Was kochen wir morgen?'],
    proposals: [],
    recipeReferences: [],
    toolTrace: [],
    language: 'de',
  });
});

Deno.test('validates assistant recipe and week page references before provider calls', async () => {
  const householdRecipe = {
    ...CONTEXT.recipes[0]!,
    updatedAt: '2026-11-08T10:00:00.000Z',
  };
  const recipeRequest = setup({
    context: { ...CONTEXT, householdRecipes: [householdRecipe] },
    providerContent: 'Ich beziehe mich auf das Rezept Tomatenpfanne.',
  });
  const recipeResponse = await recipeRequest.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was kann ich daran ändern?',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
  }));

  assertEquals(recipeResponse.status, 200);
  assertStringIncludes(recipeRequest.calls[0]?.system ?? '', '"title":"Tomatenpfanne"');

  const foreignRecipeRequest = setup({ context: { ...CONTEXT, householdRecipes: [] } });
  const foreignRecipeResponse = await foreignRecipeRequest.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was kann ich daran ändern?',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: 'outside-household' },
  }));

  assertEquals(foreignRecipeResponse.status, 422);
  assertEquals(await foreignRecipeResponse.json(), { error: 'page_context_not_allowed' });
  assertEquals(foreignRecipeRequest.calls, []);
  assertEquals(foreignRecipeRequest.bookings, []);

  const invalidWeekRequest = setup();
  const invalidWeekResponse = await invalidWeekRequest.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was steht diese Woche an?',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'meal_plan', weekStartDate: '2026-02-30' },
  }));

  assertEquals(invalidWeekResponse.status, 422);
  assertEquals(await invalidWeekResponse.json(), { error: 'invalid_page_context' });
  assertEquals(invalidWeekRequest.calls, []);
  assertEquals(invalidWeekRequest.bookings, []);
});

Deno.test('rejects a selected unavailable recipe before provider calls or credit booking', async () => {
  const unavailableRecipeRequest = setup({
    context: {
      ...CONTEXT,
      householdRecipes: [],
      unavailableRecipeIds: ['recipe-1'],
    },
  });
  const response = await unavailableRecipeRequest.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Please check this recipe against our stock and list the missing quantities.',
    history: [],
    includeHouseholdContext: true,
    language: 'en',
    recipeShoppingMode: 'shopping_allowed',
    pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
  }));

  assertEquals(response.status, 422);
  assertEquals(await response.json(), { error: 'recipe_ingredients_unavailable' });
  assertEquals(unavailableRecipeRequest.calls, []);
  assertEquals(unavailableRecipeRequest.bookings, []);
  assertEquals(unavailableRecipeRequest.refunds, []);
});

Deno.test('accepts an attachment-only assistant message with an explicit default instruction', async () => {
  const { handler, calls } = setup({ providerContent: 'Das Bild zeigt ein Rezept.' });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: '',
    history: [],
    includeHouseholdContext: true,
    attachments: [{ filename: 'rezept.jpg', mimeType: 'image/jpeg', data: 'aGVsbG8=' }],
  }));

  assertEquals(response.status, 200);
  assertStringIncludes(
    calls[0]?.transcript ?? '',
    'Bitte analysiere den Anhang und hilf mir damit.',
  );
  assertStringIncludes(calls[0]?.transcript ?? '', 'data:image/jpeg;base64,aGVsbG8=');
});

Deno.test('assistant includes pantry stock and reports matching catalog recipe availability', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    householdRecipes: [],
    recipes: [{
      ...CONTEXT.recipes[0]!,
      source: 'catalog',
      slug: 'tomatenpfanne',
      coverImagePath: 'catalog/tomatenpfanne.jpg',
    }],
    inventory: {
      ...CONTEXT.inventory,
      lots: [
        ...CONTEXT.inventory.lots,
        {
          lotId: 'lot-rice',
          productId: null,
          normalizedName: 'Reis',
          quantity: 500,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'pantry',
        },
      ],
    },
  };
  const { handler, calls, getContextCalls } = setup({
    context,
    providerToolCalls: [
      { id: 'inventory-call', name: 'get_inventory', arguments: '{}' },
      { id: 'recipe-call', name: 'search_recipes', arguments: '{"query":"Tomate"}' },
    ],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Mit Tomate und Reis kannst du eine einfache Tomaten-Reis-Pfanne machen.',
      suggestions: [],
    }),
  });
  const response = await handler(
    request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Was kann ich heute essen?',
      history: [],
      includeHouseholdContext: true,
      focusedInventoryLotIds: ['lot-tomato'],
      recipeShoppingMode: 'inventory_only',
    }),
  );

  assertEquals(response.status, 200);
  assertEquals(getContextCalls()[0]?.focusedInventoryLotIds, ['lot-tomato']);
  assertEquals(getContextCalls()[0]?.householdRecipeSelection, { mode: 'all' });
  assertStringIncludes(calls[0].system, 'Beginne mit einer konkreten Idee');
  assertStringIncludes(calls[0].system, 'Zutatenmengen und Einheiten nur in der Zutatenliste');
  assertStringIncludes(
    calls[0].system,
    'vom Server bereitgestellten, passenden und begrenzten Katalogteilbestand',
  );
  assertStringIncludes(calls[0].system, '"foodRuleStatus":"clear"');
  assertStringIncludes(calls[0].system, '"today":"2026-09-01"');
  assertStringIncludes(calls[0].system, '"bestBefore":"2026-09-03"');
  assertStringIncludes(
    calls[0].system,
    'Bei einer Kochanfrage enthält der Vorrat nur Lose mit nicht überschrittenem bestBefore oder useBy',
  );
  assertStringIncludes(calls[0].system, 'Reis');
  assertStringIncludes(calls[0].system, 'Tomatenpfanne');
  assertStringIncludes(calls[1].transcript, 'Reis');
  assertStringIncludes(calls[1].transcript, 'Tomatenpfanne');
  assertEquals(calls[0].responseFormat, null);
  assertEquals(calls[1].responseFormat, null);
  assertEquals(calls[1].roles, ['system', 'user', 'assistant', 'tool', 'tool']);
  assertEquals(calls[1].assistantToolCallIds, ['inventory-call', 'recipe-call']);
  assertEquals(calls[1].toolCallIds, ['inventory-call', 'recipe-call']);
  const body = await response.json();
  assertEquals(body.result.proposals, []);
  assertEquals(body.result.recipeReferences[0].title, 'Tomatenpfanne');
  assertEquals(body.result.recipeReferences[0].inventory[0].status, 'sufficient');
  assertEquals(body.result.recipeReferenceStatus, 'linked');
  assertEquals(body.result.text, '');
});

Deno.test('assistant applies server-side soon-to-use inventory focus', async () => {
  const { handler, calls, getContextCalls } = setup({
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Für die bald ablaufenden Tomaten passt eine Tomatenpfanne.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was kann ich heute kochen?',
    history: [],
    includeHouseholdContext: true,
    inventoryFocus: 'soon_to_use',
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals(response.status, 422);
  assertEquals(getContextCalls()[0]?.inventoryFocus, 'soon_to_use');
  assertEquals(getContextCalls()[0]?.focusedInventoryLotIds, undefined);
  assertStringIncludes(calls[0]?.system ?? '', 'Priorisiere für diese Kochfrage');
});

Deno.test('returns an authoritative recipe reference when the final text names a known recipe', async () => {
  const recipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    coverImagePath: 'household-1/recipe-1.jpg',
  };
  const { handler } = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [recipe] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text:
        'Heute passt die Tomatenpfanne besonders gut.\n\nAlternative aus dem Vorrat (nicht gespeichert): Eine freie Pfanne.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was passt heute gut?',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(
    body.result.text,
    'Heute passt die Tomatenpfanne besonders gut.\n\nWeitere nicht verifizierte Rezeptideen wurden ausgeblendet.',
  );
  assertEquals(body.result.recipeReferences, [{
    recipeId: 'recipe-1',
    title: 'Tomatenpfanne',
    source: 'household',
    coverImagePath: 'household-1/recipe-1.jpg',
    inventoryComplete: true,
    inventory: [{
      id: 'recipe-1-0',
      name: 'Tomate',
      recipeQuantity: 1,
      recipeUnit: 'piece',
      status: 'sufficient',
      availableQuantity: 2,
      missingQuantity: 0,
      unit: 'piece',
    }],
  }]);
});

Deno.test('checks the selected household recipe even when the reply omits its exact title', async () => {
  const title = 'Hackfleisch-Kartoffel-Auflauf mit Spinat und Gouda';
  const recipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    title,
    ingredients: [
      { productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' },
      { productId: null, normalizedName: 'Gouda', quantity: null, unit: null },
      { productId: null, normalizedName: 'Salz', quantity: -1, unit: 'g' },
      { productId: null, normalizedName: 'Pfeffer', quantity: 1, unit: null },
    ],
  };
  const inventory = {
    ...CONTEXT.inventory,
    lots: [{
      ...CONTEXT.inventory.lots[0]!,
      normalizedName: 'Spinat',
      quantity: 0.125,
      unit: 'kg',
    }],
  };
  for (
    const [message, estimatedMinutes] of [
      [`Summarize the saved recipe ${title}. Identify what is missing from our stock.`, null],
      ['Please check this recipe against our household stock.', 20],
      ['Prüfe für dieses Rezept, welche Zutaten fehlen.', null],
    ] as const
  ) {
    const { handler } = setup({
      context: {
        inventory,
        recipes: [],
        householdRecipes: [{ ...recipe, estimatedMinutes }],
      },
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Here are the quantities.',
        suggestions: [],
      }),
    });
    const response = await handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message,
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: recipe.recipeId },
      recipeShoppingMode: 'shopping_allowed',
    }));
    assertEquals(response.status, 200, message);
    const { result } = await response.json();
    assertEquals(result.proposals, []);
    assertEquals(result.recipeReferenceStatus, 'linked');
    assertEquals(result.recipeReferences.map((ref: { title: string }) => ref.title), [title]);
    const [spinach, cheese, salt, pepper] = result.recipeReferences[0].inventory;
    assertEquals(spinach.recipeQuantity, 300);
    assertEquals(spinach.availableQuantity, 125);
    assertEquals(spinach.missingQuantity, 175);
    assertEquals(cheese.missingQuantity, null);
    assertEquals(salt.recipeQuantity, null);
    assertEquals(salt.missingQuantity, null);
    assertEquals(pepper.missingQuantity, null);
  }
});

Deno.test('offers a fully stocked generated alternative during a saved recipe stock check', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Tomate', quantity: 3, unit: 'piece' }],
  };
  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
    const { handler, bookings, calls, refunds } = setup({
      context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
      providerToolCalls: [{
        id: 'alternative',
        name: 'propose_recipe',
        arguments: JSON.stringify({
          servings: 2,
          title: 'Gericht mit Tomate',
          ingredients: [{
            name: 'Tomate',
            quantity: 2,
            unit: 'piece',
            confidence: 'high',
            inventoryLotId: 'lot-tomato',
          }],
          steps: ['Gare Tomate vollständig durch.'],
        }),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Der Vorrat reicht nicht vollständig.',
        suggestions: [],
      }),
    });
    const response = await handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Reicht der Vorrat für dieses Rezept?',
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
      recipeShoppingMode,
    }));
    assertEquals(response.status, 200);
    const { result } = await response.json();
    assertEquals(result.proposals, []);
    assertEquals(result.recipeAlternative, {
      kind: 'recipe_proposal.v1',
      title: 'Gericht mit Tomate',
      servings: 2,
      ingredients: [{
        name: 'Tomate',
        quantity: 2,
        unit: 'piece',
        confidence: 'high',
        inventoryLotId: 'lot-tomato',
        inventoryCheck: {
          status: 'sufficient',
          availableQuantity: 2,
          missingQuantity: 0,
          unit: 'piece',
        },
      }],
      steps: ['Gare Tomate vollständig durch.'],
      notes: null,
      warnings: [],
      alternative: true,
    });
    assertEquals(result.recipeReferences.length, 1);
    assertEquals(result.recipeReferences[0].inventory[0].recipeQuantity, 3);
    assertEquals(result.recipeReferences[0].inventory[0].status, 'insufficient');
    assertEquals(calls.length, 1);
    assertEquals(calls[0]?.parallelToolCalls, false);
    assertEquals(calls[0]?.system.includes('lot-tomato'), false);
    assertStringIncludes(calls[0]?.system ?? '', 'Nur Vorrat');
    assertEquals(calls[0]?.tools.map((tool) => tool.function.name), ['propose_recipe']);
    assertEquals(result.toolTrace.includes('propose_recipe'), true);
    assertEquals(bookings.length, 1);
    assertEquals(refunds, []);
  }
});

Deno.test('an alternative must respect an explicit ingredient list even when more stock exists', async () => {
  const saved = {
    ...CONTEXT.recipes[0]!,
    title: 'Auflauf',
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Tomate', quantity: 3, unit: 'piece' }],
  };
  const ingredients = [
    { name: 'Eier', quantity: 2, unit: 'piece', confidence: 'high' },
    { name: 'Butter', quantity: 5, unit: 'g', confidence: 'high' },
    { name: 'Tomate', quantity: 1, unit: 'piece', confidence: 'high' },
  ];
  const lots = ingredients.map(({ name, quantity, unit }) => ({
    ...CONTEXT.inventory.lots[0]!,
    lotId: name,
    productId: null,
    normalizedName: name,
    quantity,
    unit,
  }));
  for (
    const [count, message] of [
      [2, 'Reicht der Vorrat für den Auflauf? Alternative nur aus Eiern und Butter.'],
      [3, 'Reicht der Vorrat für den Auflauf? Alternative nur aus Eiern und Butter.'],
      [2, 'Reicht der Vorrat für den Auflauf? Bitte eine Alternative nur aus Eiern und Butter.'],
      [3, 'Reicht der Vorrat für den Auflauf? Alternative nur aus Eiern und Butter bitte.'],
    ] as const
  ) {
    const { handler, bookings } = setup({
      context: {
        ...CONTEXT,
        inventory: { ...CONTEXT.inventory, lots },
        recipes: [],
        householdRecipes: [saved],
      },
      providerToolCalls: [{
        id: 'alternative',
        name: 'propose_recipe',
        arguments: JSON.stringify({
          title: 'Rührei',
          servings: 1,
          ingredients: ingredients.slice(0, count),
          steps: ['Die Eier in Butter unter Rühren stocken lassen.'],
        }),
      }],
    });
    const response = await handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message,
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
      recipeShoppingMode: 'inventory_only',
    }));
    const { result, error } = await response.json();
    assertEquals(response.status, 200, error);
    assertEquals(result.recipeReferences.length, 1);
    assertEquals(Boolean(result.recipeAlternative), count === 2);
    assertEquals(bookings.length, 1);
  }
});

Deno.test('keeps the original and drops a German alternative from an English stock check', async () => {
  const saved = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Tomate', quantity: 3, unit: 'piece' }],
  };
  const configured = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [saved] },
    providerToolCalls: [{
      id: 'alternative',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        title: 'Tomatensuppe',
        servings: 1,
        ingredients: [{
          name: 'Tomate',
          quantity: 1,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: null,
        }],
        steps: ['Gib die Tomate in den Topf und erhitze sie.'],
      }),
    }],
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Reicht der Vorrat für dieses Rezept?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
    pageContext: { kind: 'recipe', recipeId: saved.recipeId },
  }));
  const { result } = await response.json();
  assertEquals(response.status, 200);
  assertEquals(result.recipeReferences[0].recipeId, saved.recipeId);
  assertEquals(result.recipeAlternative, undefined);
  assertEquals(result.toolTrace.includes('propose_recipe'), false);
  assertEquals(configured.calls.length, 1);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
});

Deno.test('does not offer a saved alternative that needs an expired lot', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
  };
  const alternative = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'recipe-expired-potato-alternative',
    source: 'household' as const,
    title: 'Kartoffelpfanne',
    ingredients: [{ productId: null, normalizedName: 'Kartoffel', quantity: 1, unit: 'piece' }],
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe, alternative],
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: [
          {
            lotId: 'lot-spinach',
            productId: null,
            normalizedName: 'Spinat',
            quantity: 125,
            unit: 'g',
            bestBefore: null,
            useBy: null,
            storage: 'fridge',
          },
          {
            lotId: 'lot-expired-potato',
            productId: null,
            normalizedName: 'Kartoffel',
            quantity: 2,
            unit: 'piece',
            bestBefore: '2026-12-01',
            useBy: null,
            storage: 'pantry',
          },
        ],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Die Bestandsauskunft ist fertig.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Reicht der Vorrat für dieses Rezept? Bitte eine Alternative.',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences.map((recipe: { title: string }) => recipe.title), [
    savedRecipe.title,
  ]);
  assertEquals(body.result.recipeReferences[0].inventory[0].missingQuantity, 175);
  assertEquals(body.result.recipeAlternative, undefined);
});

Deno.test('does not generate an alternative from expired-only stock', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    title: 'Hackfleisch-Auflauf',
    ingredients: [{ productId: null, normalizedName: 'Hackfleisch', quantity: 3, unit: 'g' }],
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe],
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-expired-ground-meat',
          normalizedName: 'Hackfleisch',
          quantity: 2,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          expiryDate: '2026-12-01',
        }],
      },
    },
    providerToolCalls: [{
      id: 'expired-stock-alternative',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 2,
        title: 'Gericht mit Tomate',
        ingredients: [{
          name: 'Hackfleisch',
          quantity: 2,
          unit: 'g',
          confidence: 'high',
          inventoryLotId: 'lot-expired-ground-meat',
        }],
        steps: ['Gare Tomate vollständig durch.'],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      language: 'de',
      text: 'Der Vorrat reicht nicht vollständig.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Habe ich alles für Hackfleisch-Auflauf? Bitte eine Alternative.',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences[0].recipeId, savedRecipe.recipeId);
  assertEquals(body.result.recipeReferences[0].inventory[0].availableQuantity, 0);
  assertEquals(body.result.recipeReferences[0].inventory[0].missingQuantity, null);
  assertEquals(body.result.recipeReferences[0].inventory[0].status, 'unknown');
  assertEquals(body.result.recipeAlternative, undefined);
});

Deno.test('finishes saved recipe alternative attempts after one provider call', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Tomate', quantity: 3, unit: 'piece' }],
  };
  const alternativeCall = (id: string, quantity: number) => ({
    id,
    name: 'propose_recipe',
    arguments: JSON.stringify({
      servings: 2,
      title: 'Gericht mit Tomate',
      ingredients: [{
        name: 'Tomate',
        quantity,
        unit: 'piece',
        confidence: 'high',
        inventoryLotId: 'lot-tomato',
      }],
      steps: ['Gare Tomate vollständig durch.'],
    }),
  });

  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
    for (
      const testCase of [
        {
          name: 'rejected proposal',
          calls: [alternativeCall('invalid', 3)],
          alternativeExpected: false,
        },
        {
          name: 'multiple proposals',
          calls: [alternativeCall('first', 2), alternativeCall('second', 2)],
          alternativeExpected: true,
        },
      ]
    ) {
      const { handler, bookings, calls, refunds } = setup({
        context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
        providerToolCalls: testCase.calls,
        providerContent: JSON.stringify({
          kind: 'assistant_reply.v1',
          text: 'Der Vorrat reicht nicht vollständig.',
          suggestions: [],
        }),
      });
      const response = await handler(request({
        skill: 'fam-assistant',
        householdId: 'household-1',
        message: 'Reicht der Vorrat für dieses Rezept?',
        history: [],
        includeHouseholdContext: true,
        pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
        recipeShoppingMode,
      }));
      const body = await response.json();

      const context = `${testCase.name}: ${recipeShoppingMode}`;
      assertEquals(response.status, 200, context);
      assertEquals(calls.length, 1, context);
      assertEquals(body.result.recipeReferences.length, 1, context);
      assertEquals(body.result.recipeReferences[0].inventory[0].status, 'insufficient');
      assertEquals(Boolean(body.result.recipeAlternative), testCase.alternativeExpected);
      assertEquals(bookings.length, 1);
      assertEquals(refunds, []);
    }
  }
});

Deno.test('keeps the original stock check without acting on tool-shaped provider text', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    title: 'Kartoffelauflauf',
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
  };
  const serializedAlternative = `\`\`\`json\n${
    JSON.stringify({
      tool: 'propose_recipe',
      arguments: { ingredients: [], steps: [] },
    })
  }\n\`\`\``;
  const context: GatewayCookingContext = {
    ...CONTEXT,
    recipes: [],
    householdRecipes: [savedRecipe],
    inventory: {
      ...CONTEXT.inventory,
      lots: [{
        lotId: 'lot-spinach',
        productId: null,
        normalizedName: 'Spinat',
        quantity: 125,
        unit: 'g',
        bestBefore: null,
        useBy: null,
        storage: 'fridge',
      }],
    },
  };
  for (
    const { message, language, defaultProvider, providerContent } of [
      {
        message: 'Reicht der Vorrat für dieses Rezept? Bitte eine Alternative.',
        language: 'en',
        defaultProvider: 'openrouter',
        providerContent: serializedAlternative,
      },
      {
        message: 'What ingredients are still missing for this casserole?',
        language: 'de',
        defaultProvider: 'groq',
        providerContent: JSON.stringify({
          arguments: { query: 'Spinat' },
          kind: 'function_call',
          language: 'en',
          tool: 'search_recipes',
        }),
      },
    ] as const
  ) {
    const configured = setup({ context, defaultProvider, providerContent });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message,
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
      recipeShoppingMode: 'inventory_only',
      language,
    }));
    const body = await response.json();

    assertEquals(response.status, 200);
    const original = body.result.recipeReferences[0];
    assertEquals(original.title, savedRecipe.title);
    assertObjectMatch(original.inventory[0], {
      recipeQuantity: 300,
      availableQuantity: 125,
      missingQuantity: 175,
    });
    assertEquals(body.result.recipeAlternative, undefined);
    assertEquals(body.result.toolTrace, []);
    assertEquals(body.result.proposals, []);
    assertEquals(configured.calls.length, 1);
    assertEquals(configured.bookings.length, 1);
    assertEquals(configured.refunds, []);
  }
});

Deno.test('keeps the original stock check when a free-text alternative is unverified', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe],
      inventory: {
        ...CONTEXT.inventory,
        lots: [{
          lotId: 'lot-spinach',
          productId: null,
          normalizedName: 'Spinat',
          quantity: 125,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        }],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Whisk two eggs, melt butter in a pan and cook the eggs until set.',
      suggestions: [],
    }),
  });

  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Reicht der Vorrat für dieses Rezept? Bitte eine Alternative.',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences[0].title, savedRecipe.title);
  assertEquals(body.result.recipeReferences[0].inventory[0].missingQuantity, 175);
  assertEquals(body.result.recipeAlternative, undefined);
  assertEquals(configured.calls.length, 1);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
});

Deno.test('keeps the original stock check when an optional tool call is not a recipe proposal', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe],
      inventory: {
        ...CONTEXT.inventory,
        lots: [{
          lotId: 'lot-spinach',
          productId: null,
          normalizedName: 'Spinat',
          quantity: 125,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        }],
      },
    },
    providerToolCalls: [{
      id: 'unusable-alternative',
      name: 'search_recipes',
      arguments: JSON.stringify({ query: 'Spinat' }),
    }],
  });

  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Reicht der Vorrat für dieses Rezept? Bitte eine Alternative.',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences[0].title, savedRecipe.title);
  assertEquals(body.result.recipeReferences[0].inventory[0].missingQuantity, 175);
  assertEquals(body.result.recipeAlternative, undefined);
  assertEquals(configured.calls.length, 1);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
});

Deno.test('answers selected saved recipe stock checks with gaps in either shopping mode', async () => {
  for (
    const message of [
      'Reicht der Vorrat für dieses Rezept?',
      'Welche Mengen fehlen?',
      'What is still missing?',
      'And what is still missing?',
      'What ingredients are still missing?',
      'What is still missing for this casserole?',
      'What ingredients are still missing for this casserole?',
      'How much is still missing for this casserole?',
      'Which ingredients are missing for this casserole?',
    ]
  ) {
    for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
      const savedRecipe = {
        ...CONTEXT.recipes[0]!,
        title: 'Kartoffelauflauf',
        source: 'household' as const,
        ingredients: [
          { productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' },
          { productId: null, normalizedName: 'Pfeffer', quantity: 1, unit: 'g' },
        ],
      };
      const { handler, bookings, calls, refunds } = setup({
        context: {
          ...CONTEXT,
          recipes: [],
          householdRecipes: [savedRecipe],
          inventory: {
            ...CONTEXT.inventory,
            lots: [
              {
                lotId: 'lot-spinach',
                productId: null,
                normalizedName: 'Spinat',
                quantity: 125,
                unit: 'g',
                bestBefore: null,
                useBy: null,
                storage: 'fridge',
              },
              {
                lotId: 'lot-pepper',
                productId: null,
                normalizedName: 'Pfeffer',
                quantity: 1,
                unit: 'package',
                bestBefore: null,
                useBy: null,
                storage: 'pantry',
              },
            ],
          },
        },
        providerContent: JSON.stringify({
          kind: 'assistant_reply.v1',
          text: 'Das Rezept reicht für alle Zutaten.',
          suggestions: [],
        }),
      });

      const response = await handler(request({
        skill: 'fam-assistant',
        householdId: 'household-1',
        message,
        history: [],
        includeHouseholdContext: true,
        pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
        recipeShoppingMode,
      }));
      const body = await response.json();

      assertEquals(response.status, 200);
      const inventory = body.result.recipeReferences[0]?.inventory;
      assertEquals(body.result.recipeReferenceStatus, 'linked');
      assertEquals(body.result.text, '');
      assertEquals(inventory?.[0], {
        id: `${savedRecipe.recipeId}-0`,
        name: 'Spinat',
        recipeQuantity: 300,
        recipeUnit: 'g',
        status: 'insufficient',
        availableQuantity: 125,
        missingQuantity: 175,
        unit: 'g',
      });
      assertEquals(inventory?.[1], {
        id: `${savedRecipe.recipeId}-1`,
        name: 'Pfeffer',
        recipeQuantity: 1,
        recipeUnit: 'g',
        status: 'unknown',
        availableQuantity: null,
        missingQuantity: null,
        unit: null,
      });
      assertEquals(bookings.length, 1);
      assertEquals(bookings[0]?.action, 'suggestion');
      assertEquals(refunds, []);
      assertEquals(calls.length, 1);
    }
  }
});

Deno.test('keeps the original saved recipe stock answer when an optional alternative fails', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe],
      inventory: {
        ...CONTEXT.inventory,
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-spinach',
          productId: null,
          normalizedName: 'Spinat',
          quantity: 125,
          unit: 'g',
        }],
      },
    },
    providerFailed: true,
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Reicht der Vorrat für dieses Rezept?',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences[0]?.recipeId, savedRecipe.recipeId);
  assertEquals(body.result.recipeReferences[0]?.inventory[0]?.missingQuantity, 175);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
  assertEquals(configured.calls.length, 1);
});

Deno.test('keeps the original saved recipe stock answer when provider JSON is truncated', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'saved-quiche-truncated-json',
    title: 'Quiche Lorraine',
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe],
      inventory: {
        ...CONTEXT.inventory,
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-spinach',
          productId: null,
          normalizedName: 'Spinat',
          quantity: 125,
          unit: 'g',
        }],
      },
    },
    providerContent: '{"kind":"assistant_reply.v1"',
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Habe ich alles für die Quiche Lorraine?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();
  const reference = body.result.recipeReferences[0];

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences.length, 1);
  assertEquals(reference.recipeId, savedRecipe.recipeId);
  assertEquals(reference.inventory[0].status, 'insufficient');
  assertEquals(reference.inventory[0].recipeQuantity, 300);
  assertEquals(reference.inventory[0].availableQuantity, 125);
  assertEquals(reference.inventory[0].missingQuantity, 175);
  assertEquals(body.result.suggestions, []);
  assertEquals(body.result.proposals, []);
  assertEquals(body.result.recipeAlternative, undefined);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
  assertEquals(configured.calls.length, 1);
});

Deno.test('keeps the original saved recipe stock answer for an invalid provider envelope', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'saved-quiche-invalid-envelope',
    title: 'Quiche Lorraine',
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe],
      inventory: {
        ...CONTEXT.inventory,
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-spinach',
          productId: null,
          normalizedName: 'Spinat',
          quantity: 125,
          unit: 'g',
        }],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: false,
      suggestions: 'invalid',
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Habe ich alles für die Quiche Lorraine?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();
  const reference = body.result.recipeReferences[0];

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences.length, 1);
  assertEquals(reference.recipeId, savedRecipe.recipeId);
  assertEquals(reference.inventory[0].status, 'insufficient');
  assertEquals(reference.inventory[0].recipeQuantity, 300);
  assertEquals(reference.inventory[0].availableQuantity, 125);
  assertEquals(reference.inventory[0].missingQuantity, 175);
  assertEquals(body.result.suggestions, []);
  assertEquals(body.result.proposals, []);
  assertEquals(body.result.recipeAlternative, undefined);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
  assertEquals(configured.calls.length, 1);
});

Deno.test('does not attach a stocked saved alternative after a provider stock-check fallback', async () => {
  const quiche = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'saved-quiche-fallback-alternative',
    title: 'Quiche Lorraine',
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Ei', quantity: 2, unit: 'piece' }],
  };
  const alternative = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'saved-stocked-alternative',
    source: 'household' as const,
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [quiche, alternative],
      inventory: {
        ...CONTEXT.inventory,
        lots: [
          ...CONTEXT.inventory.lots,
          {
            ...CONTEXT.inventory.lots[0]!,
            lotId: 'lot-eggs',
            productId: null,
            normalizedName: 'Ei',
            quantity: 1,
            unit: 'piece',
          },
        ],
      },
    },
    providerContent: '{"kind":"assistant_reply.v1"',
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Habe ich alles für die Quiche Lorraine?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(
    body.result.recipeReferences.map((recipe: { recipeId: string }) => recipe.recipeId),
    [
      quiche.recipeId,
    ],
  );
  assertEquals(body.result.recipeAlternative, undefined);
  assertEquals(body.result.proposals, []);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
});

Deno.test('keeps provider fallback behind explicit saved recipe ingredient exclusions', async () => {
  const quiche = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'saved-quiche-egg-exclusion',
    title: 'Quiche Lorraine',
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Ei', quantity: 2, unit: 'piece' }],
  };
  const context = {
    ...CONTEXT,
    recipes: [],
    householdRecipes: [quiche],
    inventory: {
      ...CONTEXT.inventory,
      lots: [{
        ...CONTEXT.inventory.lots[0]!,
        lotId: 'lot-eggs',
        productId: null,
        normalizedName: 'Ei',
        quantity: 1,
        unit: 'piece',
      }],
    },
  };
  const replies: Response[] = [];

  for (
    const providerContent of [
      JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Die Quiche Lorraine enthält Ei.',
        suggestions: [],
      }),
      '{"kind":"assistant_reply.v1"',
    ]
  ) {
    const configured = setup({ context, providerContent });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Habe ich alles für die Quiche Lorraine? Bitte ohne Eier.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'shopping_allowed',
    }));
    replies.push(response);

    assertEquals(response.status, 422);
    assertEquals(await response.json(), { error: 'inventory_recipe_unavailable' });
    assertEquals(configured.bookings.length, 1);
    assertEquals(configured.refunds.length, 1);
    assertEquals(configured.calls.length, 1);
  }
});

Deno.test('answers quantity-only saved-recipe follow-ups without generating an alternative', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [
      { productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' },
      { productId: null, normalizedName: 'Gouda', quantity: null, unit: null },
    ],
  };

  for (
    const { language, message } of [
      { language: 'de', message: 'Welche Mengen fehlen?' },
      { language: 'de', message: 'Welche Mengen fehlen noch?' },
      { language: 'de', message: 'Und welche Mengen fehlen?' },
      { language: 'de', message: 'Wie viel fehlt noch?' },
      { language: 'en', message: 'And what amounts are missing?' },
      { language: 'en', message: 'And which quantities are still missing?' },
      { language: 'en', message: 'How much is still missing?' },
      { language: 'en', message: 'What amounts are missing?' },
      { language: 'en', message: 'Which quantities are missing?' },
      { language: 'en', message: 'Welche Mengen fehlen?' },
    ] as const
  ) {
    const { handler, bookings, calls, refunds } = setup({
      context: {
        ...CONTEXT,
        recipes: [],
        householdRecipes: [savedRecipe],
        inventory: {
          ...CONTEXT.inventory,
          lots: [
            {
              lotId: 'lot-spinach',
              productId: null,
              normalizedName: 'Spinat',
              quantity: 125,
              unit: 'g',
              bestBefore: null,
              useBy: null,
              storage: 'fridge',
            },
            {
              lotId: 'lot-gouda',
              productId: null,
              normalizedName: 'Gouda',
              quantity: 1,
              unit: 'package',
              bestBefore: null,
              useBy: null,
              storage: 'fridge',
            },
          ],
        },
      },
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Die Bestandsmengen stehen beim gespeicherten Rezept.',
        suggestions: [],
      }),
    });
    const response = await handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language,
      message,
      history: [
        { role: 'user', text: 'Check this recipe against our stock. What is missing?' },
        { role: 'assistant', text: 'The stock quantities are shown with the recipe.' },
      ],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
      recipeShoppingMode: 'inventory_only',
    }));
    const body = await response.json();

    assertEquals(response.status, 200);
    assertEquals(body.result.recipeReferenceStatus, 'linked');
    assertEquals(body.result.text, '');
    assertEquals(body.result.recipeAlternative, undefined);
    assertEquals(body.result.proposals, []);
    assertEquals(
      body.result.recipeReferences[0].inventory.map((item: {
        status: string;
        recipeQuantity: number | null;
        availableQuantity: number | null;
        missingQuantity: number | null;
      }) => ({
        status: item.status,
        recipeQuantity: item.recipeQuantity,
        availableQuantity: item.availableQuantity,
        missingQuantity: item.missingQuantity,
      })),
      [
        {
          status: 'insufficient',
          recipeQuantity: 300,
          availableQuantity: 125,
          missingQuantity: 175,
        },
        {
          status: 'unknown',
          recipeQuantity: null,
          availableQuantity: null,
          missingQuantity: null,
        },
      ],
    );
    assertEquals(calls[0]?.tools, []);
    assertEquals(bookings.length, 1);
    assertEquals(bookings[0]?.action, 'suggestion');
    assertEquals(refunds, []);
  }
});

Deno.test('keeps a safe saved alternative out of a quantity-only saved-recipe follow-up', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
  };
  const stockedAlternative = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'recipe-potato',
    title: 'Kartoffelpfanne',
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Kartoffel', quantity: 1, unit: 'piece' }],
  };
  const { handler, bookings, calls, refunds } = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe, stockedAlternative],
      inventory: {
        ...CONTEXT.inventory,
        lots: [
          {
            lotId: 'lot-spinach',
            productId: null,
            normalizedName: 'Spinat',
            quantity: 125,
            unit: 'g',
            bestBefore: null,
            useBy: null,
            storage: 'fridge',
          },
          {
            lotId: 'lot-potato',
            productId: null,
            normalizedName: 'Kartoffel',
            quantity: 2,
            unit: 'piece',
            bestBefore: null,
            useBy: null,
            storage: 'pantry',
          },
        ],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Die Bestandsmengen stehen beim gespeicherten Rezept.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'What amounts are missing?',
    history: [
      { role: 'user', text: 'Check this recipe against our stock. What is missing?' },
      { role: 'assistant', text: 'The stock quantities are shown with the recipe.' },
    ],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences.map((recipe: { title: string }) => recipe.title), [
    savedRecipe.title,
  ]);
  assertEquals(body.result.recipeReferences[0].inventory[0].missingQuantity, 175);
  assertEquals(body.result.recipeAlternative, undefined);
  assertEquals(calls[0]?.tools, []);
  assertEquals(bookings.length, 1);
  assertEquals(refunds, []);
});

Deno.test('keeps the original before one verified saved alternative without another provider cycle', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
  };
  const alternative = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'recipe-potato',
    source: 'household' as const,
    title: 'Kartoffelpfanne',
    ingredients: [{ productId: null, normalizedName: 'Kartoffel', quantity: 1, unit: 'piece' }],
  };
  const { handler, bookings, calls, refunds } = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe, alternative],
      inventory: {
        ...CONTEXT.inventory,
        lots: [
          {
            lotId: 'lot-spinach',
            productId: null,
            normalizedName: 'Spinat',
            quantity: 125,
            unit: 'g',
            bestBefore: null,
            useBy: null,
            storage: 'fridge',
          },
          {
            lotId: 'lot-potato',
            productId: null,
            normalizedName: 'Kartoffel',
            quantity: 2,
            unit: 'piece',
            bestBefore: null,
            useBy: null,
            storage: 'pantry',
          },
        ],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Die Bestandsauskunft ist fertig.',
      suggestions: [],
    }),
  });

  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Reicht der Vorrat für dieses Rezept? Bitte eine Alternative.',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences.map((recipe: { title: string }) => recipe.title), [
    savedRecipe.title,
    'Kartoffelpfanne',
  ]);
  assertEquals(body.result.recipeReferences[0].inventory[0].missingQuantity, 175);
  assertEquals(body.result.recipeReferences[1].inventory[0].status, 'sufficient');
  assertEquals(body.result.recipeReferences[1].alternative, true);
  assertEquals(calls.length, 1);
  assertEquals(bookings.length, 1);
  assertEquals(refunds, []);
});

Deno.test('does not suggest a saved alternative when the selected recipe has enough stock', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Tomate', quantity: 1, unit: 'piece' }],
  };
  const alternative = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'recipe-potato',
    source: 'household' as const,
    title: 'Kartoffelpfanne',
    ingredients: [{ productId: null, normalizedName: 'Kartoffel', quantity: 1, unit: 'piece' }],
  };
  const configured = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe, alternative] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der Vorrat reicht.',
      suggestions: [],
    }),
  });

  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Reicht der Vorrat für dieses Rezept? Bitte eine Alternative.',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences.map((recipe: { title: string }) => recipe.title), [
    savedRecipe.title,
  ]);
  assertEquals(configured.calls.length, 1);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
});

Deno.test('distinguishes a saved recipe stock question from a new pantry-based version', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
  };
  const genericRecipeTitle = {
    ...savedRecipe,
    recipeId: 'recipe-generic-title',
    title: 'Recipe',
  };
  const stockCheck = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe, genericRecipeTitle] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'I checked the saved recipe.',
      suggestions: [],
    }),
  });
  const stockResponse = await stockCheck.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Do I have everything for this recipe?',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));
  assertEquals(stockResponse.status, 200);
  assertEquals(stockCheck.calls[0]?.tools.map((tool) => tool.function.name), ['propose_recipe']);
  assertEquals((await stockResponse.json()).result.recipeReferenceStatus, 'linked');

  const newRecipe = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Please use the recipe tool.',
      suggestions: [],
    }),
  });
  const newRecipeResponse = await newRecipe.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Create a new version of this recipe using my pantry.',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'shopping_allowed',
  }));
  assertEquals(newRecipeResponse.status, 502);
  assertEquals(
    newRecipe.calls[0]?.tools.some((tool) => tool.function.name === 'propose_recipe'),
    true,
  );
});

Deno.test('does not answer a new recipe request with the open recipe title alone', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{
      productId: 'product-tomato',
      normalizedName: 'Tomate',
      quantity: 3,
      unit: 'piece',
    }],
  };
  const newRecipeResults = [];
  for (
    const message of [
      'Create a new version of this recipe using my pantry.',
      'Make me a frittata',
    ]
  ) {
    const configured = setup({
      context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Tomatenpfanne.',
        suggestions: [],
        language: 'en',
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'en',
      message,
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
      recipeShoppingMode: 'shopping_allowed',
    }));

    newRecipeResults.push({
      message,
      status: response.status,
      body: await response.json(),
      bookingCount: configured.bookings.length,
      refundCount: configured.refunds.length,
      newRecipeContextPrompt: configured.calls[0]?.system.includes(savedRecipe.title) &&
        configured.calls[0].tools.length === 1 &&
        configured.calls[0].tools[0].function.name === 'propose_recipe',
    });
  }

  const validPageReference = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'The Tomatenpfanne matches.',
      suggestions: [],
      language: 'en',
    }),
  });
  const matchingResponse = await validPageReference.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Show me this recipe.',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'shopping_allowed',
  }));
  const matchingBody = await matchingResponse.json();

  assertEquals(newRecipeResults, [
    {
      message: 'Create a new version of this recipe using my pantry.',
      status: 502,
      body: { error: 'invalid_recipe_proposal' },
      bookingCount: 1,
      refundCount: 1,
      newRecipeContextPrompt: true,
    },
    {
      message: 'Make me a frittata',
      status: 502,
      body: { error: 'invalid_recipe_proposal' },
      bookingCount: 1,
      refundCount: 1,
      newRecipeContextPrompt: true,
    },
  ]);
  assertEquals(matchingResponse.status, 200);
  assertEquals(matchingBody.result.recipeReferences[0].recipeId, savedRecipe.recipeId);

  const searchedRecipe = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'recipe-2',
    title: 'Frittata with Tomato',
    source: 'household' as const,
  };
  const validSearch = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe, searchedRecipe],
    },
    providerToolCalls: [{
      id: 'search-call',
      name: 'search_recipes',
      arguments: JSON.stringify({ query: 'Tomato' }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'I found a Frittata with Tomato recipe.',
      suggestions: [],
      language: 'en',
    }),
  });
  const searchResponse = await validSearch.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Show me a recipe with tomatoes.',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'shopping_allowed',
  }));
  const searchBody = await searchResponse.json();
  assertEquals(searchResponse.status, 200);
  assertEquals(searchBody.result.recipeReferences[0].recipeId, searchedRecipe.recipeId);

  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
    const searchOnlyNewRecipe = setup({
      context: {
        ...CONTEXT,
        recipes: [],
        householdRecipes: [savedRecipe, searchedRecipe],
      },
      providerToolCalls: [{
        id: 'search-call',
        name: 'search_recipes',
        arguments: JSON.stringify({ query: 'Frittata' }),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'I found a Frittata recipe.',
        suggestions: [],
        language: 'en',
      }),
    });
    const newSearchResponse = await searchOnlyNewRecipe.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'en',
      message: 'Make me a frittata',
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
      recipeShoppingMode,
    }));
    assertEquals(
      newSearchResponse.status,
      recipeShoppingMode === 'inventory_only' ? 422 : 502,
      recipeShoppingMode,
    );
    assertEquals(
      await newSearchResponse.json(),
      {
        error: recipeShoppingMode === 'inventory_only'
          ? 'inventory_recipe_unavailable'
          : 'invalid_recipe_proposal',
      },
      recipeShoppingMode,
    );
    assertEquals(searchOnlyNewRecipe.bookings.length, 1, recipeShoppingMode);
    assertEquals(searchOnlyNewRecipe.refunds.length, 1, recipeShoppingMode);
  }
});

Deno.test('returns late recipe prose through the free shopping-choice recovery path', async () => {
  const unverifiedReplies = [
    'Scrambled eggs for two\nIngredients:\n2 eggs\n1 tbsp butter\nSteps:\n1. Mix the eggs.\n2. Cook them in butter.',
    'Whisk two eggs, melt butter in a pan and cook the eggs until set.',
    'Blend 200 g tomatoes with 1 tbsp oil. Chill for 30 minutes.',
  ];
  for (const text of unverifiedReplies) {
    const configured = setup({
      providerContent: JSON.stringify({ kind: 'assistant_reply.v1', text, suggestions: [] }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Can you help me plan tonight?',
      history: [],
      includeHouseholdContext: true,
    }));

    assertEquals(response.status, 422);
    assertEquals(await response.json(), { error: 'recipe_shopping_choice_required' });
    assertEquals(configured.bookings.length, 1);
    assertEquals(configured.refunds, [{
      requestId: 'request-1',
      subscriberUserId: 'subscriber-1',
    }]);
  }
});

Deno.test('a shopping-list mention does not hide unverified recipe prose', async () => {
  const recipeProse = 'Heat the pan, add the eggs and cook until set.';
  for (const text of [recipeProse, `${recipeProse} The shopping list is empty.`]) {
    const configured = setup({
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text,
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Can you help me plan tonight?',
      language: 'en',
      history: [],
      includeHouseholdContext: true,
    }));

    assertEquals(response.status, 422, text);
    assertEquals(await response.json(), { error: 'recipe_shopping_choice_required' });
    assertEquals(configured.bookings.length, 1);
    assertEquals(configured.refunds, [{
      requestId: 'request-1',
      subscriberUserId: 'subscriber-1',
    }]);
  }
});

Deno.test('returns recipe prose from a selected recipe page through shopping-choice recovery', async () => {
  const savedRecipe = { ...CONTEXT.recipes[0]!, source: 'household' as const };
  const configured = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Whisk two eggs, melt butter in a pan and cook the eggs until set.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Can you help me plan tonight?',
    language: 'en',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
  }));

  assertEquals(response.status, 422);
  assertEquals(await response.json(), { error: 'recipe_shopping_choice_required' });
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, [{
    requestId: 'request-1',
    subscriberUserId: 'subscriber-1',
  }]);
});

Deno.test('returns recipe prose after a recipe search through shopping-choice recovery', async () => {
  const savedRecipe = { ...CONTEXT.recipes[0]!, source: 'household' as const };
  const configured = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Whisk two eggs, melt butter in a pan and cook the eggs until set.',
      suggestions: [],
    }),
    providerToolRounds: [[{
      id: 'search-1',
      name: 'search_recipes',
      arguments: JSON.stringify({ query: savedRecipe.title }),
    }]],
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Can you help me plan tonight?',
    language: 'en',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 422);
  assertEquals(await response.json(), { error: 'recipe_shopping_choice_required' });
  assertEquals(configured.calls.length, 2);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, [{
    requestId: 'request-1',
    subscriberUserId: 'subscriber-1',
  }]);
});

Deno.test('keeps the original response when no loaded alternative is available', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
  };
  const { handler, bookings, calls, refunds } = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe],
      inventory: {
        ...CONTEXT.inventory,
        lots: [
          {
            lotId: 'lot-spinach',
            productId: null,
            normalizedName: 'Spinat',
            quantity: 125,
            unit: 'g',
            bestBefore: null,
            useBy: null,
            storage: 'fridge',
          },
          {
            lotId: 'lot-potato',
            productId: null,
            normalizedName: 'Kartoffel',
            quantity: 2,
            unit: 'piece',
            bestBefore: null,
            useBy: null,
            storage: 'pantry',
          },
        ],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Die Bestandsauskunft ist fertig.',
      suggestions: [],
    }),
  });

  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Reicht der Vorrat für dieses Rezept? Bitte eine Alternative.',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences[0].title, savedRecipe.title);
  assertEquals(body.result.recipeReferences[0].inventory[0].missingQuantity, 175);
  assertEquals(body.result.proposals, []);
  assertEquals(body.result.recipeAlternative, undefined);
  assertEquals(calls[0]?.tools.map((tool) => tool.function.name), ['propose_recipe']);
  assertEquals(calls.length, 1);
  assertEquals(bookings.length, 1);
  assertEquals(refunds, []);
});

Deno.test('returns the original stock check when a saved alternative is not fully stocked', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
  };
  const understockedAlternative = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'recipe-potato',
    source: 'household' as const,
    title: 'Kartoffelpfanne',
    ingredients: [{ productId: null, normalizedName: 'Kartoffel', quantity: 3, unit: 'piece' }],
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe, understockedAlternative],
      inventory: {
        ...CONTEXT.inventory,
        lots: [
          {
            lotId: 'lot-spinach',
            productId: null,
            normalizedName: 'Spinat',
            quantity: 125,
            unit: 'g',
            bestBefore: null,
            useBy: null,
            storage: 'fridge',
          },
          {
            lotId: 'lot-potato',
            productId: null,
            normalizedName: 'Kartoffel',
            quantity: 2,
            unit: 'piece',
            bestBefore: null,
            useBy: null,
            storage: 'pantry',
          },
        ],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Die Bestandsauskunft ist fertig.',
      suggestions: [],
    }),
  });

  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Reicht der Vorrat für dieses Rezept? Bitte eine Alternative.',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences.map((recipe: { title: string }) => recipe.title), [
    savedRecipe.title,
  ]);
  assertEquals(body.result.recipeReferences[0].inventory[0].missingQuantity, 175);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
});

Deno.test('rejects a stock-only draft with an empty instruction', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    title: 'Spinatauflauf',
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe],
      inventory: {
        ...CONTEXT.inventory,
        lots: [
          {
            lotId: 'lot-spinach',
            productId: null,
            normalizedName: 'Spinat',
            quantity: 125,
            unit: 'g',
            bestBefore: null,
            useBy: null,
            storage: 'fridge',
          },
          {
            lotId: 'lot-potato',
            productId: null,
            normalizedName: 'Kartoffel',
            quantity: 2,
            unit: 'piece',
            bestBefore: null,
            useBy: null,
            storage: 'pantry',
          },
        ],
      },
    },
    providerToolCalls: [{
      id: 'weak-alternative',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 1,
        title: 'Kartoffelpfanne',
        ingredients: [{
          name: 'Kartoffel',
          quantity: 1,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-potato',
        }],
        steps: ['   '],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der Bestandsbefund ist bereit.',
      suggestions: [],
    }),
  });

  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was kann ich nur aus meinem Vorrat kochen?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 422);
  assertEquals(body.error, 'inventory_recipe_unavailable');
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds.length, 1);
});

Deno.test('blocks a page stock check before booking when food rules cannot verify the selected recipe', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
    allergenProjection: {
      status: 'unknown' as const,
      allergenIds: [],
      conflictingAllergenIds: [],
      unknownAllergenIds: ['EU_08_NUTS' as const],
      rulesUpdatedAt: '2026-09-01T10:00:00.000Z',
      knowledgeVersion: 'allergen-knowledge-v3',
    },
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe],
      foodRules: {
        allergies: ['Nüsse'],
        allergyCodes: ['tree-nuts'],
        intolerances: [],
        avoidFoods: [],
        updatedAt: '2026-09-01T10:00:00.000Z',
      },
      inventory: {
        ...CONTEXT.inventory,
        lots: [{
          lotId: 'lot-spinach',
          productId: null,
          normalizedName: 'Spinat',
          quantity: 400,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        }],
      },
    },
    providerToolRounds: [[{
      id: 'unverified-alternative',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 2,
        title: 'Gericht mit Tomate',
        ingredients: [{
          name: 'Spinat',
          quantity: 100,
          unit: 'g',
          confidence: 'high',
          inventoryLotId: 'lot-spinach',
        }],
        steps: ['Gare Tomate vollständig durch.'],
      }),
    }]],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Ich habe ein Rezept gefunden.',
      suggestions: [],
    }),
  });

  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Reicht der Vorrat für dieses Rezept?',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals(response.status, 422);
  assertEquals(await response.json(), { error: 'recipe_food_rules_unavailable' });
  assertEquals(configured.calls, []);
  assertEquals(configured.bookings, []);
  assertEquals(configured.refunds, []);
});

Deno.test('keeps the original stock check and filters a saved alternative blocked by food rules', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Spinat', quantity: 300, unit: 'g' }],
    allergenProjection: {
      status: 'clear' as const,
      allergenIds: ['EU_08_NUTS' as const],
      conflictingAllergenIds: [],
      unknownAllergenIds: [],
      rulesUpdatedAt: '2026-09-01T10:00:00.000Z',
      knowledgeVersion: 'allergen-knowledge-v3',
    },
  };
  const safeSavedRecipe = {
    ...savedRecipe,
    allergenProjection: {
      status: 'clear' as const,
      allergenIds: ['EU_08_NUTS' as const],
      conflictingAllergenIds: [],
      unknownAllergenIds: [],
      rulesUpdatedAt: '2026-09-01T10:00:00.000Z',
      knowledgeVersion: 'allergen-knowledge-v3',
    },
    canonicalIngredientMappingComplete: true,
    canonicalIngredientIds: ['ingredient-spinach'],
    ingredientDataComplete: true,
  };
  const unsafeAlternative = {
    ...savedRecipe,
    recipeId: 'recipe-unsafe-alternative',
    title: 'Nusspfanne',
    ingredients: [{ productId: null, normalizedName: 'Nüsse', quantity: 100, unit: 'g' }],
    allergenProjection: {
      status: 'clear' as const,
      allergenIds: ['EU_08_NUTS' as const],
      conflictingAllergenIds: ['EU_08_NUTS' as const],
      unknownAllergenIds: [],
      rulesUpdatedAt: '2026-09-01T10:00:00.000Z',
      knowledgeVersion: 'allergen-knowledge-v3',
    },
    canonicalIngredientMappingComplete: true,
    canonicalIngredientIds: ['ingredient-nuts'],
    ingredientDataComplete: true,
  };
  const { handler, bookings, calls, refunds } = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [safeSavedRecipe, unsafeAlternative],
      foodRules: {
        allergies: ['Nüsse'],
        allergyCodes: ['tree-nuts'],
        intolerances: [],
        avoidFoods: [],
        updatedAt: '2026-09-01T10:00:00.000Z',
      },
      inventory: {
        ...CONTEXT.inventory,
        lots: [
          {
            lotId: 'lot-spinach',
            productId: null,
            normalizedName: 'Spinat',
            quantity: 125,
            unit: 'g',
            bestBefore: null,
            useBy: null,
            storage: 'fridge',
          },
          {
            lotId: 'lot-potato',
            productId: null,
            normalizedName: 'Kartoffel',
            quantity: 2,
            unit: 'piece',
            bestBefore: null,
            useBy: null,
            storage: 'pantry',
          },
          {
            lotId: 'lot-nuts',
            productId: null,
            normalizedName: 'Nüsse',
            quantity: 100,
            unit: 'g',
            bestBefore: null,
            useBy: null,
            storage: 'pantry',
          },
        ],
      },
    },
    providerToolCalls: [{
      id: 'unexpected-free-alternative',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        title: 'Kartoffelpfanne',
        servings: 1,
        ingredients: [{
          name: 'Kartoffel',
          quantity: 1,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-potato',
        }],
        steps: ['Kartoffeln mit Nüssen braten.'],
      }),
    }],
  });

  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Reicht der Vorrat für dieses Rezept? Bitte eine Alternative.',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences.map((recipe: { title: string }) => recipe.title), [
    savedRecipe.title,
  ]);
  assertEquals(body.result.proposals, []);
  assertEquals(body.result.recipeReferenceStatus, 'food_rules_checked');
  assertEquals(body.result.recipeAlternative, undefined);
  assertEquals(JSON.stringify(body).includes('Kartoffelpfanne'), false);
  assertEquals(calls.length, 1);
  assertEquals(calls[0].tools, []);
  assertEquals(bookings.length, 1);
  assertEquals(refunds, []);
});

Deno.test('checks a selected recipe but cannot replace an unrelated or contradictory request', async () => {
  for (
    const [message, recipeShoppingMode, status] of [
      ['Check this recipe against our stock.', 'inventory_only', 200],
      ['Suggest a new recipe for dinner.', 'shopping_allowed', 502],
      ['Prüfe dieses Rezept ohne Tomate.', 'shopping_allowed', 502],
    ] as const
  ) {
    const { handler, bookings, refunds } = setup({
      context: {
        ...CONTEXT,
        recipes: [],
        householdRecipes: [{
          ...CONTEXT.recipes[0]!,
          ingredients: [{ productId: null, normalizedName: 'Tomate', quantity: 4, unit: 'piece' }],
        }],
      },
      providerContent: 'Hier ist die Übersicht.',
    });
    const response = await handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message,
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
      recipeShoppingMode,
    }));
    assertEquals(response.status, status);
    assertEquals(bookings.length, 1);
    assertEquals(refunds.length, status === 200 ? 0 : 1);
  }
});

Deno.test('shopping choice accepts a matching saved recipe and reports its missing ingredients', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'household-broccoli',
    source: 'household' as const,
    title: 'Brokkoli-Auflauf',
    ingredients: [{
      productId: null,
      normalizedName: 'Brokkoli',
      quantity: 300,
      unit: 'g',
    }],
  };
  const { handler, calls } = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
    providerToolCalls: [{
      id: 'saved-recipe-search',
      name: 'search_recipes',
      arguments: JSON.stringify({ query: 'Brokkoli' }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Das gespeicherte Rezept Brokkoli-Auflauf passt.',
      suggestions: [],
    }),
  });

  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Zeig mir ein Rezept mit Brokkoli.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.proposals, []);
  assertEquals(body.result.recipeReferences[0].title, 'Brokkoli-Auflauf');
  assertEquals(body.result.recipeReferences[0].inventory, [{
    id: 'household-broccoli-0',
    name: 'Brokkoli',
    recipeQuantity: 300,
    recipeUnit: 'g',
    status: 'insufficient',
    availableQuantity: 0,
    missingQuantity: 300,
    unit: 'g',
  }]);
  assertEquals(body.result.recipeReferenceStatus, 'linked');
  assertEquals(body.result.text, '');
  assertEquals(calls[0]?.toolMessageNames, []);

  const mentionedWithoutSearch = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Das gespeicherte Rezept Brokkoli-Auflauf passt.',
      suggestions: [],
    }),
  });
  const mentionedResponse = await mentionedWithoutSearch.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Zeig mir ein Rezept mit Brokkoli.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  const mentionedBody = await mentionedResponse.json();
  assertEquals(mentionedResponse.status, 200);
  assertEquals(mentionedBody.result.recipeReferences[0].title, 'Brokkoli-Auflauf');
  assertEquals(mentionedBody.result.recipeReferences[0].inventory[0].missingQuantity, 300);

  for (
    const message of [
      'Zeig mir ein Rezept mit 300 g Brokkoli.',
      'Zeig mir ein Rezept mit Brokkoli bitte.',
      'Show me a recipe with broccoli for tonight.',
    ]
  ) {
    const matchingSearch = setup({
      context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        language: message.startsWith('Show') ? 'en' : 'de',
        text: message.startsWith('Show')
          ? 'The saved recipe Brokkoli-Auflauf matches.'
          : 'Das gespeicherte Rezept Brokkoli-Auflauf passt.',
        suggestions: [],
      }),
    });
    const matchingResponse = await matchingSearch.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: message.startsWith('Show') ? 'en' : 'de',
      message,
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'shopping_allowed',
    }));
    const matchingBody = await matchingResponse.json();
    assertEquals(matchingResponse.status, 200, message);
    assertEquals(matchingBody.result.recipeReferences[0].recipeId, savedRecipe.recipeId);
  }

  const stockOnly = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
    providerToolCalls: [{
      id: 'stock-saved-recipe-search',
      name: 'search_recipes',
      arguments: JSON.stringify({ query: 'Brokkoli' }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Das gespeicherte Rezept Brokkoli-Auflauf passt.',
      suggestions: [],
    }),
  });
  const stockOnlyResponse = await stockOnly.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Zeig mir ein Rezept mit Brokkoli.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  assertEquals(stockOnlyResponse.status, 422);
  assertEquals((await stockOnlyResponse.json()).error, 'inventory_recipe_unavailable');
  assertEquals(stockOnly.refunds.length, 1);
});

Deno.test('keeps partial stock amounts additive for older recipe draft parsers', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        lots: [
          ...CONTEXT.inventory.lots,
          {
            lotId: 'lot-eggs',
            productId: null,
            normalizedName: 'Eier',
            quantity: 10,
            unit: 'Stück',
            bestBefore: null,
            useBy: null,
            storage: 'fridge',
          },
        ],
        truncated: true,
        omittedCount: 1,
      },
    },
    providerToolCalls: [{
      id: 'partial-stock-draft',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 1,
        title: 'Rührei',
        ingredients: [{
          name: 'Eier',
          quantity: 20,
          unit: 'Stück',
          confidence: 'high',
          inventoryLotId: 'lot-eggs',
        }],
        steps: ['Die Eier verquirlen und unter Rühren stocken lassen.'],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der Entwurf ist bereit.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Gericht mit Eiern.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.result.proposals[0].ingredients[0].inventoryCheck, {
    status: 'unknown',
    availableQuantity: null,
    missingQuantity: null,
    unit: null,
    isLowerBound: true,
    availableLowerBound: { quantity: 10, unit: 'Stück' },
  });
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
});

Deno.test('localizes a saved recipe mentioned in the final answer using its response language', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'household-broccoli',
    source: 'household' as const,
    title: 'Brokkoli-Auflauf',
    ingredients: [{
      productId: null,
      normalizedName: 'Brokkoli',
      quantity: 300,
      unit: 'g',
    }],
  };
  const { handler, calls } = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'The saved recipe Brokkoli-Auflauf matches.',
      suggestions: [],
      language: 'en',
    }),
  });

  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Show me a recipe with Brokkoli.',
    history: [],
    language: 'en',
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.language, 'en');
  assertEquals(body.result.recipeReferenceStatus, 'linked');
  assertEquals(body.result.text, '');
  assertEquals(body.result.recipeReferences[0].inventory[0].missingQuantity, 300);
  assertEquals(calls[0]?.toolMessageNames, []);
});

Deno.test('ignores stored recipe titles when checking reply language', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'household-soup',
    source: 'household' as const,
    title: 'Die Suppe ist toll',
  };
  const configured = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'The recipe Die Suppe ist toll is available.',
      suggestions: [],
      language: 'en',
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'What did I save?',
    history: [],
    includeHouseholdContext: true,
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.text, 'The recipe Die Suppe ist toll is available.');
  assertEquals(body.result.recipeReferences[0].title, savedRecipe.title);
});

Deno.test('saved recipe checks do not claim exact shortages from a truncated inventory', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'household-tomato',
    source: 'household' as const,
    title: 'Tomatenpfanne',
    ingredients: [{
      productId: 'product-tomato',
      normalizedName: 'Tomate',
      quantity: 3,
      unit: 'piece',
    }],
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe],
      inventory: { ...CONTEXT.inventory, truncated: true, omittedCount: 1 },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Das gespeicherte Rezept Tomatenpfanne passt.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Zeig mir die Tomatenpfanne.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences[0].inventory[0], {
    id: 'household-tomato-0',
    name: 'Tomate',
    recipeQuantity: 3,
    recipeUnit: 'piece',
    status: 'unknown',
    availableQuantity: 2,
    missingQuantity: null,
    unit: 'piece',
    isLowerBound: true,
  });
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds.length, 0);
});

Deno.test('stock-only saved recipes reserve repeated amounts and accept proven known stock', async () => {
  const providerContent = JSON.stringify({
    kind: 'assistant_reply.v1',
    text: 'Die Tomatenpfanne passt.',
    suggestions: [],
  });
  const duplicatedRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [
      { productId: 'product-tomato', normalizedName: 'Tomate', quantity: 2, unit: 'piece' },
      { productId: 'product-tomato', normalizedName: 'Tomate', quantity: 2, unit: 'piece' },
    ],
  };
  const duplicated = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [duplicatedRecipe] },
    providerContent,
  });
  const duplicatedResponse = await duplicated.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Zeig mir die Tomatenpfanne.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  assertEquals(duplicatedResponse.status, 422);
  assertEquals(await duplicatedResponse.json(), { error: 'inventory_recipe_unavailable' });

  const oneTomatoRecipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
    ingredients: [
      { productId: 'product-tomato', normalizedName: 'Tomate', quantity: 1, unit: 'piece' },
    ],
  };
  const knownAndUnknownLots = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [oneTomatoRecipe],
      inventory: {
        ...CONTEXT.inventory,
        lots: [
          ...CONTEXT.inventory.lots,
          {
            ...CONTEXT.inventory.lots[0]!,
            lotId: 'lot-tomato-unknown',
            quantity: null,
          },
        ],
      },
    },
    providerContent,
  });
  const knownResponse = await knownAndUnknownLots.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Zeig mir die Tomatenpfanne.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  assertEquals(knownResponse.status, 200);
  assertEquals((await knownResponse.json()).result.recipeReferences[0].inventory[0], {
    id: `${oneTomatoRecipe.recipeId}-0`,
    name: 'Tomate',
    recipeQuantity: 1,
    recipeUnit: 'piece',
    status: 'sufficient',
    availableQuantity: 2,
    missingQuantity: 0,
    unit: 'piece',
    isLowerBound: true,
  });

  const mixedUnitRecipe = {
    ...oneTomatoRecipe,
    ingredients: [
      { productId: 'product-tomato', normalizedName: 'Tomate', quantity: 1, unit: 'package' },
      { productId: 'product-tomato', normalizedName: 'Tomate', quantity: 100, unit: 'g' },
    ],
  };
  const mixedUnit = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [mixedUnitRecipe],
      inventory: {
        ...CONTEXT.inventory,
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          quantity: 2,
          unit: 'package',
          packageSize: 500,
          packageSizeUnit: 'g',
        }],
      },
    },
    providerContent,
  });
  const mixedUnitResponse = await mixedUnit.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Zeig mir die Tomatenpfanne.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  assertEquals(mixedUnitResponse.status, 200);
  const mixedPayload = await mixedUnitResponse.json() as {
    result: {
      recipeReferences: Array<{
        inventory: Array<{
          status: string;
          availableQuantity: number | null;
          missingQuantity: number | null;
          unit: string | null;
        }>;
      }>;
    };
  };
  const mixedInventory = mixedPayload.result.recipeReferences[0]!.inventory;
  assertEquals(
    mixedInventory.map(({ status, availableQuantity, missingQuantity, unit }) => ({
      status,
      availableQuantity,
      missingQuantity,
      unit,
    })),
    [
      { status: 'sufficient', availableQuantity: 2, missingQuantity: 0, unit: 'package' },
      { status: 'sufficient', availableQuantity: 500, missingQuantity: 0, unit: 'g' },
    ],
  );
});

Deno.test('assistant returns a bounded shopping item proposal without mutating household data', async () => {
  const { handler, calls } = setup({
    context: {
      ...CONTEXT,
      foodRules: {
        allergies: ['Nüsse'],
        allergyCodes: ['tree_nuts'],
        intolerances: [],
        avoidFoods: [],
        updatedAt: 'rules-v1',
      },
    },
    providerToolCalls: [{
      id: 'shopping-item-call',
      name: 'propose_shopping_list_item',
      arguments: JSON.stringify({ name: ' Hafermilch ', quantity: 2, unit: 'package' }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Ich würde zwei Packungen Hafermilch ergänzen.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Setze Hafermilch auf die Einkaufsliste.',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.result.proposals, [{
    kind: 'shopping_list_item_proposal.v1',
    name: 'Hafermilch',
    quantity: 2,
    unit: 'package',
    foodRuleStatus: 'unknown',
  }]);
  assertEquals(body.result.toolTrace, ['propose_shopping_list_item']);
  assertStringIncludes(calls[0].system, 'Einkaufsliste');
  assertStringIncludes(calls[0].system, 'Nenne niemals technische Feldnamen');
  assertEquals(calls[1].transcript.includes('Hafermilch'), true);
});

Deno.test('keeps shopping-list suggestions with repeated add wording', async () => {
  const configured = setup({
    providerToolCalls: [
      {
        id: 'milk',
        name: 'propose_shopping_list_item',
        arguments: JSON.stringify({ name: 'Milk', quantity: 1, unit: 'package' }),
      },
      {
        id: 'eggs',
        name: 'propose_shopping_list_item',
        arguments: JSON.stringify({ name: 'Eggs', quantity: 1, unit: 'piece' }),
      },
      {
        id: 'bread',
        name: 'propose_shopping_list_item',
        arguments: JSON.stringify({ name: 'Bread', quantity: 1, unit: 'piece' }),
      },
    ],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Add milk, add eggs, and add bread to your shopping list.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Add milk, add eggs, and add bread to your shopping list.',
    language: 'en',
    history: [],
    includeHouseholdContext: true,
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.proposals.length, 3);
  assertEquals(body.result.proposals.map((proposal: { name: string }) => proposal.name), [
    'Milk',
    'Eggs',
    'Bread',
  ]);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
});

Deno.test('assistant rejects invalid shopping item proposals', async () => {
  const invalidArguments = [
    { name: '   ', quantity: 1, unit: 'piece' },
    { name: 'Tomaten', quantity: 0, unit: 'piece' },
    { name: 'Tomaten', quantity: 1, unit: 'box' },
    { name: 'a'.repeat(201), quantity: 1, unit: 'piece' },
    { name: 'Tomaten', quantity: 1, unit: 'piece', productId: 'product-1' },
  ];

  for (const [index, args] of invalidArguments.entries()) {
    const { handler } = setup({
      providerToolCalls: [{
        id: `invalid-shopping-item-${String(index)}`,
        name: 'propose_shopping_list_item',
        arguments: JSON.stringify(args),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Bitte prüfe die Menge und Einheit.',
        suggestions: [],
      }),
    });
    const response = await handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Füge etwas hinzu.',
      history: [],
      includeHouseholdContext: true,
    }));
    const body = await response.json();
    assertEquals(response.status, 200);
    assertEquals(body.result.proposals, []);
    assertEquals(body.result.toolTrace, []);
  }
});

Deno.test('assistant returns a recipe proposal draft without mutating household data', async () => {
  const { handler, calls } = setup({
    providerToolCalls: [{
      id: 'recipe-call',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 2,
        title: 'Gericht mit Tomate und Ei',
        ingredients: [
          {
            name: 'Tomate',
            quantity: 2,
            unit: 'Stück',
            confidence: 'high',
            inventoryLotId: 'lot-tomato',
          },
          { name: 'Ei', quantity: 2, unit: 'piece', confidence: 'medium' },
        ],
        steps: [
          'Bereite Tomate vor.',
          'Rühre Ei in der Pfanne ein und gare, bis es gerade gestockt ist.',
        ],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Ich habe einen Rezeptentwurf für dich vorbereitet.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was kann ich aus Tomaten kochen?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.result.proposals, [{
    kind: 'recipe_proposal.v1',
    title: 'Gericht mit Tomate und Ei',
    servings: 2,
    ingredients: [
      {
        name: 'Tomate',
        quantity: 2,
        unit: 'Stück',
        confidence: 'high',
        inventoryLotId: 'lot-tomato',
        inventoryCheck: {
          status: 'sufficient',
          availableQuantity: 2,
          missingQuantity: 0,
          unit: 'Stück',
        },
      },
      {
        name: 'Ei',
        quantity: 2,
        unit: 'piece',
        confidence: 'medium',
        inventoryLotId: null,
        inventoryCheck: {
          status: 'unlinked',
          availableQuantity: null,
          missingQuantity: null,
          unit: null,
        },
      },
    ],
    steps: [
      'Bereite Tomate vor.',
      'Rühre Ei in der Pfanne ein und gare, bis es gerade gestockt ist.',
    ],
    notes: null,
    warnings: [],
  }]);
  assertEquals(body.result.toolTrace, ['propose_recipe']);
  assertStringIncludes(calls[0].system, 'propose_recipe');
  assertStringIncludes(calls[0].system, 'exakten Namen');
});

Deno.test('links recipe tool lot references by exact name before checking shopping amounts', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    inventory: {
      ...CONTEXT.inventory,
      lots: [
        {
          lotId: 'lot-eggs',
          productId: 'product-eggs',
          normalizedName: 'Eier',
          quantity: 10,
          unit: 'piece',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
        {
          lotId: 'lot-spinach-a',
          productId: 'product-spinach-a',
          normalizedName: 'Blattspinat',
          quantity: 120,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
        {
          lotId: 'lot-spinach-b',
          productId: 'product-spinach-b',
          normalizedName: 'Blattspinat',
          quantity: 80,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
      ],
    },
  };
  const { handler, calls, bookings, refunds } = setup({
    context,
    providerToolCalls: [{
      id: 'qwen-recipe-call',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 2,
        title: 'Gemüsepfanne',
        ingredients: [
          { name: 'Eier', quantity: 2, unit: 'Stück', confidence: 'high', inventoryLotId: null },
          {
            name: 'Blattspinat',
            quantity: 150,
            unit: 'g',
            confidence: 'high',
            inventoryLotId: 'lot-spinach-b',
          },
          {
            name: 'Blattspinat',
            quantity: 100,
            unit: 'g',
            confidence: 'high',
            inventoryLotId: null,
          },
          { name: 'Brokkoli', quantity: 300, unit: 'g', confidence: 'high', inventoryLotId: null },
        ],
        steps: ['Das Gemüse schneiden und in der Pfanne braten.'],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der Rezeptentwurf ist bereit.',
      suggestions: [],
    }),
  });

  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Gericht mit Brokkoli, Eiern und Blattspinat.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));

  assertEquals(response.status, 200);
  assertEquals(calls[0]?.provider, 'openrouter');
  const body = await response.json();
  const proposal = body.result.proposals[0];
  assertEquals(proposal.ingredients, [
    {
      name: 'Eier',
      quantity: 2,
      unit: 'Stück',
      confidence: 'high',
      inventoryLotId: 'lot-eggs',
      inventoryCheck: {
        status: 'sufficient',
        availableQuantity: 10,
        missingQuantity: 0,
        unit: 'Stück',
      },
    },
    {
      name: 'Blattspinat',
      quantity: 150,
      unit: 'g',
      confidence: 'high',
      inventoryLotId: 'lot-spinach-b',
      inventoryCheck: {
        status: 'sufficient',
        availableQuantity: 200,
        missingQuantity: 0,
        unit: 'g',
      },
    },
    {
      name: 'Blattspinat',
      quantity: 100,
      unit: 'g',
      confidence: 'high',
      inventoryLotId: 'lot-spinach-a',
      inventoryCheck: {
        status: 'insufficient',
        availableQuantity: 50,
        missingQuantity: 50,
        unit: 'g',
      },
    },
    {
      name: 'Brokkoli',
      quantity: 300,
      unit: 'g',
      confidence: 'high',
      inventoryLotId: null,
      inventoryCheck: {
        status: 'unlinked',
        availableQuantity: null,
        missingQuantity: null,
        unit: null,
      },
    },
  ]);
  assertEquals(bookings.length, 1);
  assertEquals(refunds, []);
});

Deno.test('recipe drafts retain the server-backed expired best-before warning', async () => {
  const { handler } = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        lots: [{
          ...CONTEXT.inventory.lots[0],
          bestBefore: '2026-08-31',
        }],
      },
    },
    providerToolCalls: [{
      id: 'expired-recipe',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 1,
        title: 'Gericht mit Tomate',
        ingredients: [{
          name: 'Tomate',
          quantity: 1,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-tomato',
        }],
        steps: ['Gare Tomate vollständig durch.'],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der Entwurf ist bereit.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Ich möchte die Tomate verwenden.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  const body = await response.json();
  assertEquals(response.status, 200);
  assertStringIncludes(body.result.proposals[0].warnings[0], 'Tomate (2026-08-31)');
  assertStringIncludes(body.result.proposals[0].warnings[0], 'nicht automatisch verdorben');
});

Deno.test('general recipe requests do not use past-best-before lots in both languages and modes', async () => {
  const expiredLots = [
    {
      ...CONTEXT.inventory.lots[0]!,
      lotId: 'lot-expired-meat',
      productId: 'product-expired-meat',
      normalizedName: 'Hackfleisch gemischt',
      quantity: 500,
      unit: 'g',
      bestBefore: '2026-12-01',
    },
    {
      ...CONTEXT.inventory.lots[0]!,
      lotId: 'lot-expired-spinach',
      productId: 'product-expired-spinach',
      normalizedName: 'Blattspinat frisch',
      quantity: 200,
      unit: 'g',
      bestBefore: '2026-12-01',
    },
    {
      ...CONTEXT.inventory.lots[0]!,
      lotId: 'lot-expired-milk',
      productId: 'product-expired-milk',
      normalizedName: 'Frische Vollmilch',
      quantity: 1,
      unit: 'l',
      bestBefore: '2026-12-01',
    },
  ];
  const context: GatewayCookingContext = {
    ...CONTEXT,
    inventory: {
      ...CONTEXT.inventory,
      fetchedAt: '2026-12-14T10:00:00.000Z',
      lots: expiredLots,
    },
  };

  for (const language of ['de', 'en'] as const) {
    for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
      const configured = setup({
        context,
        providerToolCalls: [{
          id: 'expired-general-recipe',
          name: 'propose_recipe',
          arguments: JSON.stringify({
            servings: 2,
            title: 'Spinatpfanne',
            ingredients: [
              {
                name: 'Hackfleisch gemischt',
                quantity: 300,
                unit: 'g',
                confidence: 'high',
                inventoryLotId: 'lot-expired-meat',
              },
              {
                name: 'Blattspinat frisch',
                quantity: 100,
                unit: 'g',
                confidence: 'high',
                inventoryLotId: 'lot-expired-spinach',
              },
              {
                name: 'Frische Vollmilch',
                quantity: 200,
                unit: 'ml',
                confidence: 'high',
                inventoryLotId: 'lot-expired-milk',
              },
            ],
            steps: ['Das Fleisch durchbraten. Spinat und Milch zugeben.'],
          }),
        }],
        providerContent: JSON.stringify({
          kind: 'assistant_reply.v1',
          language,
          text: language === 'de'
            ? 'Ich prüfe passende Zutaten.'
            : 'I am checking suitable ingredients.',
          suggestions: [],
        }),
      });
      const response = await configured.handler(request({
        skill: 'fam-assistant',
        householdId: 'household-1',
        language,
        message: language === 'de' ? 'Was kann ich heute kochen?' : 'What can I cook today?',
        history: [],
        includeHouseholdContext: true,
        recipeShoppingMode,
      }));
      const body = await response.json();
      assertEquals(configured.calls[0]?.system.includes('Hackfleisch gemischt'), false);
      assertEquals(configured.calls[0]?.system.includes('Blattspinat frisch'), false);
      assertEquals(configured.calls[0]?.system.includes('Frische Vollmilch'), false);
      assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":3');
      assertEquals(JSON.stringify(body).includes('lot-expired-'), false);
      assertEquals([200, 422, 502].includes(response.status), true);
      const proposals = (body.result?.proposals ?? []) as Array<{
        ingredients: Array<{ inventoryLotId: string | null }>;
      }>;
      if (recipeShoppingMode === 'inventory_only') {
        assertEquals(proposals.length, 0);
      } else {
        assertEquals(
          proposals.every((proposal) =>
            proposal.ingredients.every((ingredient) => ingredient.inventoryLotId === null)
          ),
          true,
        );
      }
      assertEquals(configured.bookings.length, 1);
      assertEquals(configured.refunds.length, response.status === 200 ? 0 : 1);
    }
  }
});

Deno.test('keeps only the named past-date ingredient when a shared freshness word appears', async () => {
  for (const language of ['de', 'en'] as const) {
    const spinachName = language === 'de' ? 'Spinat frisch' : 'Fresh spinach';
    const milkName = language === 'de' ? 'Frische Vollmilch' : 'Fresh whole milk';
    const context: GatewayCookingContext = {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: [
          {
            ...CONTEXT.inventory.lots[0]!,
            lotId: 'lot-expired-spinach',
            normalizedName: spinachName,
            bestBefore: '2026-12-01',
          },
          {
            ...CONTEXT.inventory.lots[0]!,
            lotId: 'lot-expired-milk',
            normalizedName: milkName,
            bestBefore: '2026-12-01',
          },
        ],
      },
    };
    for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
      const configured = setup({
        context,
        providerContent: JSON.stringify({
          kind: 'assistant_reply.v1',
          language,
          text: language === 'de' ? 'Ich prüfe den Spinat.' : 'I am checking the spinach.',
          suggestions: [],
        }),
      });
      const response = await configured.handler(request({
        skill: 'fam-assistant',
        householdId: 'household-1',
        language,
        message: language === 'de'
          ? 'Was kann ich mit frischem Spinat kochen?'
          : 'What can I cook with fresh spinach?',
        history: [],
        includeHouseholdContext: true,
        recipeShoppingMode,
      }));

      assertEquals([200, 422, 502].includes(response.status), true);
      assertEquals(
        configured.calls[0]?.system.includes(spinachName),
        true,
        configured.calls[0]?.system,
      );
      assertEquals(configured.calls[0]?.system.includes(milkName), false);
      assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
    }
  }
});

Deno.test('does not treat different milk types as the explicitly requested ingredient', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-expired-whole-milk',
          normalizedName: 'Frische Vollmilch',
          bestBefore: '2026-12-01',
        }],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      language: 'de',
      text: 'Ich prüfe passende Zutaten.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'de',
    message: 'Was kann ich mit Hafermilch kochen?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals([200, 422, 502].includes(response.status), true);
  assertEquals(configured.calls[0]?.system.includes('Frische Vollmilch'), false);
  assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
});

Deno.test('does not preserve an expired food because it shares a connector word', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-expired-pasta-egg',
          normalizedName: 'Nudeln mit Ei',
          bestBefore: '2026-12-01',
        }],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      language: 'de',
      text: 'Ich prüfe passende Zutaten.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'de',
    message: 'Was kann ich mit Spinat kochen?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals([200, 422, 502].includes(response.status), true);
  assertEquals(configured.calls[0]?.system.includes('Nudeln mit Ei'), false);
  assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
});

Deno.test('does not preserve expired food on a contained name fragment', async () => {
  for (
    const { message, name } of [
      { message: 'Was kann ich mit Reis kochen?', name: 'Preiselbeeren' },
      { message: 'Was kann ich mit Butter kochen?', name: 'Erdnussbutter' },
      { message: 'Was kann ich mit Reis kochen?', name: 'Reis Cracker' },
      { message: 'Was kann ich mit Mehl Type 405 kochen?', name: 'Mehl Type 1050' },
      {
        message: 'Was kann ich mit Babymilch Stufe 1 kochen?',
        name: 'Babymilch Stufe 2',
      },
      {
        message: 'Was kann ich mit Babymilch Stufe 1 für 2 Personen kochen?',
        name: 'Babymilch Stufe 2',
      },
      {
        message: 'Was kann ich mit Mehl Type 405 für 1050 Personen kochen?',
        name: 'Mehl Type 1050',
      },
    ]
  ) {
    const configured = setup({
      context: {
        ...CONTEXT,
        inventory: {
          ...CONTEXT.inventory,
          fetchedAt: '2026-12-14T10:00:00.000Z',
          lots: [{
            ...CONTEXT.inventory.lots[0]!,
            lotId: `expired-${name}`,
            normalizedName: name,
            bestBefore: '2026-12-01',
          }],
        },
      },
      providerToolCalls: [{
        id: 'expired-specific-item',
        name: 'propose_recipe',
        arguments: JSON.stringify({
          servings: 2,
          title: 'Milchcreme',
          ingredients: [{
            name,
            quantity: 1,
            unit: 'piece',
            confidence: 'high',
            inventoryLotId: `expired-${name}`,
          }],
          steps: ['Die Milch erhitzen.'],
        }),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        language: 'de',
        text: 'Ich prüfe passende Zutaten.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'de',
      message,
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'inventory_only',
    }));

    const body = await response.json();
    assertEquals([200, 422, 502].includes(response.status), true);
    assertEquals(configured.calls[0]?.system.includes(name), false);
    assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
    assertEquals(JSON.stringify(body).includes(`expired-${name}`), false);
  }
});

Deno.test('does not confirm another expired item from a shared ingredient word', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'expired-rice-crackers',
          normalizedName: 'Rice crackers',
          bestBefore: '2026-12-01',
        }],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      language: 'en',
      text: 'I can help with that.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Use it anyway.',
    history: [{
      role: 'assistant',
      text: 'The best-before date passed for rice.',
    }],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals([200, 422, 502].includes(response.status), true);
  assertEquals(configured.calls[0]?.system.includes('Rice crackers'), false);
  assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
});

Deno.test('does not reuse a warned quantity as an expired product stage', async () => {
  const stageTwo = {
    ...CONTEXT.inventory.lots[0]!,
    lotId: 'expired-baby-milk-stage-two',
    normalizedName: 'Babymilch Stufe 2',
    quantity: 1,
    unit: 'piece',
    bestBefore: '2026-12-01',
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: [stageTwo],
      },
    },
    providerToolCalls: [{
      id: 'expired-specific-stage',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 2,
        title: 'Milchcreme',
        ingredients: [{
          name: stageTwo.normalizedName,
          quantity: 1,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: stageTwo.lotId,
        }],
        steps: ['Die Milch erhitzen.'],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      language: 'de',
      text: 'Ich prüfe passende Zutaten.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'de',
    message: 'Was kann ich kochen? Verwende es trotzdem.',
    history: [{
      role: 'assistant',
      text: 'Eingetragenes Mindesthaltbarkeitsdatum überschritten: Babymilch Stufe 1: 2 Stück.',
    }],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals([200, 422, 502].includes(response.status), true);
  assertEquals(configured.calls[0]?.system.includes(stageTwo.normalizedName), false);
  assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
  assertEquals(JSON.stringify(body).includes(stageTwo.lotId), false);
});

Deno.test('does not combine product names and stages from separate expired items', async () => {
  const stageTwo = {
    ...CONTEXT.inventory.lots[0]!,
    lotId: 'expired-baby-milk-stage-two',
    normalizedName: 'Babymilch Stufe 2',
    quantity: 1,
    unit: 'piece',
    bestBefore: '2026-12-01',
  };
  const cases = [
    {
      message: 'Was kann ich mit Babymilch Stufe 1 und Babybrei Stufe 2 kochen?',
      history: [],
    },
    {
      message: 'Was kann ich kochen? Verwende es trotzdem.',
      history: [{
        role: 'assistant' as const,
        text:
          'Mindesthaltbarkeitsdatum überschritten: Babymilch Stufe 1: 2 Stück; Babybrei Stufe 2: 1 Packung.',
      }],
    },
  ];

  for (const { message, history } of cases) {
    const configured = setup({
      context: {
        ...CONTEXT,
        inventory: {
          ...CONTEXT.inventory,
          fetchedAt: '2026-12-14T10:00:00.000Z',
          lots: [stageTwo],
        },
      },
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        language: 'de',
        text: 'Ich prüfe passende Zutaten.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'de',
      message,
      history,
      includeHouseholdContext: true,
      recipeShoppingMode: 'inventory_only',
    }));

    assertEquals([200, 422, 502].includes(response.status), true);
    assertEquals(configured.calls[0]?.system.includes(stageTwo.normalizedName), false);
    assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
  }
});

Deno.test('keeps listed ingredients separate from an expired compound item name', async () => {
  const riceCrackers = {
    ...CONTEXT.inventory.lots[0]!,
    lotId: 'expired-rice-crackers',
    normalizedName: 'Rice crackers',
    quantity: 1,
    unit: 'package',
    bestBefore: '2026-12-01',
  };
  const cases = [
    {
      message: 'What can I cook with rice and crackers?',
      history: [],
      expectedIncluded: false,
    },
    {
      message: 'What can I cook with rice + crackers?',
      history: [],
      expectedIncluded: false,
    },
    {
      message: 'What can I cook? Use it anyway.',
      history: [{
        role: 'assistant' as const,
        text: 'Best-before date passed: rice, 1 kg; crackers, 1 package.',
      }],
      expectedIncluded: false,
    },
    {
      message: 'What can I cook with rice crackers?',
      history: [],
      expectedIncluded: true,
    },
  ];

  for (const { message, history, expectedIncluded } of cases) {
    const configured = setup({
      context: {
        ...CONTEXT,
        inventory: {
          ...CONTEXT.inventory,
          fetchedAt: '2026-12-14T10:00:00.000Z',
          lots: [riceCrackers],
        },
      },
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        language: 'en',
        text: 'I am checking the ingredients.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'en',
      message,
      history,
      includeHouseholdContext: true,
      recipeShoppingMode: 'inventory_only',
    }));

    assertEquals([200, 422, 502].includes(response.status), true);
    assertEquals(
      configured.calls[0]?.system.includes(riceCrackers.normalizedName),
      expectedIncluded,
    );
    if (!expectedIncluded) {
      assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
    }
  }
});

Deno.test('does not treat an alternative as an exact compound product name', async () => {
  const macaroniAndCheese = {
    ...CONTEXT.inventory.lots[0]!,
    lotId: 'expired-macaroni-and-cheese',
    normalizedName: 'Macaroni & Cheese',
    quantity: 1,
    unit: 'package',
    bestBefore: '2026-12-01',
  };
  for (
    const { message, expectedIncluded } of [
      { message: 'What can I cook with macaroni or cheese?', expectedIncluded: false },
      { message: 'What can I cook with macaroni & cheese?', expectedIncluded: true },
    ]
  ) {
    const configured = setup({
      context: {
        ...CONTEXT,
        inventory: {
          ...CONTEXT.inventory,
          fetchedAt: '2026-12-14T10:00:00.000Z',
          lots: [macaroniAndCheese],
        },
      },
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        language: 'en',
        text: 'I am checking the ingredients.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'en',
      message,
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'inventory_only',
    }));

    assertEquals([200, 422, 502].includes(response.status), true);
    assertEquals(
      configured.calls[0]?.system.includes(macaroniAndCheese.normalizedName),
      expectedIncluded,
    );
    if (!expectedIncluded) {
      assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
    }
  }
});

Deno.test('generic milk cooking requests do not authorize expired milk types', async () => {
  for (const name of ['Hafermilch', 'Buttermilch']) {
    const configured = setup({
      context: {
        ...CONTEXT,
        inventory: {
          ...CONTEXT.inventory,
          fetchedAt: '2026-12-14T10:00:00.000Z',
          lots: [{
            ...CONTEXT.inventory.lots[0]!,
            lotId: `expired-${name}`,
            normalizedName: name,
            bestBefore: '2026-12-01',
          }],
        },
      },
      providerToolCalls: [{
        id: 'expired-specific-milk',
        name: 'propose_recipe',
        arguments: JSON.stringify({
          servings: 2,
          title: 'Milchcreme',
          ingredients: [{
            name,
            quantity: 1,
            unit: 'piece',
            confidence: 'high',
            inventoryLotId: `expired-${name}`,
          }],
          steps: ['Die Milch erhitzen.'],
        }),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        language: 'de',
        text: 'Ich prüfe passende Zutaten.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'de',
      message: 'Was kann ich mit Milch kochen?',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'inventory_only',
    }));

    const body = await response.json();
    assertEquals([200, 422, 502].includes(response.status), true);
    assertEquals(configured.calls[0]?.system.includes(name), false);
    assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
    assertEquals(JSON.stringify(body).includes(`expired-${name}`), false);
  }
});

Deno.test('does not preserve canned food because the request says to cook from stock', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-expired-canned-tomatoes',
          normalizedName: 'Tomaten aus der Dose',
          bestBefore: '2026-12-01',
        }],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      language: 'de',
      text: 'Ich prüfe passende Zutaten.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'de',
    message: 'Was kann ich aus meinem Vorrat kochen?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals([200, 422, 502].includes(response.status), true);
  assertEquals(configured.calls[0]?.system.includes('Tomaten aus der Dose'), false);
  assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
});

Deno.test('excludes expired use-by and unclassified dates from explicit cooking requests', async () => {
  for (const dateKind of ['use_by', 'unknown'] as const) {
    const configured = setup({
      context: {
        ...CONTEXT,
        inventory: {
          ...CONTEXT.inventory,
          fetchedAt: '2026-12-14T10:00:00.000Z',
          lots: [{
            ...CONTEXT.inventory.lots[0]!,
            lotId: `expired-chicken-${dateKind}`,
            normalizedName: 'Hähnchenbrust',
            bestBefore: null,
            useBy: dateKind === 'use_by' ? '2026-12-01' : null,
            expiryDate: dateKind === 'unknown' ? '2026-12-01' : null,
          }],
        },
      },
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        language: 'de',
        text: 'Ich prüfe passende Zutaten.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'de',
      message: 'Was kann ich mit Hähnchenbrust kochen?',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'inventory_only',
    }));

    assertEquals([200, 422, 502].includes(response.status), true);
    assertEquals(configured.calls[0]?.system.includes('Hähnchenbrust'), false, dateKind);
    assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
  }
});

Deno.test('keeps current stock available after filtering more than fifty past-date lots', async () => {
  const pastLots = Array.from({ length: 50 }, (_, index) => ({
    ...CONTEXT.inventory.lots[0]!,
    lotId: `expired-lot-${index}`,
    normalizedName: `Abgelaufenes Lebensmittel ${index}`,
    bestBefore: null,
    useBy: null,
    expiryDate: '2026-12-01',
  }));
  const currentLot = {
    ...CONTEXT.inventory.lots[0]!,
    lotId: 'current-lot',
    normalizedName: 'Paprika',
    bestBefore: null,
    useBy: null,
    expiryDate: '2026-12-20',
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: [...pastLots, currentLot],
        truncated: true,
        omittedCount: 1,
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      language: 'de',
      text: 'Ich prüfe passende Zutaten.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'de',
    message: 'Was kann ich heute kochen?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals([200, 422, 502].includes(response.status), true);
  assertEquals(configured.calls[0]?.system.includes('Paprika'), true);
  assertEquals(configured.calls[0]?.system.includes('Abgelaufenes Lebensmittel'), false);
  assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":50');
});

Deno.test('preserves multiple explicitly named milk types in one request', async () => {
  const wholeMilk = 'Frische Vollmilch';
  const oatMilk = 'Hafermilch';
  const almondMilk = 'Mandelmilch';
  const context: GatewayCookingContext = {
    ...CONTEXT,
    inventory: {
      ...CONTEXT.inventory,
      fetchedAt: '2026-12-14T10:00:00.000Z',
      lots: [wholeMilk, oatMilk, almondMilk].map((normalizedName, index) => ({
        ...CONTEXT.inventory.lots[0]!,
        lotId: `lot-expired-milk-${index}`,
        normalizedName,
        bestBefore: '2026-12-01',
      })),
    },
  };

  for (
    const { language, message, included, excluded } of [
      {
        language: 'de',
        message: 'Was kann ich mit Vollmilch und Hafermilch kochen?',
        included: [wholeMilk, oatMilk],
        excluded: [almondMilk],
      },
      {
        language: 'en',
        message: 'What can I cook with whole milk and oat milk?',
        included: [wholeMilk, oatMilk],
        excluded: [almondMilk],
      },
      {
        language: 'en',
        message: 'What can I cook with oat milk?',
        included: [oatMilk],
        excluded: [wholeMilk, almondMilk],
      },
    ] as const
  ) {
    const configured = setup({
      context,
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        language,
        text: language === 'de' ? 'Ich prüfe die Milchsorten.' : 'I will check the milk types.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language,
      message,
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'inventory_only',
    }));

    assertEquals([200, 422, 502].includes(response.status), true);
    for (const item of included) {
      assertEquals(configured.calls[0]?.system.includes(item), true, message);
    }
    for (const item of excluded) {
      assertEquals(configured.calls[0]?.system.includes(item), false, message);
    }
    assertStringIncludes(
      configured.calls[0]?.system ?? '',
      `"pastDateLotsExcluded":${excluded.length}`,
    );
  }
});

Deno.test('matches an unknown compound milk name only with the same compound', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: ['Ziegenmilch', 'Frische Vollmilch'].map((normalizedName, index) => ({
          ...CONTEXT.inventory.lots[0]!,
          lotId: `lot-expired-unknown-milk-${index}`,
          normalizedName,
          bestBefore: '2026-12-01',
        })),
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      language: 'de',
      text: 'Ich prüfe passende Zutaten.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'de',
    message: 'Was kann ich mit Ziegenmilch kochen?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals([200, 422, 502].includes(response.status), true);
  assertEquals(configured.calls[0]?.system.includes('Ziegenmilch'), true);
  assertEquals(configured.calls[0]?.system.includes('Frische Vollmilch'), false);
  assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
});

Deno.test('does not match almond milk with an almond butter expiry lot', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-expired-almond-butter',
          normalizedName: 'Almond Butter',
          bestBefore: '2026-12-01',
        }],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      language: 'en',
      text: 'I will look for a suitable idea.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'What can I cook with almond milk?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals([200, 422, 502].includes(response.status), true);
  assertEquals(configured.calls[0]?.system.includes('Almond Butter'), false);
  assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
});

Deno.test('does not preserve whole milk when only buttermilk was requested', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-expired-whole-milk',
          normalizedName: 'Frische Vollmilch',
          bestBefore: '2026-12-01',
        }],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      language: 'de',
      text: 'Ich prüfe passende Zutaten.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'de',
    message: 'Was kann ich mit Buttermilch kochen?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals([200, 422, 502].includes(response.status), true);
  assertEquals(configured.calls[0]?.system.includes('Frische Vollmilch'), false);
  assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
});

Deno.test('recognizes short egg mentions when preserving a requested past-date lot', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    inventory: {
      ...CONTEXT.inventory,
      fetchedAt: '2026-12-14T10:00:00.000Z',
      lots: [
        {
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-expired-eggs',
          normalizedName: 'Eier',
          bestBefore: '2026-12-01',
        },
        {
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-expired-milk',
          normalizedName: 'Frische Vollmilch',
          bestBefore: '2026-12-01',
        },
      ],
    },
  };

  for (const language of ['de', 'en'] as const) {
    const configured = setup({
      context,
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        language,
        text: language === 'de' ? 'Ich prüfe die Eier.' : 'I am checking the eggs.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language,
      message: language === 'de' ? 'Was kann ich mit Eiern kochen?' : 'What can I cook with eggs?',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'inventory_only',
    }));

    assertEquals([200, 422, 502].includes(response.status), true);
    assertEquals(configured.calls[0]?.system.includes('Eier'), true);
    assertEquals(configured.calls[0]?.system.includes('Frische Vollmilch'), false);
    assertStringIncludes(configured.calls[0]?.system ?? '', '"pastDateLotsExcluded":1');
  }
});

function groqRecipeRequest(
  recipeShoppingMode: 'inventory_only' | 'shopping_allowed',
  options: {
    model?: string;
    attachments?: { filename: string; mimeType: string; data: string }[];
  } = {},
) {
  return request({
    ...options,
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Create a new recipe.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode,
  });
}

Deno.test('Chef-Koch handovers request a strict Groq recipe in both languages', async () => {
  for (const [language, dashboard] of [['de', dashboardDe], ['en', dashboardEn]] as const) {
    const { handler, calls } = setup({
      defaultProvider: 'groq',
      providerContent: JSON.stringify({
        title: language === 'de' ? 'Tomatensalat' : 'Tomato salad',
        servings: 1,
        ingredients: [{ name: 'Tomate', quantity: 1, unit: 'piece', confidence: 'high' }],
        steps: [language === 'de' ? 'Tomate in Scheiben schneiden.' : 'Slice the tomato.'],
      }),
    });
    const response = await handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language,
      message: `${dashboard.chefKoch.handover.question}\nTomate`,
      history: [],
      includeHouseholdContext: true,
      focusedInventoryLotIds: ['lot-tomato'],
      recipeShoppingMode: 'inventory_only',
    }));
    assertEquals(response.status, 200);
    assertEquals(calls.length, 1);
    assertEquals(calls[0].model, 'openai/gpt-oss-120b');
    assertObjectMatch(calls[0].responseFormat as object, { json_schema: { strict: true } });
  }
});

Deno.test('Groq rejects a disabled recipe model before booking a credit', async () => {
  const { handler, bookings, calls } = setup({
    defaultProvider: 'groq',
    groqModels: ['qwen/qwen3.8-27b'],
  });
  const response = await handler(groqRecipeRequest('shopping_allowed'));
  assertEquals(response.status, 400);
  assertEquals(await response.json(), { error: 'model_not_allowed' });
  assertEquals(bookings, []);
  assertEquals(calls, []);
});

Deno.test('Groq preserves media support and explicit local recipe models', async () => {
  const media = setup({ defaultProvider: 'groq' });
  await media.handler(groqRecipeRequest('shopping_allowed', {
    attachments: [{ filename: 'rezept.jpg', mimeType: 'image/jpeg', data: 'aGVsbG8=' }],
  }));
  assertEquals(media.calls[0].model, 'qwen/qwen3.8-27b');
  assertStringIncludes(media.calls[0].transcript, 'data:image/jpeg;base64,aGVsbG8=');

  const local = setup({ defaultProvider: 'groq', modelOverridesEnabled: true });
  await local.handler(groqRecipeRequest('shopping_allowed', { model: 'openai/gpt-oss-20b' }));
  assertEquals(local.calls[0].model, 'openai/gpt-oss-20b');
});

Deno.test('Groq cooking recommendations finish verified searches before the final JSON round', async () => {
  const reads = [
    { id: 'stock', name: 'get_inventory', arguments: '{}' },
    { id: 'search', name: 'search_recipes', arguments: '{"query":"Tomate"}' },
  ];
  const configured = setup({
    defaultProvider: 'groq',
    context: {
      ...CONTEXT,
      recipes: [{ ...CONTEXT.recipes[0]!, source: 'catalog', slug: 'tomatenpfanne' }],
    },
    providerToolRounds: Array.from({ length: 6 }, () => reads),
    providerContent: 'invalid JSON',
  });
  const response = await configured.handler(request(ASSISTANT_RECIPE_REQUEST));
  assertEquals(response.status, 200);
  const { result } = await response.json();
  assertEquals(result.recipeReferences[0].title, 'Tomatenpfanne');
  assertEquals(result.recipeReferences[0].inventory[0].availableQuantity, 2);
  assertEquals(configured.calls.length, 1);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, []);
});

Deno.test('Groq cooking recommendations without a match request a draft instead of more reads', async () => {
  const configured = setup({
    defaultProvider: 'groq',
    context: { ...CONTEXT, recipes: [] },
    providerToolRounds: [
      [
        { id: 'stock', name: 'get_inventory', arguments: '{}' },
        { id: 'search', name: 'search_recipes', arguments: '{"query":"Tomate"}' },
      ],
      [{
        id: 'draft',
        name: 'propose_recipe',
        arguments: JSON.stringify({
          title: 'Tomatenpfanne',
          ingredients: [{ name: 'Tomate', quantity: 1, unit: 'piece', confidence: 'high' }],
          servings: 1,
          steps: ['Die Tomate schneiden und in der Pfanne rösten.'],
        }),
      }],
    ],
  });
  const response = await configured.handler(request({
    ...ASSISTANT_RECIPE_REQUEST,
    recipeShoppingMode: 'inventory_only',
  }));
  assertEquals(response.status, 200);
  assertEquals(configured.calls[1]?.tools.map((t) => t.function.name), ['propose_recipe']);
  assertEquals(configured.calls[1]?.parallelToolCalls, false);
  assertEquals(configured.refunds, []);
});

Deno.test('recipe consistency rejects missing ingredients and cooking methods before one correction', async () => {
  const base = {
    title: 'Tomatenpfanne',
    servings: 1,
    ingredients: [{ name: 'Tomate', quantity: 1, unit: 'piece', confidence: 'high' }],
    steps: ['Tomate in der Pfanne rösten.'],
  };
  for (
    const change of [
      { title: 'Ofen-Gemüse' },
      { title: 'Tomaten-Sahne-Pfanne' },
      { steps: ['Tomate mit Wasser kochen.'] },
      { steps: ['Tomate salzwasserähnlich kochen.'] },
      { steps: ['Tomate mit Sahne pürieren.'] },
      { steps: ['Tomaten in etwas Öl schmoren.'] },
      { steps: ['Tomate mit Butter anbraten.'] },
      { steps: ['Add milk and salt.'] },
      { title: 'Oven-roasted tomatoes', steps: ['Fry the tomatoes in a pan.'] },
      { title: 'Tomatoes with cream' },
      { steps: ['Boil the tomatoes in water.'] },
    ]
  ) {
    const configured = setup({
      providerToolRounds: [{ ...base, ...change }, base].map((draft, index) => [{
        id: String(index),
        name: 'propose_recipe',
        arguments: JSON.stringify(draft),
      }]),
    });
    const response = await configured.handler(request(ASSISTANT_RECIPE_REQUEST));
    assertEquals(response.status, 200);
    assertEquals(configured.calls.length, 2, JSON.stringify(change));
    assertStringIncludes(configured.calls[1]!.transcript, '"conflicts"');
    assertEquals((await response.json()).result.proposals[0].title, base.title);
    assertEquals(configured.refunds, []);
  }
});

Deno.test('recipe consistency respects negated lists without hiding later additions', async () => {
  for (
    const [step, expected] of [
      ['Tomaten ohne Salz und Öl im eigenen Saft schmoren.', 200],
      ['Tomaten ohne zusätzliches Öl schmoren.', 200],
      ['Simmer tomatoes without adding oil.', 200],
      ['Simmer tomatoes without salt, butter or oil.', 200],
      ['Simmer tomatoes without salt, butter, or oil.', 200],
      ['Tomaten ohne Salz und mit Öl schmoren.', 502],
      ['Tomaten ohne Öl, aber mit Salz schmoren.', 502],
      ['Simmer tomatoes without oil and add butter.', 502],
      ['Simmer tomatoes without oil. Add oil before serving.', 502],
    ] as const
  ) {
    const german = step.startsWith('Tomaten');
    const configured = setup({
      defaultProvider: 'groq',
      providerContent: JSON.stringify({
        title: german ? 'Geschmorte Tomaten' : 'Tomatoes',
        servings: 1,
        ingredients: [{ name: 'Tomate', quantity: 1, unit: 'piece', confidence: 'high' }],
        steps: [step],
      }),
    });
    const response = await configured.handler(
      german
        ? request({
          ...ASSISTANT_RECIPE_REQUEST,
          language: 'de',
          message: 'Erstelle ein neues Rezept.',
        })
        : groqRecipeRequest('shopping_allowed'),
    );
    assertEquals(response.status, expected, step);
    assertEquals(configured.calls.length, expected === 200 ? 1 : 2);
  }
});

Deno.test('recipe consistency maps plant milks across languages without mixing varieties', async () => {
  for (
    const [name, wording, expected] of [
      ['Hafermilch', 'oat milk', 200],
      ['Kokosmilch', 'coconut milk', 200],
      ['Sojamilch', 'soy milk', 200],
      ['Mandelmilch', 'almond milk', 200],
      ['Kokosmilch', 'oat milk', 502],
      ['Vollmilch', 'coconut milk', 502],
    ] as const
  ) {
    const configured = setup({
      defaultProvider: 'groq',
      providerContent: JSON.stringify({
        title: 'Warm drink',
        servings: 1,
        ingredients: [{ name, quantity: 100, unit: 'ml', confidence: 'high' }],
        steps: ['Warm the ' + wording + ' over low heat.'],
      }),
    });
    const response = await configured.handler(groqRecipeRequest('shopping_allowed'));
    assertEquals(response.status, expected, name + ' / ' + wording);
    assertEquals(configured.calls.length, expected === 200 ? 1 : 2);
    if (expected === 200) {
      assertEquals((await response.json()).result.proposals[0].ingredients[0].name, name);
    }
  }
});

Deno.test('recipe consistency refunds repeated mismatches and accepts a matching oven recipe', async () => {
  const draft = {
    title: 'Oven tomatoes with cream',
    servings: 1,
    ingredients: [{ name: 'Tomate', quantity: 1, unit: 'piece', confidence: 'high' }],
    steps: ['Bake the tomatoes with cream in the oven for 15 minutes.'],
  };
  const bad = setup({ defaultProvider: 'groq', providerContent: JSON.stringify(draft) });
  const failed = await bad.handler(groqRecipeRequest('shopping_allowed'));
  assertEquals(failed.status, 502);
  assertEquals(bad.refunds.length, 1);
  assertEquals(bad.calls.length, 2);
  const good = setup({
    defaultProvider: 'groq',
    providerContent: JSON.stringify({
      ...draft,
      ingredients: [...draft.ingredients, {
        name: 'Kochsahne',
        quantity: 20,
        unit: 'ml',
        confidence: 'high',
      }],
    }),
  });
  assertEquals((await good.handler(groqRecipeRequest('shopping_allowed'))).status, 200);
  assertEquals(good.calls.length, 1);
});

Deno.test('Groq corrects one strict recipe without tools or additional charges', async () => {
  const recipe = (quantity: number) =>
    JSON.stringify({
      title: 'Warm tomatoes',
      servings: 1,
      ingredients: [{ name: 'Tomate', quantity, unit: 'piece', confidence: 'high' }],
      steps: ['Cook the tomatoes over medium heat for 5 minutes until soft.'],
    });
  const { handler, calls, bookings, refunds, usageRecords } = setup({
    defaultProvider: 'groq',
    providerContents: [recipe(3), recipe(2)],
  });
  const response = await handler(groqRecipeRequest('inventory_only'));
  const body = await response.json();
  assertEquals(response.status, 200);
  assertEquals(body.result.toolTrace, []);
  assertEquals(body.result.proposals[0].ingredients[0].inventoryCheck.status, 'sufficient');
  assertEquals(calls.length, 2);
  assertEquals(body.model, 'openai/gpt-oss-120b');
  assertEquals(usageRecords.map((record) => record.model), [body.model, body.model]);
  for (const call of calls) {
    assertEquals(call.model, body.model);
    assertStringIncludes(call.system, 'ingredient amounts and units only in the ingredient list');
    assertEquals(call.tools, []);
    assertEquals(call.parallelToolCalls, undefined);
    assertEquals(call.transcript.includes('propose_recipe'), false);
    assertEquals(call.roles.includes('tool'), false);
    assertObjectMatch(call.responseFormat as object, {
      type: 'json_schema',
      json_schema: {
        name: 'recipe',
        strict: true,
        schema: {
          additionalProperties: false,
          required: ['title', 'servings', 'ingredients', 'steps'],
          properties: {
            ingredients: {
              items: {
                additionalProperties: false,
                required: ['name', 'quantity', 'unit', 'confidence'],
                properties: { name: { enum: ['Tomate'] } },
              },
            },
          },
        },
      },
    });
  }
  assertStringIncludes(calls[1].transcript, '["Tomate"]');
  assertEquals(bookings.length, 1);
  assertEquals(refunds, []);
});

Deno.test('Groq recovers a rejected JSON generation with one fresh strict recipe', async () => {
  const { handler, calls, bookings, refunds } = setup({
    defaultProvider: 'groq',
    providerInvalidJsonResponses: 1,
    providerContent: JSON.stringify({
      title: 'Cream sauce',
      servings: 2,
      ingredients: [{ name: 'Cooking cream', quantity: 150, unit: 'ml', confidence: 'high' }],
      steps: ['Heat the cream for 2 minutes over low heat.'],
    }),
  });
  const response = await handler(groqRecipeRequest('shopping_allowed'));
  assertEquals(response.status, 200);
  assertEquals(calls.length, 2);
  assertEquals(calls[0].model, 'openai/gpt-oss-120b');
  assertEquals(calls[1].model, calls[0].model);
  assertEquals(calls[0].responseFormat, calls[1].responseFormat);
  assertStringIncludes(calls[0].system, 'including butter, oil, salt, spices and water');
  assertEquals(calls[1].tools, []);
  assertEquals(bookings.length, 1);
  assertEquals(refunds, []);
});

Deno.test('Groq shares one correction across empty and invalid recipe responses', async () => {
  const { handler, calls, bookings, refunds } = setup({
    defaultProvider: 'groq',
    providerEmptyResponses: 1,
    providerContent: 'invalid JSON',
  });
  const response = await handler(groqRecipeRequest('inventory_only'));
  assertEquals(response.status, 422);
  assertEquals(calls.length, 2);
  assertEquals(calls[0].responseFormat, calls[1].responseFormat);
  assertEquals(calls[1].transcript.includes('propose_recipe'), false);
  assertEquals(bookings.length, 1);
  assertEquals(refunds.length, 1);
});

Deno.test('Groq rejects malformed recipes and unexpected tools without executing them', async () => {
  const { handler, calls, bookings, refunds } = setup({
    defaultProvider: 'groq',
    providerContent: 'invalid JSON',
    providerToolCalls: [{
      id: 'unexpected',
      name: 'propose_shopping_list_item',
      arguments: JSON.stringify({ name: 'Milk', quantity: 1, unit: 'l' }),
    }],
  });
  const response = await handler(groqRecipeRequest('shopping_allowed'));
  assertEquals(await response.json(), { error: 'invalid_recipe_proposal' });
  assertEquals(calls.length, 2);
  assertEquals(calls[0].tools, []);
  assertEquals(calls[1].toolResults, []);
  assertEquals(bookings.length, 1);
  assertEquals(refunds.length, 1);
  assertEquals(refunds[0].requestId, bookings[0].requestId);
});

async function runIntoleranceDraft(
  rules: Partial<GatewayFoodRules>,
  names: string[],
  mode: 'inventory_only' | 'shopping_allowed' = 'shopping_allowed',
  stock = 'Kochsahne',
  updatedFoodRules?: GatewayFoodRules,
  language: 'de' | 'en' = 'de',
) {
  const cream = {
    ...CONTEXT.inventory.lots[0]!,
    lotId: 'cream',
    productId: null,
    normalizedName: stock,
    quantity: 200,
    unit: 'ml',
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: { ...CONTEXT.inventory, lots: [...CONTEXT.inventory.lots, cream] },
      foodRules: { allergies: [], intolerances: [], avoidFoods: [], updatedAt: 'v1', ...rules },
    },
    updatedFoodRules,
    defaultProvider: 'groq',
    providerContents: names.map((name) =>
      JSON.stringify({
        title: language === 'de' ? 'Suppe' : 'Soup',
        servings: 1,
        ingredients: [{
          name,
          quantity: name === 'Tomate' ? 1 : 100,
          unit: name === 'Tomate' ? 'piece' : 'ml',
          confidence: 'high',
        }],
        steps: [
          language === 'de' ? 'Die Zutaten im Topf erhitzen.' : 'Heat the ingredients in a pan.',
        ],
      })
    ),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language,
    message: 'Erstelle ein neues Rezept.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: mode,
  }));
  const body = await response.json();
  assertEquals(configured.bookings.length, 1);
  return { ...configured, status: response.status, body, draft: body.result?.proposals?.[0] };
}

Deno.test('unknown intolerances allow a draft with a private reminder in either language', async () => {
  for (const language of ['de', 'en'] as const) {
    const reply = await runIntoleranceDraft(
      { customIntolerances: ['Private detail'] },
      ['Tomate'],
      'inventory_only',
      'Kochsahne',
      undefined,
      language,
    );
    assertEquals(reply.status, 200);
    assertEquals(reply.calls.length, 1);
    assertEquals(reply.refunds.length, 0);
    assertStringIncludes(reply.draft.warnings[0], language === 'de' ? 'Verpackungen' : 'labels');
    assertStringIncludes(
      reply.body.result.text,
      language === 'de' ? 'Rezeptentwurf' : 'Recipe draft',
    );
    assertEquals(JSON.stringify(reply.body).includes('Private detail'), false);
    assertEquals(reply.calls[0]!.transcript.includes('Private detail'), false);
  }
});

Deno.test('lactose-free cream gets its own stock check and never borrows a plain cream lot', async () => {
  const rules = { intoleranceCodes: ['lactose'] };
  const buy = await runIntoleranceDraft(rules, ['Kochsahne']);
  assertEquals(buy.status, 200);
  assertObjectMatch(buy.draft.ingredients[0], {
    name: 'Laktosefreie Kochsahne',
    quantity: 100,
    unit: 'ml',
    inventoryLotId: null,
  });
  assertEquals(buy.draft.ingredients[0].inventoryCheck.status === 'sufficient', false);
  assertEquals(buy.draft.warnings.length, 1);
  const stocked = await runIntoleranceDraft(
    rules,
    ['Kochsahne'],
    'inventory_only',
    'Laktosefreie Kochsahne',
  );
  assertEquals(stocked.status, 200);
  assertEquals(stocked.draft.ingredients[0].inventoryLotId, 'cream');
  const retry = await runIntoleranceDraft(rules, ['Kochsahne', 'Tomate'], 'inventory_only');
  assertEquals(retry.status, 200);
  assertEquals(retry.calls.length, 2);
  assertEquals(retry.draft.ingredients[0].name, 'Tomate');
  assertEquals(/lactose|laktose|verträglichkeit/iu.test(retry.calls[1]!.transcript), false);
  const rejected = await runIntoleranceDraft(rules, ['Kochsahne', 'Kochsahne'], 'inventory_only');
  assertEquals(rejected.status, 422);
  assertEquals(rejected.refunds.length, 1);
});

Deno.test('conflicting ingredients allow only one neutral correction and require a full recheck', async () => {
  for (
    const [code, name] of [
      ['lactose', 'Milchzucker'],
      ['celiac-gluten', 'Weizenmehl'],
      ['celiac-gluten', 'Weizenvollkornmehl'],
      ['celiac-gluten', 'Weizengluten'],
      ['fructose-malabsorption', 'Fruktose'],
      ['fructose-malabsorption', 'Fruktosesirup'],
      ['sorbitol-malabsorption', 'Sorbit'],
      ['sorbitol-malabsorption', 'Sorbitolsirup'],
    ] as const
  ) {
    const rules = { intoleranceCodes: [code] };
    const accepted = await runIntoleranceDraft(rules, [name, 'Tomate']);
    assertEquals(accepted.status, 200);
    assertEquals(accepted.calls.length, 2);
    assertEquals(accepted.calls[1]!.toolResults, []);
    assertEquals(accepted.calls[1]!.transcript.includes(name), false);
    assertEquals(accepted.calls[1]!.transcript.includes(code), false);
    assertEquals(accepted.draft.ingredients[0].name, 'Tomate');
    assertEquals(accepted.refunds.length, 0);
    const failed = await runIntoleranceDraft(rules, [name, name]);
    assertEquals(failed.status, 422);
    assertEquals(failed.calls.length, 2);
    assertEquals(failed.refunds.length, 1);
  }
  const custom = await runIntoleranceDraft({
    customIntolerances: ['Kochsahne'],
    intoleranceCodes: ['lactose'],
  }, ['Kochsahne', 'Tomate']);
  assertEquals(custom.draft.ingredients[0].name, 'Tomate');
});

Deno.test('qualified plain dairy and explicitly free products have distinct stock checks', async () => {
  const rules = { intoleranceCodes: ['lactose'] };
  for (const name of ['Kochsahne 15 % Fett', 'Frische Vollmilch', 'Kochsahne (normal)']) {
    const reply = await runIntoleranceDraft(rules, [name, 'Tomate'], 'inventory_only', name);
    assertEquals(reply.draft.ingredients[0].name, 'Tomate');
  }
  for (
    const name of [
      'Kochsahne ohne Laktose',
      'Lactose-free milk',
      'Hafermilch',
      'Cream cheese',
      'Laktosefreie Kochsahne',
    ]
  ) {
    const reply = await runIntoleranceDraft(rules, [name], 'inventory_only', name);
    assertEquals(reply.draft.ingredients[0].name, name);
  }
});

Deno.test('a correction never sends a server-adjusted earlier draft to the model', async () => {
  const call = (name: string) => ({
    id: name,
    name: 'propose_recipe',
    arguments: JSON.stringify({
      title: 'Suppe',
      servings: 1,
      ingredients: [{ name, quantity: 1, unit: 'piece', confidence: 'high' }],
      steps: ['Die Zutaten kurz erhitzen.'],
    }),
  });
  const configured = setup({
    context: {
      ...CONTEXT,
      foodRules: { allergies: [], intolerances: ['Laktose'], avoidFoods: [], updatedAt: 'v1' },
    },
    providerToolRounds: [[call('Kochsahne'), call('Milchzucker')], [call('Tomate')]],
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Erstelle ein neues Rezept.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  assertEquals(response.status, 200);
  assertEquals(configured.calls.length, 2);
  assertEquals(/laktose|verträglichkeit/iu.test(configured.calls[1]!.transcript), false);
});

Deno.test('a newly added allergy blocks an intolerance draft even under the same timestamp', async () => {
  const rules = { intoleranceCodes: ['lactose'] };
  const reply = await runIntoleranceDraft(rules, ['Tomate'], 'shopping_allowed', 'Kochsahne', {
    ...rules,
    allergyCodes: ['milk'],
    allergies: [],
    intolerances: [],
    avoidFoods: [],
    updatedAt: 'v1',
  });
  assertEquals(reply.status, 409);
  assertEquals(reply.refunds.length, 1);
  assertEquals(reply.draft, undefined);
});

Deno.test('allergies and other strict rules block unchecked drafts in either mode', async () => {
  const draft = (step: string) => [{
    id: 'draft',
    name: 'propose_recipe',
    arguments: JSON.stringify({
      title: 'Tomatensuppe',
      servings: 1,
      ingredients: [{
        name: 'Tomate',
        quantity: 1,
        unit: 'piece',
        confidence: 'high',
        inventoryLotId: null,
      }],
      steps: [step],
    }),
  }];
  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed']) {
    for (
      const rule of [
        { allergyCodes: ['milk'] },
        { customAllergies: ['Private detail'] },
        { allergyCodes: ['milk'], intoleranceCodes: ['lactose'] },
        { avoidFoods: ['Knoblauch'] },
      ]
    ) {
      const configured = setup({
        context: {
          ...CONTEXT,
          foodRules: {
            allergies: [],
            intolerances: [],
            avoidFoods: [],
            updatedAt: 'rules-v1',
            ...rule,
          },
        },
        providerToolRounds: [
          draft('Die Tomate mit Kochsahne pürieren.'),
          draft('Die Tomate mit laktosefreier Kochsahne pürieren.'),
        ],
      });
      const response = await configured.handler(request({
        skill: 'fam-assistant',
        householdId: 'household-1',
        message: 'Erstelle ein neues Rezept mit Tomaten.',
        history: [],
        includeHouseholdContext: true,
        recipeShoppingMode,
      }));
      assertEquals(response.status, 422);
      assertEquals(await response.json(), { error: 'recipe_food_rules_unavailable' });
      assertEquals(configured.calls.length, 2);
      assertEquals(configured.bookings.length, 1);
      assertEquals(configured.refunds, [{
        subscriberUserId: 'subscriber-1',
        requestId: configured.bookings[0].requestId,
      }]);
      const retry = configured.calls[1]!;
      assertEquals(retry.toolResults, [JSON.stringify({ error: 'recipe_validation_failed' })]);
      for (const call of configured.calls) {
        assertEquals(
          /milk|lactose|Private detail|Knoblauch|rules-v1|foodRule|food_rule|lot-tomato/iu.test(
            call.transcript,
          ),
          false,
        );
      }
    }
  }
});
Deno.test('withholds the free draft when a food rule appears during generation', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        lots: [...CONTEXT.inventory.lots, {
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-cream',
          productId: 'cream',
          normalizedName: 'Sahne',
          quantity: 100,
          unit: 'ml',
        }],
      },
    },
    updatedFoodRules: {
      allergies: [],
      intolerances: ['Laktose'],
      avoidFoods: [],
      updatedAt: null,
    },
    providerToolCalls: [{
      id: 'initial-draft',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        title: 'Tomatensuppe',
        servings: 1,
        ingredients: [{
          name: 'Tomate',
          quantity: 1,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-tomato',
        }, { name: 'Sahne', quantity: 50, unit: 'ml', confidence: 'high' }],
        steps: ['Die Tomate mit Sahne pürieren.'],
      }),
    }],
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Erstelle ein neues Rezept mit Tomaten.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  assertEquals(response.status, 409);
  assertEquals(await response.json(), { error: 'food_rule_snapshot_changed' });
  assertEquals(configured.getFoodRuleReads(), 2);
  assertEquals(configured.calls.length, 1);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds, [{
    requestId: configured.bookings[0].requestId,
    subscriberUserId: 'subscriber-1',
  }]);
});

Deno.test('personal requests and recipe follow-ups only offer one recipe tool', async () => {
  for (
    const message of [
      'I would like a frittata.',
      "I'd like a frittata.",
      'I want an omelette.',
      'Noch eine Variante',
      'Without eggs',
    ]
  ) {
    const configured = setup();
    await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message,
      history: [{ role: 'user', text: 'Make me a recipe.' }],
      includeHouseholdContext: true,
      recipeShoppingMode: 'shopping_allowed',
    }));
    assertEquals(configured.calls.length, 2, message);
    assertEquals(configured.calls[0]?.tools.map((tool) => tool.function.name), ['propose_recipe']);
    assertEquals(configured.bookings.length, 1);
    assertEquals(configured.refunds.length, 1);
  }
});
Deno.test('ordinary chat cannot bypass food rules with a recipe tool call', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      foodRules: {
        allergies: [],
        intolerances: ['Private detail'],
        avoidFoods: [],
        updatedAt: 'rules-v1',
      },
    },
    providerToolCalls: [{
      id: 'unexpected-free-draft',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        title: 'Ofentomaten',
        servings: 1,
        ingredients: [{
          name: 'Tomate',
          quantity: 1,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-tomato',
        }],
        steps: ['Tomate halbieren und rösten.'],
      }),
    }],
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Wie funktioniert die App?',
    history: [],
    includeHouseholdContext: true,
  }));
  assertEquals(response.status, 422);
  assertEquals(await response.json(), { error: 'recipe_food_rules_unavailable' });
  assertEquals(configured.calls.length, 1);
  assertEquals(configured.calls[0].tools.some((t) => t.function.name === 'propose_recipe'), false);
  assertEquals(configured.calls[0].transcript.includes('Private detail'), false);
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds.length, 1);
});

Deno.test('preserves free instructions and localizes shopping ingredients in both modes', async () => {
  const ingredientsByLanguage = {
    de: [
      { name: 'Kartoffeln', quantity: 420, unit: 'g' },
      { name: 'Karotten', quantity: 200, unit: 'g' },
      { name: 'Zwiebeln', quantity: 1, unit: 'piece' },
      { name: 'Olivenöl', quantity: 15, unit: 'ml' },
      { name: 'Eier', quantity: 2, unit: 'piece' },
      { name: 'Salz', quantity: 2, unit: 'g' },
      { name: 'Schwarzgeriebener Pfeffer', quantity: 0.5, unit: 'g' },
    ],
    en: [
      { name: 'Potatoes', quantity: 420, unit: 'g' },
      { name: 'Carrots', quantity: 200, unit: 'g' },
      { name: 'Onions', quantity: 1, unit: 'piece' },
      { name: 'Olive oil', quantity: 15, unit: 'ml' },
      { name: 'Eggs', quantity: 2, unit: 'piece' },
      { name: 'Salt', quantity: 2, unit: 'g' },
      { name: 'Ground black pepper', quantity: 0.5, unit: 'g' },
    ],
  } satisfies Record<'de' | 'en', Array<{ name: string; quantity: number; unit: string }>>;

  for (const language of ['de', 'en'] as const) {
    for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
      const sourceIngredients = ingredientsByLanguage[language].map((ingredient, index) =>
        language === 'en' && recipeShoppingMode === 'shopping_allowed' && index === 6
          ? { ...ingredient, name: 'Schwarzgeriebener Pfeffer' }
          : ingredient
      );
      const stockedCount = recipeShoppingMode === 'inventory_only' ? 7 : 5;
      const lots = sourceIngredients.slice(0, stockedCount).map((ingredient, index) => ({
        lotId: `${language}-lot-${index}`,
        productId: `${language}-product-${index}`,
        normalizedName: ingredient.name,
        quantity: ingredient.quantity * 2,
        unit: ingredient.unit,
        bestBefore: null,
        useBy: null,
        storage: 'pantry' as const,
      }));
      const context: GatewayCookingContext = {
        ...CONTEXT,
        inventory: { ...CONTEXT.inventory, lots },
      };
      const args = {
        servings: 2,
        title: language === 'de' ? 'Kartoffelpfanne' : 'Potato skillet',
        ingredients: sourceIngredients.map((ingredient, index) => ({
          ...ingredient,
          confidence: 'high',
          inventoryLotId: index < stockedCount ? `${language}-lot-${index}` : null,
        })),
        steps: language === 'de'
          ? ['Gemüse würfeln und in Olivenöl braten.', 'Eier zugeben, stocken lassen und würzen.']
          : ['Dice the vegetables and fry in olive oil.', 'Add eggs, let them set and season.'],
      };
      const configured = setup({
        context,
        providerToolCalls: [{
          id: 'potato-recipe',
          name: 'propose_recipe',
          arguments: JSON.stringify(args),
        }],
        providerContent: JSON.stringify({
          kind: 'assistant_reply.v1',
          language,
          text: language === 'de' ? 'Der Entwurf ist bereit.' : 'The draft is ready.',
          suggestions: [],
        }),
      });
      const response = await configured.handler(request({
        skill: 'fam-assistant',
        householdId: 'household-1',
        language,
        message: language === 'de' ? 'Koche etwas.' : 'What can I cook?',
        history: [],
        includeHouseholdContext: true,
        recipeShoppingMode,
      }));
      const body = await response.json();
      assertEquals(response.status, 200);
      assertStringIncludes(
        configured.calls[0].system,
        language === 'de'
          ? 'Zutatenmengen und Einheiten nur in der Zutatenliste'
          : 'ingredient amounts and units only in the ingredient list',
      );
      const proposal = body.result.proposals[0];
      assertEquals(proposal.kind, 'recipe_proposal.v1');
      assertEquals(proposal.title, args.title);
      assertEquals(proposal.steps, args.steps);
      assertEquals(
        proposal.ingredients[6].name,
        recipeShoppingMode === 'inventory_only'
          ? sourceIngredients[6]?.name
          : language === 'de'
          ? 'Schwarzer Pfeffer'
          : 'Black pepper',
      );
      assertEquals(body.result.toolTrace.includes('propose_recipe'), true);
      assertEquals(
        body.result.proposals.some((entry: { kind: string }) =>
          entry.kind === 'shopping_list_item_proposal.v1'
        ),
        false,
      );
    }
  }
});

Deno.test('accepts a cold salad with concrete steps in both languages and shopping modes', async () => {
  for (const language of ['de', 'en'] as const) {
    for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
      const ingredients = language === 'de'
        ? [{ name: 'Tomate', quantity: 1 }, { name: 'Gurke', quantity: 1 }]
        : [{ name: 'Tomato', quantity: 1 }, { name: 'Cucumber', quantity: 1 }];
      const context: GatewayCookingContext = {
        ...CONTEXT,
        inventory: {
          ...CONTEXT.inventory,
          lots: [
            ...CONTEXT.inventory.lots.map((lot) =>
              lot.lotId === 'lot-tomato'
                ? { ...lot, normalizedName: language === 'de' ? 'Tomate' : 'Tomato' }
                : lot
            ),
            {
              lotId: `${language}-lot-cucumber`,
              productId: `${language}-product-cucumber`,
              normalizedName: language === 'de' ? 'Gurke' : 'Cucumber',
              quantity: 2,
              unit: 'piece',
              bestBefore: null,
              useBy: null,
              storage: 'fridge',
            },
          ],
        },
      };
      const configured = setup({
        context,
        providerToolCalls: [{
          id: 'cold-salad',
          name: 'propose_recipe',
          arguments: JSON.stringify({
            servings: 1,
            title: language === 'de'
              ? 'Salat mit Tomate und Gurke'
              : 'Salad with Tomato and Cucumber',
            ingredients: ingredients.map((ingredient, index) => ({
              ...ingredient,
              unit: 'piece',
              confidence: 'high',
              inventoryLotId: index === 0 ? 'lot-tomato' : `${language}-lot-cucumber`,
            })),
            steps: language === 'de'
              ? ['Tomate und Gurke fein schneiden und mischen.', 'Serviere den Salat.']
              : ['Slice and mix the tomato and cucumber.', 'Serve the salad.'],
          }),
        }],
        providerContent: JSON.stringify({
          kind: 'assistant_reply.v1',
          language,
          text: language === 'de' ? 'Der Entwurf ist bereit.' : 'The draft is ready.',
          suggestions: [],
        }),
      });
      const response = await configured.handler(request({
        skill: 'fam-assistant',
        householdId: 'household-1',
        language,
        message: language === 'de' ? 'Was kann ich kochen?' : 'What can I cook?',
        history: [],
        includeHouseholdContext: true,
        recipeShoppingMode,
      }));
      const body = await response.json();
      const proposal = body.result.proposals[0];

      assertEquals(response.status, 200);
      assertEquals(
        proposal.title,
        language === 'de' ? 'Salat mit Tomate und Gurke' : 'Salad with Tomato and Cucumber',
      );
      assertEquals(
        proposal.steps.at(-1),
        language === 'de' ? 'Serviere den Salat.' : 'Serve the salad.',
      );
      assertEquals(configured.bookings.length, 1);
      assertEquals(configured.refunds.length, 0);
    }
  }
});

Deno.test('shopping recipes keep exact stock deficits with free instructions', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    inventory: {
      ...CONTEXT.inventory,
      fetchedAt: '2026-12-11T10:00:00.000Z',
      lots: [
        {
          lotId: 'lot-eggs',
          productId: 'product-eggs',
          normalizedName: 'Eier',
          quantity: 10,
          unit: 'piece',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
        {
          lotId: 'lot-spinach',
          productId: 'product-spinach',
          normalizedName: 'Blattspinat',
          quantity: 200,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
        {
          lotId: 'lot-broccoli',
          productId: 'product-broccoli',
          normalizedName: 'Brokkoli',
          quantity: 0,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
      ],
    },
  };
  const configured = setup({
    context,
    providerToolCalls: [{
      id: 'shopping-recipe',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 2,
        title: 'Frittata mit Spinat und Brokkoli',
        ingredients: [
          { name: 'Eier', quantity: 2, unit: 'Stück', confidence: 'high', inventoryLotId: null },
          {
            name: 'Blattspinat',
            quantity: 150,
            unit: 'g',
            confidence: 'high',
            inventoryLotId: null,
          },
          {
            name: 'Brokkoli',
            quantity: 150,
            unit: 'g',
            confidence: 'high',
            inventoryLotId: null,
          },
        ],
        steps: [
          'Gare Blattspinat in einer heißen Pfanne, bis die Blätter zusammenfallen.',
          'Gare Brokkoli vollständig durch.',
          'Lass Eier in der Pfanne ungestört stocken.',
        ],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der Entwurf ist bereit.',
      suggestions: [],
    }),
  });

  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Schlage eine Brokkoli-Ei-Pfanne vor.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  const body = await response.json();
  const proposal = body.result.proposals[0];

  assertEquals(response.status, 200);
  assertEquals(
    proposal.ingredients.map((ingredient: { inventoryCheck: unknown }) =>
      ingredient.inventoryCheck
    ),
    [
      { status: 'sufficient', availableQuantity: 10, missingQuantity: 0, unit: 'Stück' },
      { status: 'sufficient', availableQuantity: 200, missingQuantity: 0, unit: 'g' },
      { status: 'insufficient', availableQuantity: 0, missingQuantity: 150, unit: 'g' },
    ],
  );
  assertEquals(proposal.steps, [
    'Gare Blattspinat in einer heißen Pfanne, bis die Blätter zusammenfallen.',
    'Gare Brokkoli vollständig durch.',
    'Lass Eier in der Pfanne ungestört stocken.',
  ]);
  assertEquals(proposal.notes, null);
  assertEquals(proposal.warnings, []);
  const publicProposal = JSON.stringify(proposal);
  for (const extra of ['Salat', 'Gurke', 'Schinken', 'Salz']) {
    assertEquals(publicProposal.includes(extra), false);
  }
});

Deno.test('stock-only recipes cannot omit explicitly requested stocked ingredients', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    inventory: {
      ...CONTEXT.inventory,
      fetchedAt: '2026-12-11T10:00:00.000Z',
      lots: [
        {
          lotId: 'lot-eggs',
          productId: 'product-eggs',
          normalizedName: 'Eier',
          quantity: 10,
          unit: 'piece',
          bestBefore: '2026-12-13',
          useBy: null,
          storage: 'fridge',
        },
        {
          lotId: 'lot-spinach',
          productId: 'product-spinach',
          normalizedName: 'Blattspinat',
          quantity: 200,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
        {
          lotId: 'lot-oats',
          productId: 'product-oats',
          normalizedName: 'Haferflocken',
          quantity: 500,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'pantry',
        },
        {
          lotId: 'lot-apples',
          productId: 'product-apples',
          normalizedName: 'Äpfel',
          quantity: 1000,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'pantry',
        },
        {
          lotId: 'lot-bananas',
          productId: 'product-bananas',
          normalizedName: 'Bananen',
          quantity: 5,
          unit: 'piece',
          bestBefore: null,
          useBy: null,
          storage: 'pantry',
        },
        {
          lotId: 'lot-yogurt',
          productId: 'product-yogurt',
          normalizedName: 'Naturjoghurt',
          quantity: 500,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
        {
          lotId: 'lot-milk',
          productId: 'product-milk',
          normalizedName: 'Frische Vollmilch',
          quantity: 1000,
          unit: 'ml',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
      ],
    },
  };
  const configured = setup({
    context,
    providerToolCalls: [{
      id: 'mismatched-stock-only-recipe',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 1,
        title: 'Gemüsepfanne',
        ingredients: [
          {
            name: 'Haferflocken',
            quantity: 60,
            unit: 'g',
            confidence: 'high',
            inventoryLotId: 'lot-oats',
          },
          {
            name: 'Äpfel',
            quantity: 150,
            unit: 'g',
            confidence: 'high',
            inventoryLotId: 'lot-apples',
          },
          {
            name: 'Eier',
            quantity: 1,
            unit: 'piece',
            confidence: 'high',
            inventoryLotId: 'lot-eggs',
          },
          {
            name: 'Bananen',
            quantity: 1,
            unit: 'piece',
            confidence: 'high',
            inventoryLotId: 'lot-bananas',
          },
          {
            name: 'Naturjoghurt',
            quantity: 100,
            unit: 'g',
            confidence: 'high',
            inventoryLotId: 'lot-yogurt',
          },
          {
            name: 'Frische Vollmilch',
            quantity: 100,
            unit: 'ml',
            confidence: 'high',
            inventoryLotId: 'lot-milk',
          },
        ],
        steps: ['Das Gemüse in der Pfanne garen.'],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der Entwurf ist bereit.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was kann ich aus zwei Eiern und 150 g Blattspinat als schnelle Pfanne machen?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals(response.status, 422);
  assertEquals(await response.json(), { error: 'inventory_recipe_unavailable' });
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds.length, 1);
});

Deno.test('shopping recipes preserve named stocked ingredients and requested amounts', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    inventory: {
      ...CONTEXT.inventory,
      fetchedAt: '2026-12-11T10:00:00.000Z',
      lots: [
        {
          lotId: 'lot-eggs',
          productId: 'product-eggs',
          normalizedName: 'Eier',
          quantity: 10,
          unit: 'piece',
          bestBefore: '2026-12-13',
          useBy: null,
          storage: 'fridge',
        },
        {
          lotId: 'lot-spinach',
          productId: 'product-spinach',
          normalizedName: 'Blattspinat',
          quantity: 200,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
      ],
    },
  };
  const message =
    'Schlage eine Brokkoli-Ei-Frittata mit 150 g Brokkoli, 2 Eiern und 150 g Blattspinat vor.';
  const makeDraft = (eggs: number, spinach?: number, includeBroccoli = true) => {
    const ingredients = [
      {
        name: 'Eier',
        quantity: eggs,
        unit: 'piece',
        confidence: 'high',
        inventoryLotId: 'lot-eggs',
      },
      ...(spinach === undefined ? [] : [{
        name: 'Blattspinat',
        quantity: spinach,
        unit: 'g',
        confidence: 'high',
        inventoryLotId: 'lot-spinach',
      }]),
      ...(includeBroccoli
        ? [{
          name: 'Brokkoli',
          quantity: 150,
          unit: 'g',
          confidence: 'high',
          inventoryLotId: null,
        }]
        : []),
    ];
    return {
      servings: 1,
      title: 'Brokkoli-Frittata',
      ingredients,
      steps: ['Gemüse anbraten.', 'Eier zugeben und stocken lassen.'],
    };
  };
  const run = async (draft: ReturnType<typeof makeDraft>) => {
    const configured = setup({
      context,
      providerToolCalls: [{
        id: 'named-stock-shopping-recipe',
        name: 'propose_recipe',
        arguments: JSON.stringify(draft),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Der Entwurf ist bereit.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message,
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'shopping_allowed',
    }));
    return { configured, response };
  };

  const accepted = await run(makeDraft(2, 150));
  const acceptedBody = await accepted.response.json();
  assertEquals(accepted.response.status, 200);
  assertEquals(
    acceptedBody.result.proposals[0].ingredients.map((ingredient: {
      name: string;
      quantity: number;
      inventoryCheck: unknown;
    }) => ({ name: ingredient.name, quantity: ingredient.quantity })),
    [
      { name: 'Eier', quantity: 2 },
      { name: 'Blattspinat', quantity: 150 },
      { name: 'Brokkoli', quantity: 150 },
    ],
  );
  assertEquals(
    acceptedBody.result.proposals[0].ingredients.map((ingredient: {
      inventoryCheck: unknown;
    }) => ingredient.inventoryCheck),
    [
      { status: 'sufficient', availableQuantity: 10, missingQuantity: 0, unit: 'piece' },
      { status: 'sufficient', availableQuantity: 200, missingQuantity: 0, unit: 'g' },
      { status: 'unlinked', availableQuantity: null, missingQuantity: null, unit: null },
    ],
  );
  assertEquals(accepted.configured.refunds.length, 0);

  for (const draft of [makeDraft(1, 150), makeDraft(2), makeDraft(2, 150, false)]) {
    const rejected = await run(draft);
    assertEquals(rejected.response.status, 502);
    assertEquals(await rejected.response.json(), { error: 'invalid_recipe_proposal' });
    assertEquals(rejected.configured.bookings.length, 1);
    assertEquals(rejected.configured.refunds.length, 1);
  }
});

Deno.test('recipe modes check unitless requested eggs even without an eggs lot', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    inventory: {
      ...CONTEXT.inventory,
      lots: [{
        lotId: 'lot-spinach',
        productId: 'product-spinach',
        normalizedName: 'Blattspinat',
        quantity: 200,
        unit: 'g',
        bestBefore: null,
        useBy: null,
        storage: 'fridge',
      }],
    },
  };
  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
    const configured = setup({
      context,
      providerToolCalls: [{
        id: 'omitted-eggs-without-lot',
        name: 'propose_recipe',
        arguments: JSON.stringify({
          servings: 1,
          title: 'Eierpfanne',
          ingredients: [{
            name: 'Blattspinat',
            quantity: 150,
            unit: 'g',
            confidence: 'high',
            inventoryLotId: 'lot-spinach',
          }],
          steps: ['Die Eier stocken lassen.'],
        }),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Der Entwurf ist bereit.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Schlage eine Pfanne mit 2 Eiern und 150 g Blattspinat vor.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode,
    }));

    assertEquals(response.status, recipeShoppingMode === 'inventory_only' ? 422 : 502);
    assertEquals(await response.json(), {
      error: recipeShoppingMode === 'inventory_only'
        ? 'inventory_recipe_unavailable'
        : 'invalid_recipe_proposal',
    });
    assertEquals(configured.bookings.length, 1);
    assertEquals(configured.refunds.length, 1);
  }

  const configured = setup({
    context,
    providerToolCalls: [{
      id: 'provided-eggs-without-lot',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 1,
        title: 'Spinatpfanne',
        ingredients: [
          {
            name: 'Eier',
            quantity: 2,
            unit: 'piece',
            confidence: 'high',
            inventoryLotId: null,
          },
          {
            name: 'Blattspinat',
            quantity: 150,
            unit: 'g',
            confidence: 'high',
            inventoryLotId: 'lot-spinach',
          },
        ],
        steps: ['Die Eier mit dem Spinat stocken lassen.'],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der Entwurf ist bereit.',
      suggestions: [],
    }),
  });
  const accepted = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Schlage eine Pfanne mit 2 Eiern und 150 g Blattspinat vor.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  const acceptedBody = await accepted.json();
  assertEquals(accepted.status, 200);
  assertEquals(
    acceptedBody.result.proposals[0].ingredients.map((ingredient: {
      name: string;
      quantity: number;
      unit: string;
    }) => ({ name: ingredient.name, quantity: ingredient.quantity, unit: ingredient.unit })),
    [
      { name: 'Eier', quantity: 2, unit: 'piece' },
      { name: 'Blattspinat', quantity: 150, unit: 'g' },
    ],
  );
  assertEquals(configured.refunds.length, 0);
});

Deno.test('recipe modes reject excluded eggs and enforce requested spinach quantities', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    inventory: {
      ...CONTEXT.inventory,
      lots: [
        {
          lotId: 'lot-eggs',
          productId: 'product-eggs',
          normalizedName: 'Eier',
          quantity: 10,
          unit: 'piece',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
        {
          lotId: 'lot-spinach',
          productId: 'product-spinach',
          normalizedName: 'Blattspinat',
          quantity: 200,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
      ],
    },
  };
  const ingredients = [
    {
      name: 'Eier',
      quantity: 2,
      unit: 'piece',
      confidence: 'high',
      inventoryLotId: 'lot-eggs',
    },
    {
      name: 'Blattspinat',
      quantity: 150,
      unit: 'g',
      confidence: 'high',
      inventoryLotId: 'lot-spinach',
    },
  ];
  const recipeModes = ['inventory_only', 'shopping_allowed'] as const;
  for (const recipeShoppingMode of recipeModes) {
    for (
      const scenario of [
        {
          message: 'Schlage ein Gericht ohne Eier und mit 150 g Blattspinat vor.',
          ingredients,
        },
        {
          message: 'Schlage ein Gericht mit 2 Eiern und 150 g Blattspinat vor.',
          ingredients: [ingredients[0]],
        },
      ]
    ) {
      const configured = setup({
        context,
        providerToolCalls: [{
          id: 'excluded-or-unused-stocked-food',
          name: 'propose_recipe',
          arguments: JSON.stringify({
            servings: 1,
            title: 'Spinatpfanne',
            ingredients: scenario.ingredients,
            steps: ['Eier mit dem Spinat stocken lassen.'],
          }),
        }],
        providerContent: JSON.stringify({
          kind: 'assistant_reply.v1',
          text: 'Der Entwurf ist bereit.',
          suggestions: [],
        }),
      });
      const response = await configured.handler(request({
        skill: 'fam-assistant',
        householdId: 'household-1',
        message: scenario.message,
        history: [],
        includeHouseholdContext: true,
        recipeShoppingMode,
      }));

      assertEquals(response.status, recipeShoppingMode === 'inventory_only' ? 422 : 502);
      assertEquals(await response.json(), {
        error: recipeShoppingMode === 'inventory_only'
          ? 'inventory_recipe_unavailable'
          : 'invalid_recipe_proposal',
      });
      assertEquals(configured.bookings.length, 1);
      assertEquals(configured.refunds.length, 1);
    }

    const excludedEggs = setup({
      context,
      providerToolCalls: [{
        id: 'excluded-eggs-recipe',
        name: 'propose_recipe',
        arguments: JSON.stringify({
          servings: 1,
          title: 'Blattspinat',
          ingredients: [ingredients[1]],
          steps: ['Den Spinat kurz dünsten.'],
        }),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Der Entwurf ist bereit.',
        suggestions: [],
      }),
    });
    const accepted = await excludedEggs.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Schlage ein Gericht ohne Eier und mit 150 g Blattspinat vor.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode,
    }));
    const acceptedBody = await accepted.json();
    assertEquals(accepted.status, 200);
    assertEquals(
      acceptedBody.result.proposals[0].ingredients.map((ingredient: { name: string }) =>
        ingredient.name
      ),
      ['Blattspinat'],
    );
    assertEquals(excludedEggs.refunds.length, 0);
  }
});

Deno.test('allows a raw fleischtomate without treating its name as ground meat', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    inventory: {
      ...CONTEXT.inventory,
      lots: [
        {
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-fleischtomate',
          productId: null,
          normalizedName: 'Fleischtomate',
          quantity: 1,
          unit: 'piece',
        },
        {
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-mozzarella',
          productId: null,
          normalizedName: 'Mozzarella',
          quantity: 100,
          unit: 'g',
        },
      ],
    },
  };
  const configured = setup({
    context,
    providerToolCalls: [{
      id: 'raw-fleischtomate',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 1,
        title: 'Caprese',
        ingredients: [
          {
            name: 'Fleischtomate',
            quantity: 1,
            unit: 'piece',
            confidence: 'high',
            inventoryLotId: 'lot-fleischtomate',
          },
          {
            name: 'Mozzarella',
            quantity: 100,
            unit: 'g',
            confidence: 'high',
            inventoryLotId: 'lot-mozzarella',
          },
        ],
        steps: ['Tomate und Mozzarella in Scheiben schneiden und anrichten.'],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der Entwurf ist bereit.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Schlage ein Rezept mit Fleischtomate und Mozzarella vor.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(
    body.result.proposals[0].ingredients.map((ingredient: { name: string }) => ingredient.name),
    ['Fleischtomate', 'Mozzarella'],
  );
});

for (
  const [message, stock, names, expected] of [
    ['Create a recipe using only Eggs and Cheese.', 'Eggs', ['Eggs', 'Cheese'], 200],
    ['Create a recipe using only Eggs and Cheese.', 'Eggs', ['Eggs', 'Cheese', 'Butter'], 502],
    ['Create a recipe using only 0.5 kg Flour and 200 g Sugar.', 'Rice', ['Flour', 'Sugar'], 200],
    ['Create a recipe using only 0.5 kg Flour and 200 g Sugar.', 'Rice', [
      'Flour',
      'Sugar',
      'Butter',
    ], 502],
    ['Create a recipe using only 0,5 kg Flour and 200 g Sugar.', 'Rice', ['Flour', 'Sugar'], 200],
    ['Create a new recipe without eggs and milk.', 'Milk', ['Spinach'], 200],
    ['Create a new recipe without eggs and milk.', 'Milk', ['Spinach', 'Milk'], 502],
    ['Create a recipe without eggs, milk and butter.', 'Spinach', ['Spinach', 'Milk'], 502],
    ['Create a recipe without eggs, milk and butter.', 'Spinach', ['Spinach', 'Butter'], 502],
    ['Create a recipe using only my pantry.', 'Eggs', ['Eggs'], 200],
  ] as const
) {
  Deno.test(`explicit ingredient lists: ${message} Proposal: ${names.join(', ')}`, async () => {
    const lot = { ...CONTEXT.inventory.lots[0]!, normalizedName: stock, productId: null };
    const { handler } = setup({
      context: { ...CONTEXT, recipes: [], inventory: { ...CONTEXT.inventory, lots: [lot] } },
      providerToolCalls: [{
        id: 'list',
        name: 'propose_recipe',
        arguments: JSON.stringify({
          title: 'Quick skillet',
          servings: 1,
          ingredients: names.map((name) => ({
            name,
            quantity: name === 'Flour' ? 500 : name === 'Sugar' ? 200 : 1,
            unit: name === 'Flour' || name === 'Sugar' ? 'g' : 'piece',
            confidence: 'high',
          })),
          steps: ['Cook the ingredients in a pan.'],
        }),
      }],
    });
    const response = await handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'en',
      message,
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'shopping_allowed',
    }));
    const body = await response.json();
    assertEquals(response.status, expected);
    if (expected === 200) assertEquals(body.result.proposals.length, 1);
    else assertEquals(body.error, 'invalid_recipe_proposal');
  });
}

Deno.test('English recipe follow-ups exclude explicitly omitted ingredients', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    recipes: [],
    inventory: {
      ...CONTEXT.inventory,
      lots: [
        {
          lotId: 'lot-eggs',
          productId: 'product-eggs',
          normalizedName: 'Eggs',
          quantity: 10,
          unit: 'piece',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
        {
          lotId: 'lot-spinach',
          productId: 'product-spinach',
          normalizedName: 'Spinach',
          quantity: 200,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
      ],
    },
  };
  const eggsAndSpinach = [
    {
      name: 'Eggs',
      quantity: 2,
      unit: 'piece',
      confidence: 'high',
      inventoryLotId: 'lot-eggs',
    },
    {
      name: 'Spinach',
      quantity: 150,
      unit: 'g',
      confidence: 'high',
      inventoryLotId: 'lot-spinach',
    },
  ];
  const spinachOnly = [eggsAndSpinach[1]!];

  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
    const makeRequest = () => ({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'en',
      message: 'Please suggest a dish without eggs and with 150 g spinach.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode,
    });
    const createToolCall = (ingredients: Array<(typeof eggsAndSpinach)[number]>) => ({
      id: 'english-excluded-eggs',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 1,
        title: 'Spinach skillet',
        ingredients,
        steps: ['Cook the spinach until wilted.'],
      }),
    });

    const rejected = setup({
      context,
      providerToolCalls: [createToolCall(eggsAndSpinach)],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Here is a recipe draft.',
        suggestions: [],
        language: 'en',
      }),
    });
    const rejectedResponse = await rejected.handler(request(makeRequest()));
    assertEquals(rejectedResponse.status, recipeShoppingMode === 'inventory_only' ? 422 : 502);
    assertEquals(await rejectedResponse.json(), {
      error: recipeShoppingMode === 'inventory_only'
        ? 'inventory_recipe_unavailable'
        : 'invalid_recipe_proposal',
    });
    assertEquals(rejected.refunds.length, 1);

    const accepted = setup({
      context,
      providerToolCalls: [createToolCall(spinachOnly)],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Here is a recipe draft.',
        suggestions: [],
        language: 'de',
      }),
    });
    const acceptedResponse = await accepted.handler(request(makeRequest()));
    assertEquals(acceptedResponse.status, 200);
    const body = await acceptedResponse.json();
    assertEquals(body.result.language, 'en');
    assertEquals(
      body.result.proposals[0].ingredients.map((ingredient: { name: string }) => ingredient.name),
      ['Spinach'],
    );
    assertEquals(accepted.refunds.length, 0);
  }
});

Deno.test('saved recipe references must match named ingredients and requested amounts', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    recipes: [],
    householdRecipes: [{
      ...CONTEXT.recipes[0]!,
      recipeId: 'saved-egg-spinach',
      source: 'household',
      title: 'Eier-Spinat-Pfanne',
      ingredients: [
        {
          productId: 'product-eggs',
          normalizedName: 'Eier',
          quantity: 1,
          unit: 'piece',
        },
        {
          productId: 'product-spinach',
          normalizedName: 'Blattspinat',
          quantity: 150,
          unit: 'g',
        },
      ],
    }],
    inventory: {
      ...CONTEXT.inventory,
      lots: [
        {
          lotId: 'lot-eggs',
          productId: 'product-eggs',
          normalizedName: 'Eier',
          quantity: 10,
          unit: 'piece',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
        {
          lotId: 'lot-spinach',
          productId: 'product-spinach',
          normalizedName: 'Blattspinat',
          quantity: 200,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
      ],
    },
  };
  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
    const configured = setup({
      context,
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Das gespeicherte Rezept Eier-Spinat-Pfanne passt.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Schlage Eier-Spinat-Pfanne mit 2 Eiern und 150 g Blattspinat vor.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode,
    }));

    assertEquals(response.status, recipeShoppingMode === 'inventory_only' ? 422 : 502);
    assertEquals(await response.json(), {
      error: recipeShoppingMode === 'inventory_only'
        ? 'inventory_recipe_unavailable'
        : 'invalid_recipe_proposal',
    });
    assertEquals(configured.bookings.length, 1);
    assertEquals(configured.refunds.length, 1);
  }
});

Deno.test('saved recipe inventory checks prefer product identity over names', async () => {
  for (
    const testCase of [
      {
        label: 'a renamed lot with the same product remains available',
        lotProductId: 'product-eggs',
        lotName: 'Frische Eier',
        expectedStatus: 'sufficient',
        expectedAvailable: 10,
      },
      {
        label: 'a same-name lot with another product does not count',
        lotProductId: 'product-quail-eggs',
        lotName: 'Eier',
        expectedStatus: 'insufficient',
        expectedAvailable: 0,
      },
    ] as const
  ) {
    const savedRecipe = {
      ...CONTEXT.recipes[0]!,
      recipeId: 'saved-egg-product-identity',
      source: 'household' as const,
      title: 'Eiergericht',
      ingredients: [{
        productId: 'product-eggs',
        normalizedName: 'Eier',
        quantity: 2,
        unit: 'piece',
      }],
    };
    const context: GatewayCookingContext = {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [savedRecipe],
      inventory: {
        ...CONTEXT.inventory,
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-egg-product-identity',
          productId: testCase.lotProductId,
          normalizedName: testCase.lotName,
          quantity: 10,
          unit: 'piece',
          bestBefore: null,
          useBy: null,
        }],
      },
    };
    const configured = setup({
      context,
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Der Vorrat reicht.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Reicht der Vorrat für dieses Rezept?',
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
      recipeShoppingMode: 'shopping_allowed',
    }));
    const body = await response.json();
    const ingredient = body.result.recipeReferences[0].inventory[0];

    assertEquals(response.status, 200, testCase.label);
    assertEquals(ingredient.status, testCase.expectedStatus, testCase.label);
    assertEquals(ingredient.availableQuantity, testCase.expectedAvailable, testCase.label);
  }
});

Deno.test('saved recipes with truncated ingredients cannot pass either shopping mode', async () => {
  const firstSixty = Array.from({ length: 60 }, (_, index) => ({
    productId: null,
    normalizedName: `Zutat ${index + 1}`,
    quantity: 1,
    unit: 'g',
  }));
  const context: GatewayCookingContext = {
    ...CONTEXT,
    recipes: [],
    householdRecipes: [{
      ...CONTEXT.recipes[0]!,
      recipeId: 'saved-truncated-recipe',
      source: 'household',
      title: 'Spinatpfanne',
      ingredients: [
        ...firstSixty,
        { productId: null, normalizedName: 'Eier', quantity: 2, unit: 'piece' },
      ],
    }],
  };
  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
    const configured = setup({
      context,
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Das gespeicherte Rezept Spinatpfanne passt.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Bitte schlage eine Spinatpfanne ohne Eier vor.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode,
    }));

    assertEquals(response.status, recipeShoppingMode === 'inventory_only' ? 422 : 502);
    assertEquals(await response.json(), {
      error: recipeShoppingMode === 'inventory_only'
        ? 'inventory_recipe_unavailable'
        : 'invalid_recipe_proposal',
    });
    assertEquals(configured.bookings.length, 1);
    assertEquals(configured.refunds.length, 1);
  }
});

Deno.test('recipe modes sum every occurrence of a requested ingredient', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    inventory: {
      ...CONTEXT.inventory,
      lots: [{
        lotId: 'lot-eggs',
        productId: 'product-eggs',
        normalizedName: 'Eier',
        quantity: 10,
        unit: 'piece',
        bestBefore: null,
        useBy: null,
        storage: 'fridge',
      }],
    },
  };
  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
    const configured = setup({
      context,
      providerToolCalls: [{
        id: 'duplicate-requested-eggs',
        name: 'propose_recipe',
        arguments: JSON.stringify({
          servings: 1,
          title: 'Rührei',
          ingredients: [
            {
              name: 'Eier',
              quantity: 2,
              unit: 'piece',
              confidence: 'high',
              inventoryLotId: 'lot-eggs',
            },
            {
              name: 'Eier',
              quantity: 3,
              unit: 'piece',
              confidence: 'high',
              inventoryLotId: 'lot-eggs',
            },
          ],
          steps: ['Die Eier verquirlen und unter Rühren stocken lassen.'],
        }),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Der Entwurf ist bereit.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Schlage ein Gericht mit 2 Eiern vor.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode,
    }));

    assertEquals(response.status, recipeShoppingMode === 'inventory_only' ? 422 : 502);
    assertEquals(await response.json(), {
      error: recipeShoppingMode === 'inventory_only'
        ? 'inventory_recipe_unavailable'
        : 'invalid_recipe_proposal',
    });
    assertEquals(configured.bookings.length, 1);
    assertEquals(configured.refunds.length, 1);
  }
});

Deno.test('future best-before dates are not returned as expired recipe warnings', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-11T10:00:00.000Z',
        lots: [{
          lotId: 'lot-eggs',
          productId: 'product-eggs',
          normalizedName: 'Eier',
          quantity: 10,
          unit: 'piece',
          bestBefore: '2026-12-13',
          useBy: null,
          storage: 'fridge',
        }],
      },
    },
    providerToolCalls: [{
      id: 'future-eggs-recipe',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 1,
        title: 'Rührei',
        ingredients: [{
          name: 'Eier',
          quantity: 2,
          unit: 'Stück',
          confidence: 'high',
          inventoryLotId: 'lot-eggs',
        }],
        steps: ['Die Eier verquirlen und stocken lassen.'],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der Entwurf ist bereit.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Schlage eine Eierpfanne vor.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  const body = await response.json();
  const proposal = body.result.proposals[0];

  assertEquals(response.status, 200);
  assertEquals(proposal.warnings, []);
  assertEquals(proposal.notes, null);
  assertEquals(JSON.stringify(proposal).includes('2026-12-13'), false);
  assertEquals(JSON.stringify(proposal).includes('überschritten'), false);
});

Deno.test('assistant rejects invalid recipe proposals', async () => {
  const validRecipe = {
    servings: 2,
    title: 'Gericht mit Tomate',
    ingredients: [{
      name: 'Tomate',
      quantity: 2,
      unit: 'Stück',
      confidence: 'high',
      inventoryLotId: 'lot-tomato',
    }],
    steps: ['Gare Tomate vollständig durch.'],
  };
  const invalidArguments = [
    { ...validRecipe, title: '   ' },
    { ...validRecipe, title: 'x'.repeat(161) },
    { ...validRecipe, servings: 0 },
    { ...validRecipe, servings: 1.5 },
    { ...validRecipe, ingredients: [] },
    {
      ...validRecipe,
      ingredients: [{ name: 'Tomate', quantity: 0, unit: 'piece', confidence: 'high' }],
    },
    {
      ...validRecipe,
      ingredients: [{ name: 'Tomate', quantity: -1, unit: 'piece', confidence: 'high' }],
    },
    {
      ...validRecipe,
      ingredients: [{
        name: 'Tomate',
        quantity: 1,
        unit: 'piece',
        confidence: 'high',
        inventoryLotId: 'foreign-lot',
      }],
    },
    {
      ...validRecipe,
      ingredients: [{
        name: 'Zwiebel',
        quantity: 1,
        unit: 'piece',
        confidence: 'high',
        inventoryLotId: 'lot-tomato',
      }],
    },
    { ...validRecipe, ingredients: [{ name: 'Tomate', quantity: 2, unit: 'Stück' }] },
    {
      ...validRecipe,
      ingredients: [{ name: 'Tomate', quantity: 2, unit: 'Stück', confidence: 'sure' }],
    },
    {
      ...validRecipe,
      ingredients: [{ name: 'Tomate', quantity: '2', unit: 'Stück', confidence: 'high' }],
    },
    { ...validRecipe, steps: [] },
    { ...validRecipe, steps: [''] },
    { ...validRecipe, steps: ['x'.repeat(2001)] },
    { ...validRecipe, steps: Array.from({ length: 41 }, (_, i) => 'Schritt ' + i) },
    { ...validRecipe, steps: [{ text: 'Tomaten schneiden.' }] },
    { ...validRecipe, language: 'de' },
    { ...validRecipe, notes: null },
    { ...validRecipe, warnings: [] },
    { ...validRecipe, extra: true },
  ];
  for (const [index, args] of invalidArguments.entries()) {
    const configured = setup({
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Der Entwurf ist bereit.',
        suggestions: [],
      }),
      providerToolCalls: [{
        id: `invalid-recipe-${String(index)}`,
        name: 'propose_recipe',
        arguments: JSON.stringify(args),
      }],
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Erstelle ein Rezept.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'shopping_allowed',
    }));
    const body = await response.json();
    assertEquals(response.status, 502);
    assertEquals(body.error, 'invalid_recipe_proposal');
    assertEquals(body.result, undefined);
    assertEquals(configured.refunds.length, 1);
  }
});

Deno.test('recipe drafts accept the final same-round revision and allow one correction only', async () => {
  const draft = {
    servings: 2,
    title: 'Gericht mit Tomate',
    ingredients: [{
      name: 'Tomate',
      quantity: 2,
      unit: 'piece',
      confidence: 'high',
      inventoryLotId: 'lot-tomato',
    }],
    steps: ['Gare Tomate vollständig durch.'],
  };
  const brokenDrafts = [
    { ...draft, title: ' ' },
    { ...draft, title: 'x'.repeat(161) },
    { ...draft, steps: [] },
    { ...draft, steps: ['  '] },
    { ...draft, steps: [null] },
    { ...draft, steps: ['x'.repeat(2001)] },
    { ...draft, notes: 'Mit Kräutern servieren.' },
  ];
  const toolCall = (value: unknown, index: number) => ({
    id: `draft-${index}`,
    name: 'propose_recipe',
    arguments: JSON.stringify(value),
  });
  const payload = {
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was kann ich aus Tomaten kochen?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  };
  const revisions = [
    { ...draft, title: 'Erster Entwurf' },
    ...brokenDrafts.slice(0, 3),
    draft,
  ].map(toolCall);
  const sameRound = setup({
    providerToolRounds: [revisions],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Rohe Prosa darf nicht erscheinen.',
      suggestions: [],
    }),
  });
  const sameRoundResponse = await sameRound.handler(request(payload));
  const sameRoundBody = await sameRoundResponse.json();
  assertEquals(sameRoundResponse.status, 200);
  assertEquals(sameRoundBody.result.proposals.length, 1);
  assertEquals(sameRoundBody.result.proposals[0].title, 'Gericht mit Tomate');
  assertEquals(sameRoundBody.result.proposals[0].steps, [
    'Gare Tomate vollständig durch.',
  ]);
  assertEquals(sameRoundBody.result.text.includes('Rohe Prosa'), false);
  assertEquals(sameRound.calls.length, 1);
  assertEquals(sameRound.refunds.length, 0);

  const immediate = setup({
    providerToolRounds: [[toolCall(draft, 0)], [toolCall(brokenDrafts[0], 1)]],
  });
  const immediateResponse = await immediate.handler(request(payload));
  assertEquals(immediateResponse.status, 200);
  assertEquals(immediate.calls.length, 1);
  assertEquals(immediate.refunds.length, 0);

  for (const broken of brokenDrafts) {
    const configured = setup({
      providerToolRounds: [[toolCall(broken, 0)], [toolCall(draft, 1)]],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Der korrigierte Entwurf ist bereit.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request(payload));
    assertEquals(response.status, 200);
    assertEquals((await response.json()).result.proposals.length, 1);
    assertEquals(configured.calls.length, 2);
    assertEquals(configured.refunds.length, 0);
  }
  const oneRetryOnly = setup({
    providerToolRounds: [
      [toolCall(draft, 3), toolCall(brokenDrafts[5], 0)],
      [toolCall(brokenDrafts[6], 1)],
      [toolCall(draft, 2)],
    ],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der zweite Entwurf ist ungültig.',
      suggestions: [],
    }),
  });
  const oneRetryResponse = await oneRetryOnly.handler(request(payload));
  assertEquals(oneRetryResponse.status, 502);
  assertEquals(await oneRetryResponse.json(), { error: 'invalid_recipe_proposal' });
  assertEquals(oneRetryOnly.calls.length, 2);
  assertEquals(oneRetryOnly.refunds.length, 1);
});

Deno.test('reports invalid text steps without cooking subcodes in both modes', async () => {
  const duplicateStepDraft = {
    servings: 1,
    title: 'Tomatenpfanne',
    ingredients: [{
      name: 'Tomate',
      quantity: 1,
      unit: 'piece',
      confidence: 'high',
      inventoryLotId: 'lot-tomato',
    }],
    steps: ['  '],
  };

  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
    const configured = setup({
      providerToolCalls: [{
        id: `duplicate-recipe-${recipeShoppingMode}`,
        name: 'propose_recipe',
        arguments: JSON.stringify(duplicateStepDraft),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Der Entwurf ist bereit.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Koche Tomaten.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode,
    }));

    assertEquals(response.status, recipeShoppingMode === 'inventory_only' ? 422 : 502);
    assertEquals(await response.json(), {
      error: recipeShoppingMode === 'inventory_only'
        ? 'inventory_recipe_unavailable'
        : 'invalid_recipe_proposal',
    });
    assertEquals(configured.calls[1]?.toolResults, [
      '{"error":"recipe_steps_invalid"}',
    ]);
    assertEquals(configured.refunds.length, 1);
  }
});

Deno.test('new recipes share one correction across missing drafts and insufficient stock', async () => {
  const draft = (quantity: number) => ({
    id: 'tomato-' + quantity,
    name: 'propose_recipe',
    arguments: JSON.stringify({
      title: 'Ofentomaten',
      servings: 1,
      ingredients: [{
        name: 'Tomate',
        quantity,
        unit: 'piece',
        confidence: 'high',
        inventoryLotId: 'lot-tomato',
      }],
      steps: ['Tomaten halbieren und im Ofen rösten.'],
    }),
  });
  const payload = {
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Erstelle ein neues Rezept mit Tomaten.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  };
  const recovered = setup({ providerToolRounds: [[draft(3)], [draft(2)]] });
  const result = await recovered.handler(request(payload));
  assertEquals(result.status, 200);
  assertEquals((await result.json()).result.proposals[0].ingredients[0].quantity, 2);
  assertEquals(recovered.calls.length, 2);
  assertEquals(recovered.calls[1]!.toolResults, [
    JSON.stringify({ error: 'inventory_recipe_unavailable', insufficientStock: ['Tomate'] }),
  ]);
  assertEquals(recovered.bookings.length, 1);
  assertEquals(recovered.refunds, []);

  const toolFailure = setup({
    providerInvalidToolCallAt: [1],
    providerToolRounds: [[draft(3)], [], [draft(2)]],
  });
  const toolFailureResponse = await toolFailure.handler(request(payload));
  assertEquals(toolFailureResponse.status, 502);
  assertEquals(await toolFailureResponse.json(), { error: 'provider_request_failed' });
  assertEquals(toolFailure.calls.length, 2);
  assertEquals(toolFailure.bookings.length, 1);
  assertEquals(toolFailure.refunds, [{
    requestId: toolFailure.bookings[0]?.requestId,
    subscriberUserId: 'subscriber-1',
  }]);

  for (
    const options of [
      { providerContent: 'Heute gibt es Tomaten.' },
      { providerEmptyResponses: 1 },
      { providerInvalidToolCallResponses: 1 },
    ]
  ) {
    const failed = setup({
      ...options,
      providerToolRounds: [[], [draft(3)], [draft(2)]],
    });
    const failure = await failed.handler(request(payload));
    assertEquals(failure.status, 422);
    assertEquals(await failure.json(), { error: 'inventory_recipe_unavailable' });
    assertEquals(failed.calls.length, 2);
    assertEquals(failed.bookings.length, 1);
    assertEquals(failed.refunds, [{
      requestId: failed.bookings[0]?.requestId,
      subscriberUserId: 'subscriber-1',
    }]);
  }
});

Deno.test('one correction can fix a wrong-language recipe without translating inventory names', async () => {
  const draft = (step: string, title = 'Tomato salad') => [{
    id: 'recipe',
    name: 'propose_recipe',
    arguments: JSON.stringify({
      title,
      servings: 1,
      ingredients: [{ name: 'Tomate', quantity: 1, unit: 'piece', confidence: 'high' }],
      steps: [step],
    }),
  }];
  for (
    const first of [
      draft('Schneide die Tomate und gib sie in eine Schüssel.'),
      draft('Slice the tomato.', 'Salat für zwei'),
    ]
  ) {
    const configured = setup({
      providerToolRounds: [
        first,
        draft('Slice the tomato and place it in a bowl.'),
      ],
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'en',
      message: 'Erstelle ein neues Rezept.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'inventory_only',
    }));
    assertEquals(response.status, 200);
    const { result } = await response.json();
    assertEquals(result.proposals[0].steps, ['Slice the tomato and place it in a bowl.']);
    assertEquals(result.proposals[0].ingredients[0].inventoryLotId, 'lot-tomato');
    assertEquals(configured.calls.length, 2);
    assertEquals(configured.bookings.length, 1);
    assertEquals(configured.refunds, []);
  }
});

Deno.test('recipe tool contract requires concrete amounts and separates shopping from stock', async () => {
  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed']) {
    const configured = setup({
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Keine passende Idee.',
        suggestions: [],
      }),
    });
    await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Erstelle ein neues Rezept.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode,
    }));
    const tool = configured.calls[0].tools.find((entry) =>
      entry.function.name === 'propose_recipe'
    );
    assert(tool);
    assertObjectMatch(tool.function.parameters, {
      properties: {
        ingredients: {
          items: {
            properties: {
              quantity: { type: 'number', exclusiveMinimum: 0 },
              unit: { type: 'string', minLength: 1, maxLength: 20 },
              name: recipeShoppingMode === 'inventory_only'
                ? { enum: ['Tomate'] }
                : { type: 'string' },
            },
            required: ['name', 'quantity', 'unit', 'confidence'],
          },
        },
      },
    });
    const fields = ['ingredients', 'servings', 'steps', 'title'];
    const parameters = tool.function.parameters;
    assertEquals(JSON.stringify(parameters).includes('inventoryLotId'), false);
    if (recipeShoppingMode === 'shopping_allowed') {
      assertEquals(JSON.stringify(parameters).includes('Tomate'), false);
    }
    assertEquals(Object.keys(parameters.properties as object).sort(), fields);
    assertEquals([...(parameters.required as string[])].sort(), fields);
    assertObjectMatch(parameters, {
      additionalProperties: false,
      properties: {
        title: { type: 'string', minLength: 1, maxLength: 160 },
        steps: {
          type: 'array',
          minItems: 1,
          maxItems: 40,
          items: { type: 'string', minLength: 1, maxLength: 2000 },
        },
      },
    });
    for (const call of configured.calls) {
      assertEquals(call.tools.map((entry) => entry.function.name), ['propose_recipe']);
      assertEquals(call.parallelToolCalls, false);
    }
  }
});

Deno.test('free recipe text cannot create a stock claim or shopping position', async () => {
  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
    const args = {
      servings: 1,
      title: 'Langsam geschmorte Tomaten',
      ingredients: [{
        name: 'Tomate',
        quantity: 1,
        unit: 'piece',
        confidence: 'high',
        inventoryLotId: 'lot-tomato',
      }],
      steps: ['Tomaten ohne Öl im eigenen Saft schmoren.'],
    };
    const valid = setup({
      providerToolCalls: [{
        id: 'generated-title',
        name: 'propose_recipe',
        arguments: JSON.stringify(args),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Der Entwurf ist bereit.',
        suggestions: [],
      }),
    });
    const validResponse = await valid.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Schlage ein Tomatengericht vor.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode,
    }));
    const validBody = await validResponse.json();

    assertEquals(validResponse.status, 200);
    const proposal = validBody.result.proposals[0];
    assertEquals(proposal.title, args.title);
    assertEquals(proposal.steps, args.steps);
    assertEquals(proposal.ingredients.length, 1);
    assertEquals(proposal.ingredients[0].name, 'Tomate');
    assertEquals(validBody.result.proposals.length, 1);
    assertEquals(valid.bookings.length, 1);
    assertEquals(valid.refunds, []);
  }
});

Deno.test('keeps German and English egg recipe wording and structured ingredients', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    recipes: [],
    householdRecipes: [],
    inventory: {
      ...CONTEXT.inventory,
      lots: [
        {
          lotId: 'lot-eggs',
          productId: 'product-eggs',
          normalizedName: 'Eier',
          quantity: 6,
          unit: 'piece',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
        {
          lotId: 'lot-butter',
          productId: 'product-butter',
          normalizedName: 'Butter',
          quantity: 250,
          unit: 'g',
          bestBefore: null,
          useBy: null,
          storage: 'fridge',
        },
      ],
    },
  };
  const testCases = [
    {
      language: 'de',
      ingredients: [
        {
          name: 'Eier',
          quantity: 2,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-eggs',
        },
        {
          name: 'Butter',
          quantity: 30,
          unit: 'g',
          confidence: 'high',
          inventoryLotId: 'lot-butter',
        },
      ],
      title: 'Rührei mit Butter',
      step:
        'Rühre Eier in die geschmolzene Butter ein und gare, bis die Eier gerade gestockt sind.',
      message: 'Ich möchte Rührei mit Eiern und Butter.',
      recipeShoppingMode: 'inventory_only',
    },
    {
      language: 'de',
      ingredients: [
        {
          name: 'Eier',
          quantity: 2,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-eggs',
        },
      ],
      title: 'Rührei',
      step: 'Rühre Eier in der Pfanne ein und gare, bis die Eier gerade gestockt sind.',
      message: 'Ich möchte Rührei mit Eiern.',
      recipeShoppingMode: 'shopping_allowed',
    },
    {
      language: 'en',
      ingredients: [
        {
          name: 'Eggs',
          quantity: 2,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-eggs',
        },
        {
          name: 'Butter',
          quantity: 30,
          unit: 'g',
          confidence: 'high',
          inventoryLotId: 'lot-butter',
        },
      ],
      title: 'Scrambled eggs with Butter',
      step: 'Stir Eggs into melted Butter and cook until the eggs are just set.',
      message: 'Make scrambled eggs with Eggs and Butter.',
      recipeShoppingMode: 'shopping_allowed',
    },
    {
      language: 'en',
      ingredients: [
        {
          name: 'Eggs',
          quantity: 2,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-eggs',
        },
      ],
      title: 'Scrambled eggs',
      step: 'Stir Eggs in the pan and cook until the eggs are just set.',
      message: 'Make scrambled eggs with Eggs.',
      recipeShoppingMode: 'inventory_only',
    },
  ] as const;

  for (const [index, testCase] of testCases.entries()) {
    const steps = testCase.ingredients.some(({ name }) => name === 'Butter')
      ? [
        testCase.language === 'de' ? 'Schmilz Butter in der Pfanne.' : 'Melt Butter in a pan.',
        testCase.step,
      ]
      : [testCase.step];
    const configured = setup({
      context: {
        ...context,
        inventory: {
          ...context.inventory,
          lots: context.inventory.lots.map((lot) => ({
            ...lot,
            normalizedName: testCase.language === 'en'
              ? lot.lotId === 'lot-eggs' ? 'Eggs' : 'Butter'
              : lot.lotId === 'lot-eggs'
              ? 'Eier'
              : 'Butter',
          })),
        },
      },
      providerToolCalls: [{
        id: `egg-recipe-${index}`,
        name: 'propose_recipe',
        arguments: JSON.stringify({
          servings: 1,
          title: testCase.title,
          ingredients: testCase.ingredients,
          steps,
        }),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: testCase.language === 'de' ? 'Der Entwurf ist bereit.' : 'The draft is ready.',
        suggestions: [],
        language: testCase.language,
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: testCase.language,
      message: testCase.message,
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: testCase.recipeShoppingMode,
    }));
    assertEquals(response.status, 200, testCase.language);
    const body = await response.json();
    const proposal = body.result.proposals[0];
    assertEquals(proposal.steps, steps);
    assertEquals(proposal.title, testCase.title, testCase.language);
    assertEquals(proposal.ingredients.length, testCase.ingredients.length, testCase.language);
  }
});

Deno.test('recipe rejection diagnostics expose bounded codes without recipe data', async () => {
  const marker = 'PRIVATE_RECIPE_DETAIL';
  const draft = {
    servings: 1,
    title: 'Gericht mit Tomate',
    ingredients: [{
      name: 'Tomate',
      quantity: 1,
      unit: 'piece',
      confidence: 'high',
      inventoryLotId: 'lot-tomato',
    }],
    steps: ['Gare Tomate vollständig durch.'],
  };
  const ingredient = draft.ingredients[0];
  const cases: Array<{
    args: unknown;
    reason: string;
  }> = [
    { args: { ...draft, notes: marker }, reason: 'recipe_arguments_invalid' },
    { args: { ...draft, title: '— (siehe) —' }, reason: 'recipe_arguments_invalid' },
    { args: { ...draft, title: '(see above)' }, reason: 'recipe_arguments_invalid' },
    { args: { ...draft, steps: [{ text: marker }] }, reason: 'recipe_steps_invalid' },
    {
      args: { ...draft, ingredients: [{ ...ingredient, quantity: null }] },
      reason: 'recipe_quantity_required',
    },
    {
      args: { ...draft, ingredients: [{ ...ingredient, unit: null }] },
      reason: 'recipe_unit_required',
    },
    {
      args: { ...draft, ingredients: [{ ...ingredient, inventoryLotId: marker }] },
      reason: 'invalid_inventory_reference',
    },
    { args: null, reason: 'invalid_arguments' },
    { args: undefined, reason: 'recipe_tool_not_called' },
  ];
  const originalWarn = console.warn;
  const logs: string[] = [];
  console.warn = (...values: unknown[]) => {
    logs.push(values.map(String).join(' '));
  };
  try {
    for (const entry of cases) {
      logs.length = 0;
      const configured = setup({
        ...(entry.args === undefined ? {} : {
          providerToolCalls: [{
            id: 'recipe-call',
            name: 'propose_recipe',
            arguments: JSON.stringify(entry.args),
          }],
        }),
        providerContent: JSON.stringify({
          kind: 'assistant_reply.v1',
          text: 'Verwende stattdessen Eier.',
          suggestions: [],
        }),
      });
      const response = await configured.handler(request({
        skill: 'fam-assistant',
        householdId: 'household-1',
        message: 'Was kann ich kochen?',
        history: [],
        includeHouseholdContext: true,
        recipeShoppingMode: 'shopping_allowed',
      }));
      assertEquals(response.status, 502);
      assertEquals(await response.json(), { error: 'invalid_recipe_proposal' });
      assertEquals(configured.refunds.length, 1);
      assertEquals(logs.filter((line) => line.includes('recipe_proposal_rejected')), [
        JSON.stringify({
          event: 'recipe_proposal_rejected',
          requestId: 'request-1',
          attempt: 1,
          code: entry.reason,
        }),
      ]);
      assertEquals(logs.join('\n').includes(marker), false);
      if (entry.args !== undefined) {
        assertEquals(configured.calls[1].toolResults, [JSON.stringify({
          error: entry.reason,
        })]);
      }
    }
  } finally {
    console.warn = originalWarn;
  }
});

Deno.test('oversized recipe tool calls are rejected with a bounded diagnostic', async () => {
  const marker = 'OVERSIZED_PRIVATE_RECIPE';
  const logs: string[] = [];
  const originalWarn = console.warn;
  console.warn = (...values: unknown[]) => {
    logs.push(values.map(String).join(' '));
  };
  try {
    const configured = setup({
      providerToolCalls: [{
        id: 'oversized-recipe',
        name: 'propose_recipe',
        arguments: JSON.stringify({ title: `${marker}${'x'.repeat(16_500)}` }),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Der Entwurf ist bereit.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Koche etwas.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'shopping_allowed',
    }));

    assertEquals(response.status, 502);
    assertEquals(await response.json(), { error: 'invalid_recipe_proposal' });
    assertEquals(configured.calls[1]?.toolResults, [
      JSON.stringify({ error: 'arguments_too_large' }),
    ]);
    assertEquals(configured.calls[1]?.transcript.includes(marker), false);
    assertEquals(configured.refunds.length, 1);
  } finally {
    console.warn = originalWarn;
  }
  assertEquals(
    logs.filter((line) => line.includes('recipe_proposal_rejected')),
    [JSON.stringify({
      event: 'recipe_proposal_rejected',
      requestId: 'request-1',
      attempt: 1,
      code: 'arguments_too_large',
    })],
  );
});

Deno.test('cooking choice is required before any credit or provider request', async () => {
  for (
    const focus of [{ focusedInventoryLotIds: ['lot-tomato'] }, { inventoryFocus: 'soon_to_use' }]
  ) {
    const configured = setup();
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Koche etwas.',
      history: [],
      includeHouseholdContext: true,
      ...focus,
    }));
    assertEquals(response.status, 422);
    assertEquals((await response.json()).error, 'recipe_shopping_choice_required');
    assertEquals(configured.calls.length, 0);
    assertEquals(configured.bookings.length, 0);
  }
  for (
    const message of [
      ...AI_ASSISTANT_RECIPE_INTENT_CASES.filter(({ requiresRecipeChoice }) => requiresRecipeChoice)
        .map(({ message }) => message),
      'Bitte schlage ein Rezept mit Brokkoli vor.',
      'Was koche ich aus Brokkoli?',
      'Was mache ich mit Brokkoli?',
      'Gericht mit Brokkoli',
      'Hast du eine Abendessen-Idee?',
      'Hast du eine Mittagessen-Idee?',
      'Nenne eine einfache Idee fürs Abendessen.',
      'Was gibt es heute zu essen?',
      'Was könntest du aus Brokkoli zubereiten?',
      'Erstelle ein Tomatenrezept.',
      'Was können wir kochen?',
      'Schlage eine schnelle Eierpfanne mit 2 Eiern und 30 g Gouda vor.',
      'Schlage eine Brokkoli-Ei-Frittata mit 150 g Brokkoli, 2 Eiern und 150 g Blattspinat vor. Zeige den fehlenden Einkauf genau.',
      'Empfiehl mir eine Eierpfanne mit Spinat.',
      'Schlage eine schnelle Eierpfanne mit 2 Eiern, 30 g Gouda und 75 g Blattspinat vor.',
      'Schlage eine Tomatensuppe vor.',
      'Schlage einen Kartoffelauflauf vor.',
      'Schlage einen Kartoffelsalat vor.',
    ]
  ) {
    const freeTextRecipe = setup();
    const response = await freeTextRecipe.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message,
      history: [],
      includeHouseholdContext: true,
    }));
    assertEquals(response.status, 422);
    assertEquals((await response.json()).error, 'recipe_shopping_choice_required');
    assertEquals(freeTextRecipe.calls.length, 0);
    assertEquals(freeTextRecipe.bookings.length, 0);
  }
});

Deno.test('gateway matches shared app recipe-intent examples', async () => {
  for (const { message, requiresRecipeChoice } of AI_ASSISTANT_RECIPE_INTENT_CASES) {
    const configured = setup({
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Ich helfe gern.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message,
      history: [],
      includeHouseholdContext: true,
    }));

    assertEquals(response.status, requiresRecipeChoice ? 422 : 200, message);
    assertEquals(
      (await response.json()).error,
      requiresRecipeChoice ? 'recipe_shopping_choice_required' : undefined,
    );
    assertEquals(configured.calls.length, requiresRecipeChoice ? 0 : 1);
    assertEquals(configured.bookings.length, requiresRecipeChoice ? 0 : 1);
  }
});

Deno.test('an open recipe cannot satisfy a new recipe request with title prose', async () => {
  const openRecipe = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'open-casserole',
    title: 'Kartoffelauflauf',
    source: 'household' as const,
  };
  const cases = [
    { language: 'de', message: 'Ich möchte Rührei.' },
    { language: 'en', message: 'I would like scrambled eggs.' },
    { language: 'de', message: AI_ASSISTANT_OPEN_RECIPE_VARIANT_MESSAGES.de },
    { language: 'en', message: AI_ASSISTANT_OPEN_RECIPE_VARIANT_MESSAGES.en },
  ] as const;
  for (const { language, message } of cases) {
    const payload = {
      skill: 'fam-assistant',
      householdId: 'household-1',
      language,
      message,
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: openRecipe.recipeId },
    };
    const withoutChoice = setup();
    const choiceRequired = await withoutChoice.handler(request(payload));
    assertEquals(choiceRequired.status, 422, message);
    assertEquals(await choiceRequired.json(), { error: 'recipe_shopping_choice_required' });
    assertEquals(withoutChoice.calls.length, 0, message);
    assertEquals(withoutChoice.bookings.length, 0, message);

    for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
      const configured = setup({
        context: { ...CONTEXT, recipes: [], householdRecipes: [openRecipe] },
        providerContent: JSON.stringify({
          kind: 'assistant_reply.v1',
          language,
          text: language === 'de'
            ? 'Der Kartoffelauflauf ist bereit.'
            : 'The Kartoffelauflauf is ready.',
          suggestions: [],
        }),
      });
      const response = await configured.handler(request({ ...payload, recipeShoppingMode }));

      assertEquals(response.status, recipeShoppingMode === 'inventory_only' ? 422 : 502);
      assertEquals(
        await response.json(),
        {
          error: recipeShoppingMode === 'inventory_only'
            ? 'inventory_recipe_unavailable'
            : 'invalid_recipe_proposal',
        },
      );
      assertEquals(configured.bookings.length, 1);
      assertEquals(configured.refunds.length, 1);
    }
  }
});

Deno.test('an ingredient search cannot return an unrelated open recipe', async () => {
  const openRecipe = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'open-tomato-pan',
    title: 'Tomatenpfanne',
    source: 'household' as const,
  };
  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
    const configured = setup({
      context: { ...CONTEXT, recipes: [], householdRecipes: [openRecipe] },
      providerToolCalls: [{
        id: 'broccoli-search',
        name: 'search_recipes',
        arguments: JSON.stringify({ query: 'Brokkoli' }),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        language: 'de',
        text: 'Die Tomatenpfanne ist bereit.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'de',
      message: 'Zeig mir ein Rezept mit Brokkoli.',
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: openRecipe.recipeId },
      recipeShoppingMode,
    }));

    assertEquals(response.status, recipeShoppingMode === 'inventory_only' ? 422 : 502);
    assertEquals(
      await response.json(),
      {
        error: recipeShoppingMode === 'inventory_only'
          ? 'inventory_recipe_unavailable'
          : 'invalid_recipe_proposal',
      },
    );
    assertEquals(configured.bookings.length, 1);
    assertEquals(configured.refunds.length, 1);
  }
});

Deno.test('an explicit saved recipe request keeps its page recipe after an unexpected draft call', async () => {
  const openRecipe = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'open-tomato-pan',
    title: 'Tomatenpfanne',
    source: 'household' as const,
  };
  const unexpectedDrafts = [
    JSON.stringify({
      servings: 1,
      title: 'Roasted tomato',
      ingredients: [{
        name: 'Tomate',
        quantity: 1,
        unit: 'piece',
        confidence: 'high',
        inventoryLotId: 'lot-tomato',
      }],
      steps: ['Roast the tomato until tender.'],
    }),
    'null',
  ];
  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
    for (const draftArguments of unexpectedDrafts) {
      const configured = setup({
        context: { ...CONTEXT, recipes: [], householdRecipes: [openRecipe] },
        providerToolRounds: [
          [{ id: 'unexpected-draft', name: 'propose_recipe', arguments: draftArguments }],
          [{ id: 'another-invalid-draft', name: 'propose_recipe', arguments: 'null' }],
        ],
        providerContent: JSON.stringify({
          kind: 'assistant_reply.v1',
          language: 'en',
          text: 'The draft is ready.',
          suggestions: [],
        }),
      });
      const response = await configured.handler(request({
        skill: 'fam-assistant',
        householdId: 'household-1',
        language: 'en',
        message: 'Show me this recipe.',
        history: [],
        includeHouseholdContext: true,
        pageContext: { kind: 'recipe', recipeId: openRecipe.recipeId },
        recipeShoppingMode,
      }));
      const body = await response.json();

      assertEquals(response.status, 200);
      assertEquals(body.result.kind, 'assistant_reply.v1');
      assertEquals(body.result.recipeReferences[0].recipeId, openRecipe.recipeId);
      assertEquals(body.result.proposals, []);
      assertEquals(configured.calls.length, draftArguments === 'null' ? 1 : 2);
      assertEquals(configured.bookings.length, 1);
      assertEquals(configured.refunds, []);
    }
  }
});

Deno.test('a rejected draft cannot make an incomplete saved page recipe available', async () => {
  const recipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
  };
  const incompleteRecipes = [
    { ...recipe, ingredients: [] },
    { ...recipe, ingredientDataComplete: false },
    { ...recipe, ingredients: Array(61).fill(recipe.ingredients[0]!) },
  ];

  for (const incompleteRecipe of incompleteRecipes) {
    const configured = setup({
      context: { ...CONTEXT, recipes: [], householdRecipes: [incompleteRecipe] },
      providerToolCalls: [{ id: 'invalid-draft', name: 'propose_recipe', arguments: 'null' }],
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'en',
      message: 'Show me this recipe.',
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: recipe.recipeId },
      recipeShoppingMode: 'shopping_allowed',
    }));

    const body = await response.json();
    assertEquals(response.status, 422);
    assert(
      body.error === 'inventory_recipe_unavailable' ||
        body.error === 'recipe_ingredients_unavailable',
    );
    assertEquals(configured.calls.length, 0);
    assertEquals(configured.bookings.length, 0);
    assertEquals(configured.refunds.length, 0);
  }
});

Deno.test('an incomplete open recipe does not block unrelated assistant requests', async () => {
  const recipe = {
    ...CONTEXT.recipes[0]!,
    source: 'household' as const,
  };
  const incompleteRecipes = [
    { ...recipe, ingredients: [] },
    { ...recipe, ingredients: Array(61).fill(recipe.ingredients[0]!) },
  ];
  const validDraft = {
    servings: 1,
    title: 'Roasted tomato',
    ingredients: [{
      name: 'Tomate',
      quantity: 1,
      unit: 'piece',
      confidence: 'high',
      inventoryLotId: 'lot-tomato',
    }],
    steps: ['Roast the tomato until tender.'],
  };

  for (const incompleteRecipe of incompleteRecipes) {
    for (const message of ['Create a recipe.', 'How many tomatoes are in the pantry?']) {
      const configured = setup({
        context: { ...CONTEXT, recipes: [], householdRecipes: [incompleteRecipe] },
        providerToolCalls: [{
          id: 'draft-call',
          name: 'propose_recipe',
          arguments: JSON.stringify(validDraft),
        }],
      });
      const response = await configured.handler(request({
        skill: 'fam-assistant',
        householdId: 'household-1',
        language: 'en',
        message,
        history: [],
        includeHouseholdContext: true,
        pageContext: { kind: 'recipe', recipeId: recipe.recipeId },
        ...(message === 'Create a recipe.' ? { recipeShoppingMode: 'inventory_only' } : {}),
      }));

      assertEquals(response.status, 200);
    }
  }
});

Deno.test('rejects short unverified recipe prose after an explicit recipe request', async () => {
  const configured = setup({
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Whisk two eggs, then fry them in a pan.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Frittata for breakfast, please.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));

  assertEquals(response.status, 502);
  assertEquals(await response.json(), { error: 'invalid_recipe_proposal' });
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.refunds.length, 1);
});

Deno.test('checks the named saved recipe instead of a different open recipe', async () => {
  const casserole = {
    ...CONTEXT.recipes[0]!,
    title: 'Tomaten-Auflauf',
    source: 'household' as const,
  };
  const frittata = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'saved-frittata',
    title: 'Spinat-Frittata',
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Ei', quantity: 2, unit: 'piece' }],
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [casserole, frittata],
      inventory: {
        ...CONTEXT.inventory,
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          normalizedName: 'Ei',
          quantity: 4,
          unit: 'piece',
        }],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'The recipe is ready.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Do I have everything for the frittata?',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: casserole.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(
    body.result.recipeReferences.map((recipe: { recipeId: string }) => recipe.recipeId),
    [
      frittata.recipeId,
    ],
  );
  assertEquals(body.result.recipeReferences[0].inventory[0].status, 'sufficient');
  assertEquals(configured.refunds, []);
});

Deno.test('saved recipe dates follow matching unlinked lots and exclude conflicting products', async () => {
  const recipe = { ...CONTEXT.recipes[0]!, source: 'household' as const };
  const lot = { ...CONTEXT.inventory.lots[0]!, productId: null, bestBefore: '2026-09-04' };
  for (const conflict of [false, true]) {
    const configured = setup({
      context: {
        ...CONTEXT,
        recipes: [],
        householdRecipes: [recipe],
        inventory: {
          ...CONTEXT.inventory,
          fetchedAt: '2026-09-10T10:00:00.000Z',
          lots: [lot, {
            ...lot,
            lotId: 'other',
            productId: conflict ? 'other-product' : null,
            bestBefore: '2026-09-01',
          }],
        },
      },
    });
    const response = await configured.handler(request({
      ...ASSISTANT_RECIPE_REQUEST,
      message: 'Habe ich alles für dieses Rezept im Vorrat?',
      pageContext: { kind: 'recipe', recipeId: recipe.recipeId },
    }));
    assertEquals(response.status, 200);
    const item = (await response.json()).result.recipeReferences[0].inventory[0];
    assertEquals(item.status, conflict ? 'unknown' : 'sufficient');
    assertEquals(item.pastBestBeforeDate, conflict ? undefined : '2026-09-01');
  }
});

Deno.test('keeps past-date stock visible when checking a saved recipe', async () => {
  const frittata = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'saved-expired-egg-frittata',
    title: 'Gemüse-Frittata',
    source: 'household' as const,
    ingredients: [{ productId: null, normalizedName: 'Eier', quantity: 2, unit: 'piece' }],
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [frittata],
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-past-date-eggs',
          normalizedName: 'Eier',
          quantity: 4,
          unit: 'piece',
          bestBefore: '2026-12-01',
        }],
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      language: 'de',
      text: 'Der Vorrat für die Frittata ist geprüft.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'de',
    message: 'Habe ich alles für die Frittata im Vorrat?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences[0].recipeId, frittata.recipeId);
  assertEquals(body.result.recipeReferences[0].inventory[0].availableQuantity, 4);
  assertEquals(body.result.recipeReferences[0].inventory[0].missingQuantity, 0);
  assertEquals(body.result.recipeReferences[0].inventory[0].status, 'sufficient');
  assertEquals(
    body.result.recipeReferences[0].inventory[0].pastBestBeforeDate,
    '2026-12-01',
  );
  assertEquals(configured.refunds, []);
});

Deno.test('does not count expired use-by or unclassified dates for a saved recipe', async () => {
  for (
    const dateFields of [
      { bestBefore: null, useBy: '2026-12-01', expiryDate: '2026-12-01' },
      { bestBefore: null, useBy: null, expiryDate: '2026-12-01' },
    ]
  ) {
    const frittata = {
      ...CONTEXT.recipes[0]!,
      recipeId: 'saved-expired-date-frittata',
      title: 'Gemüse-Frittata',
      source: 'household' as const,
      ingredients: [{ productId: null, normalizedName: 'Ei', quantity: 2, unit: 'piece' }],
    };
    const configured = setup({
      context: {
        ...CONTEXT,
        recipes: [],
        householdRecipes: [frittata],
        inventory: {
          ...CONTEXT.inventory,
          fetchedAt: '2026-12-14T10:00:00.000Z',
          lots: [{
            ...CONTEXT.inventory.lots[0]!,
            lotId: 'lot-past-date-egg',
            normalizedName: 'Ei',
            quantity: 4,
            unit: 'piece',
            ...dateFields,
          }],
        },
      },
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        language: 'en',
        text: 'The recipe stock is unclear.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'en',
      message: 'Do I have everything for this recipe?',
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: frittata.recipeId },
      recipeShoppingMode: 'inventory_only',
    }));
    const body = await response.json();

    assertEquals(response.status, 200);
    assertEquals(body.result.recipeReferences[0].inventory[0].status, 'unknown');
    assertEquals(body.result.recipeReferences[0].inventory[0].missingQuantity, null);
    assertEquals(body.result.recipeReferences[0].inventory[0].pastBestBeforeDate, undefined);
  }
});

Deno.test('checks a named Quiche Lorraine after the user selects a recipe shopping mode', async () => {
  const quiche = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'saved-quiche-lorraine',
    title: 'Quiche Lorraine',
    source: 'household' as const,
  };
  const configured = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [quiche] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Die Quiche Lorraine ist im Vorrat geprüft.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Habe ich alles für die Quiche Lorraine im Vorrat?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences[0].recipeId, quiche.recipeId);
  assertEquals(configured.getContextCalls()[0]?.householdRecipeSelection, {
    mode: 'title',
    title: 'Quiche Lorraine',
  });
  assertEquals(configured.bookings.length, 1);
  assertEquals(configured.calls.length, 1);
});

Deno.test('rejects unsafe and missing named recipe titles before provider calls or booking', async () => {
  const unsafe = setup();
  const unsafeResponse = await unsafe.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Do I have everything for the frittata_%?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  assertEquals(unsafeResponse.status, 422);
  assertEquals(await unsafeResponse.json(), { error: 'recipe_name_invalid' });
  assertEquals(unsafe.getContextCalls(), []);
  assertEquals(unsafe.calls, []);
  assertEquals(unsafe.bookings, []);

  const missing = setup({ context: { ...CONTEXT, recipes: [], householdRecipes: [] } });
  const missingResponse = await missing.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Habe ich alles für die Quiche Lorraine im Vorrat?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  assertEquals(missingResponse.status, 422);
  assertEquals(await missingResponse.json(), { error: 'recipe_not_found' });
  assertEquals(missing.calls, []);
  assertEquals(missing.bookings, []);

  const missingType = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [{
        ...CONTEXT.recipes[0]!,
        title: 'Kartoffelauflauf',
        source: 'household' as const,
      }],
    },
  });
  const missingTypeResponse = await missingType.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Do I have everything for the frittata?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  assertEquals(missingTypeResponse.status, 422);
  assertEquals(await missingTypeResponse.json(), { error: 'recipe_not_found' });
  assertEquals(missingType.calls, []);
  assertEquals(missingType.bookings, []);
});

Deno.test('limits named titles and types to the open recipe without household context', async () => {
  const casserole = {
    ...CONTEXT.recipes[0]!,
    title: 'Kartoffelauflauf',
    source: 'household' as const,
  };
  const frittata = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'saved-frittata',
    title: 'Spinat-Frittata',
    source: 'household' as const,
  };
  const quiche = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'saved-quiche',
    title: 'Quiche Lorraine',
    source: 'household' as const,
  };
  const cases = [
    {
      message: 'Do I have everything for the Quiche Lorraine?',
      pageContext: { kind: 'recipe', recipeId: casserole.recipeId } as const,
    },
    {
      message: 'Do I have everything for the frittata?',
      pageContext: { kind: 'recipe', recipeId: casserole.recipeId } as const,
    },
    {
      message: 'Do I have everything for the frittata?',
      pageContext: { kind: 'meal_plan', weekStartDate: '2026-09-01' } as const,
    },
    {
      message: 'Do I have everything for the frittata?',
      pageContext: undefined,
    },
  ];
  for (const testCase of cases) {
    const configured = setup({
      context: {
        ...CONTEXT,
        recipes: [],
        householdRecipes: [casserole, frittata, quiche],
      },
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: testCase.message,
      history: [],
      includeHouseholdContext: false,
      ...(testCase.pageContext ? { pageContext: testCase.pageContext } : {}),
      recipeShoppingMode: 'inventory_only',
    }));

    assertEquals(response.status, 422);
    assertEquals(await response.json(), { error: 'recipe_not_found' });
    assertEquals(configured.calls, []);
    assertEquals(configured.bookings, []);
    if (configured.getContextCalls().length > 0) {
      assertEquals(configured.getContextCalls()[0]?.selectedRecipeForStockCheck, false);
    }
  }

  const openFrittata = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [frittata, casserole, quiche],
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'I checked the open frittata.',
      suggestions: [],
    }),
  });
  const openResponse = await openFrittata.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Do I have everything for the frittata?',
    history: [],
    includeHouseholdContext: false,
    pageContext: { kind: 'recipe', recipeId: frittata.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals(openResponse.status, 200);
  assertEquals(
    (await openResponse.json()).result.recipeReferences[0].recipeId,
    frittata.recipeId,
  );
  assertEquals(openFrittata.getContextCalls()[0]?.selectedRecipeForStockCheck, false);
  assertEquals(openFrittata.calls.length, 1);
  assertEquals(openFrittata.bookings.length, 1);
});

Deno.test('does not load alternatives for a German named title without household context', async () => {
  const casserole = {
    ...CONTEXT.recipes[0]!,
    title: 'Kartoffelauflauf',
    source: 'household' as const,
  };
  const quiche = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'saved-quiche',
    title: 'Quiche Lorraine',
    source: 'household' as const,
  };
  const namedTitle = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [casserole, quiche] },
  });
  const namedTitleResponse = await namedTitle.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Habe ich alles für die Quiche Lorraine im Vorrat?',
    history: [],
    includeHouseholdContext: false,
    pageContext: { kind: 'recipe', recipeId: casserole.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals(namedTitleResponse.status, 422);
  assertEquals(await namedTitleResponse.json(), { error: 'recipe_not_found' });
  assertEquals(namedTitle.getContextCalls()[0]?.selectedRecipeForStockCheck, false);
  assertEquals(namedTitle.calls, []);
  assertEquals(namedTitle.bookings, []);

  const namedTitleWithWeekend = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [casserole, quiche] },
  });
  const namedTitleWithWeekendResponse = await namedTitleWithWeekend.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Habe ich alles für die Quiche Lorraine im Vorrat? Was machen wir dieses Wochenende?',
    history: [],
    includeHouseholdContext: false,
    pageContext: { kind: 'recipe', recipeId: casserole.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals(namedTitleWithWeekendResponse.status, 422);
  assertEquals(await namedTitleWithWeekendResponse.json(), { error: 'recipe_not_found' });
  assertEquals(
    namedTitleWithWeekend.getContextCalls()[0]?.selectedRecipeForStockCheck,
    false,
  );
  assertEquals(namedTitleWithWeekend.calls, []);
  assertEquals(namedTitleWithWeekend.bookings, []);

  const explicitPage = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [casserole, quiche] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der geöffnete Auflauf wurde geprüft.',
      suggestions: [],
    }),
  });
  const explicitPageResponse = await explicitPage.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Habe ich alles für diesen Auflauf im Vorrat?',
    history: [],
    includeHouseholdContext: false,
    pageContext: { kind: 'recipe', recipeId: casserole.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals(explicitPageResponse.status, 200);
  assertEquals(
    (await explicitPageResponse.json()).result.recipeReferences[0].recipeId,
    casserole.recipeId,
  );
  assertEquals(explicitPage.getContextCalls()[0]?.selectedRecipeForStockCheck, true);
  assertEquals(explicitPage.bookings.length, 1);
});

Deno.test('does not confirm the open recipe when a requested recipe is unavailable', async () => {
  const casserole = {
    ...CONTEXT.recipes[0]!,
    title: 'Kartoffelauflauf',
    source: 'household' as const,
  };
  const configured = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [casserole] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'The recipe is ready.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Do I have everything for the frittata?',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: casserole.recipeId },
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals(response.status, 422);
  assertEquals(await response.json(), { error: 'recipe_not_found' });
  assertEquals(configured.calls, []);
  assertEquals(configured.bookings, []);
  assertEquals(configured.refunds, []);
});

Deno.test('requires a shopping choice for named recipe stock checks without page context', async () => {
  for (
    const message of [
      'Do I have everything for the frittata?',
      'Habe ich alles für die Quiche Lorraine?',
    ]
  ) {
    const configured = setup();
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message,
      history: [],
      includeHouseholdContext: true,
    }));

    assertEquals(response.status, 422, message);
    assertEquals(await response.json(), { error: 'recipe_shopping_choice_required' }, message);
    assertEquals(configured.calls, [], message);
    assertEquals(configured.bookings, [], message);
    assertEquals(configured.getContextCalls(), [], message);
  }
});

Deno.test('does not resolve a recipe type from a truncated household recipe list', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [{
        ...CONTEXT.recipes[0]!,
        title: 'Spinat-Frittata',
        source: 'household' as const,
      }],
      householdRecipesTruncated: true,
    },
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Do I have everything for the frittata?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));

  assertEquals(response.status, 422);
  assertEquals(await response.json(), { error: 'recipe_lookup_incomplete' });
  assertEquals(configured.calls, []);
  assertEquals(configured.bookings, []);
});

Deno.test('resolves a saved recipe title that contains an ampersand', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    recipeId: 'saved-mac-cheese',
    title: 'Mac & Cheese',
    source: 'household' as const,
  };
  const configured = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [savedRecipe] },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'The saved recipe is checked below.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Do I have everything for Mac & Cheese?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.recipeReferences[0].recipeId, savedRecipe.recipeId);
  assertEquals(configured.refunds, []);
});

Deno.test('answers direct inventory from server context when food rules are active', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          normalizedName: 'Milk',
          quantity: 2,
          unit: 'package',
        }],
      },
      foodRules: {
        allergies: [],
        intolerances: [],
        avoidFoods: [],
        customAllergies: ['private test allergy'],
        updatedAt: '2026-09-01T10:00:00.000Z',
      },
    },
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'There is no milk listed.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Is there milk in stock?',
    history: [],
    includeHouseholdContext: true,
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertStringIncludes(body.result.text, 'Milk: 2 package');
  assertEquals(body.result.toolTrace, []);
  assertEquals(configured.refunds, []);
});

Deno.test('answers explicit whole-milk stock questions from context without a provider call', async () => {
  for (const message of ['Is there milk in stock?', 'Haben wir Milch im Vorrat?']) {
    const configured = setup({
      context: {
        ...CONTEXT,
        inventory: {
          ...CONTEXT.inventory,
          fetchedAt: '2026-12-13T10:00:00.000Z',
          scope: 'household',
          truncated: false,
          omittedCount: 0,
          lots: [{
            ...CONTEXT.inventory.lots[0]!,
            lotId: 'lot-whole-milk',
            productId: 'product-whole-milk',
            normalizedName: 'Frische Vollmilch',
            quantity: 1,
            unit: 'l',
            bestBefore: '2026-12-01',
            useBy: null,
          }, {
            ...CONTEXT.inventory.lots[0]!,
            lotId: 'lot-oat-milk',
            productId: 'product-oat-milk',
            normalizedName: 'Hafermilch',
            quantity: 2,
            unit: 'l',
            bestBefore: null,
            useBy: null,
          }],
        },
        foodRules: {
          allergies: [],
          intolerances: [],
          avoidFoods: [],
          updatedAt: '2026-09-01T10:00:00.000Z',
        },
      },
      providerThrows: true,
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'de',
      message,
      history: [],
      includeHouseholdContext: true,
    }));
    const body = await response.json();

    assertEquals(response.status, 200, message);
    assertEquals(body.result.kind, 'assistant_reply.v1', message);
    assertEquals(body.result.language, 'de', message);
    assertStringIncludes(body.result.text, 'Frische Vollmilch: 1 l');
    assertStringIncludes(body.result.text, '2026-12-01');
    assertStringIncludes(body.result.text, 'nicht automatisch verdorben');
    assertEquals(body.result.text.includes('Hafermilch'), false, message);
    assertEquals(body.result.toolTrace, [], message);
    assertEquals(body.result.proposals, [], message);
    assertEquals(body.result.recipeReferences, [], message);
    assertEquals(configured.calls, [], message);
    assertEquals(configured.bookings.length, 1, message);
    assertEquals(configured.refunds, [], message);
    assertEquals(configured.getFoodRuleReads(), 2, message);
  }
});

Deno.test('matches direct milk questions to the requested food', async () => {
  for (
    const { language, message, name, expected } of [
      {
        language: 'en' as const,
        message: 'Do we still have milk in stock?',
        name: 'Milk',
        expected: true,
      },
      {
        language: 'de' as const,
        message: 'Haben wir Vollmilch im Vorrat?',
        name: 'Skimmed milk (UHT)',
        expected: false,
      },
      {
        language: 'en' as const,
        message: 'Is there milk in stock?',
        name: 'Fresh milk',
        expected: true,
      },
      {
        language: 'de' as const,
        message: 'Haben wir Milch im Vorrat?',
        name: 'Whole milk chocolate',
        expected: false,
      },
      {
        language: 'en' as const,
        message: 'Do we have skimmed milk in stock?',
        name: 'Fresh milk',
        expected: false,
      },
      {
        language: 'en' as const,
        message: 'Do we have oat milk in stock?',
        name: 'Hafermilch',
        expected: true,
      },
      {
        language: 'en' as const,
        message: 'Do we have almond milk in stock?',
        name: 'Almond milk chocolate',
        expected: false,
      },
      {
        language: 'en' as const,
        message: 'Do we have milk in stock?',
        name: 'Milk pudding',
        expected: false,
      },
      {
        language: 'en' as const,
        message: 'Do we have milk in stock?',
        name: 'Milk ice cream',
        expected: false,
      },
      {
        language: 'en' as const,
        message: 'Do we have milk in stock?',
        name: 'Milk biscuits',
        expected: false,
      },
      {
        language: 'en' as const,
        message: 'Do we have milk in stock?',
        name: 'Bio Vollmilch',
        expected: true,
      },
      {
        language: 'de' as const,
        message: 'Haben wir Hafermilch im Vorrat?',
        name: 'Oat milk',
        expected: true,
      },
      {
        language: 'de' as const,
        message: 'Haben wir Babymilch Stufe 1 im Vorrat?',
        name: 'Babymilch Stufe 1',
        expected: true,
      },
      {
        language: 'de' as const,
        message: 'Haben wir Babymilch Stufe 1 im Vorrat?',
        name: 'Babymilch Stufe 2',
        expected: false,
      },
      {
        language: 'en' as const,
        message: 'Do we have skimmed milk in stock?',
        name: 'Skimmed milk (UHT)',
        expected: true,
      },
    ]
  ) {
    const configured = setup({
      context: {
        ...CONTEXT,
        inventory: {
          ...CONTEXT.inventory,
          lots: [{
            ...CONTEXT.inventory.lots[0]!,
            lotId: `direct-${name}`,
            normalizedName: name,
            quantity: 1,
            unit: 'package',
          }],
        },
      },
      providerThrows: true,
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language,
      message,
      history: [],
      includeHouseholdContext: true,
    }));
    const body = await response.json();

    assertEquals(response.status, 200, message);
    assertEquals(body.result.text.includes(name), expected, message);
    assertEquals(configured.calls, [], message);
  }
});

Deno.test('asks for an item instead of denying stock for an unparsed question', async () => {
  const { handler, calls } = setup();
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'How much is left of the milk in our inventory?',
    history: [],
    includeHouseholdContext: true,
  }));
  assertEquals((await response.json()).result.text, 'Which item should I check in your inventory?');
  assertEquals(calls, []);
});

Deno.test('matches direct inventory queries to complete item names', async () => {
  for (
    const { message, name } of [
      { message: 'Haben wir Reis im Vorrat?', name: 'Joghurt' },
      { message: 'Do we have butter in stock?', name: 'Bananas' },
      { message: 'Haben wir Babymilch Stufe 1 im Vorrat?', name: 'Babymilch Stufe 2' },
    ]
  ) {
    const configured = setup({
      context: {
        ...CONTEXT,
        inventory: {
          ...CONTEXT.inventory,
          lots: [{
            ...CONTEXT.inventory.lots[0]!,
            lotId: `direct-${name}`,
            normalizedName: name,
            quantity: 1,
            unit: 'package',
          }],
        },
      },
      providerThrows: true,
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: message.startsWith('Haben') ? 'de' : 'en',
      message,
      history: [],
      includeHouseholdContext: true,
    }));
    const body = await response.json();

    assertEquals(response.status, 200, message);
    assertEquals(body.result.text.includes(name), false, message);
    assertEquals(configured.calls, [], message);
  }
});

Deno.test('does not match a nut milk to an explicit whole-milk question', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        scope: 'household',
        truncated: false,
        omittedCount: 0,
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-hazelnut-milk',
          normalizedName: 'Haselnussmilch ungesüßt',
          quantity: 1,
          unit: 'l',
          bestBefore: null,
          useBy: null,
        }],
      },
    },
    providerThrows: true,
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Haben wir Vollmilch im Vorrat?',
    history: [],
    includeHouseholdContext: true,
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(
    body.result.text,
    'Ich finde den oder die angefragten Artikel nicht im Haushaltsbestand.',
  );
  assertEquals(configured.calls, []);
});

Deno.test('reports an unknown past stock date without calling it a best-before date', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        fetchedAt: '2026-12-14T10:00:00.000Z',
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-whole-milk-unknown-date',
          normalizedName: 'Frische Vollmilch',
          quantity: 1,
          unit: 'l',
          bestBefore: null,
          useBy: null,
          expiryDate: '2026-12-01',
        }],
      },
    },
    providerThrows: true,
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'de',
    message: 'Haben wir Milch im Vorrat?',
    history: [],
    includeHouseholdContext: true,
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertStringIncludes(body.result.text, 'Frische Vollmilch: 1 l');
  assertStringIncludes(body.result.text, 'Die Datumsart ist nicht gespeichert');
  assertStringIncludes(body.result.text, '2026-12-01');
  assertEquals(body.result.text.includes('Mindesthaltbarkeitsdatum'), false);
  assertEquals(configured.calls, []);
});

Deno.test('marks an inventory list incomplete when omitted items are reported', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        scope: 'household',
        truncated: false,
        omittedCount: 2,
        lots: [{ ...CONTEXT.inventory.lots[0]!, normalizedName: 'Milk' }],
      },
      foodRules: {
        allergies: [],
        intolerances: [],
        avoidFoods: [],
        customAllergies: ['private test allergy'],
        updatedAt: '2026-09-01T10:00:00.000Z',
      },
    },
    providerToolCalls: [{ id: 'inventory-call', name: 'get_inventory', arguments: '{}' }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Milk is the only listed item.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'What is in stock?',
    history: [],
    includeHouseholdContext: true,
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertStringIncludes(body.result.text, 'The list is incomplete. More items may be in stock.');
});

Deno.test('general inventory questions do not require a recipe shopping choice', async () => {
  for (const message of AI_ASSISTANT_GENERAL_INVENTORY_QUESTIONS) {
    const configured = setup({
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'I checked the household inventory.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message,
      history: [],
      includeHouseholdContext: true,
    }));

    assertEquals(response.status, 200, message);
    assertEquals((await response.json()).error, undefined, message);
    assertEquals(configured.calls, [], message);
    assertEquals(configured.bookings.length, 1, message);
  }
});

Deno.test('requires the shopping choice for stock checks on a selected recipe page', async () => {
  for (const { message } of AI_ASSISTANT_RECIPE_STOCK_CHECK_CASES) {
    const configured = setup();
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message,
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
    }));

    assertEquals(response.status, 422, message);
    assertEquals(
      (await response.json()).error,
      'recipe_shopping_choice_required',
      `Unexpected response for: ${message}`,
    );
    assertEquals(configured.calls, []);
    assertEquals(configured.bookings, []);
  }
});

Deno.test('preserves thousandth precision in direct inventory answers', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-milk-thousandth',
          productId: 'product-milk',
          normalizedName: 'Milk',
          quantity: 0.001,
          unit: 'l',
        }],
      },
    },
    providerThrows: true,
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Is there milk in stock?',
    history: [],
    includeHouseholdContext: true,
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertStringIncludes(body.result.text, 'Milk: 0.001 l');
});

Deno.test('answers a combined direct stock question for each item separately', async () => {
  const milk = {
    ...CONTEXT.inventory.lots[0]!,
    lotId: 'lot-milk',
    normalizedName: 'Milk',
    quantity: 1,
    unit: 'l',
    bestBefore: null,
  };
  const eggs = {
    ...CONTEXT.inventory.lots[0]!,
    lotId: 'lot-eggs',
    normalizedName: 'Eggs',
    quantity: 6,
    unit: 'piece',
    bestBefore: null,
  };
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: { ...CONTEXT.inventory, lots: [milk, eggs] },
    },
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Do we have milk and eggs in stock?',
    history: [],
    includeHouseholdContext: true,
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertStringIncludes(body.result.text, 'Milk: 1 l');
  assertStringIncludes(body.result.text, 'Eggs: 6 piece');
  assertEquals(body.result.toolTrace, []);
  assertEquals(configured.calls, []);
  assertEquals(configured.bookings.length, 1);
});

Deno.test('keeps numeric flour types distinct in direct inventory answers', async () => {
  const configured = setup({
    context: {
      ...CONTEXT,
      inventory: {
        ...CONTEXT.inventory,
        truncated: false,
        omittedCount: 0,
        lots: [{
          ...CONTEXT.inventory.lots[0]!,
          lotId: 'lot-flour-type-1050',
          normalizedName: 'Mehl Type 1050',
          quantity: 1,
          unit: 'package',
        }],
      },
    },
    providerThrows: true,
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'de',
    message: 'Haben wir Mehl Type 405 im Vorrat?',
    history: [],
    includeHouseholdContext: true,
  }));
  const body = await response.json();

  assertEquals(response.status, 200);
  assertEquals(body.result.text.includes('1050'), false);
  assertEquals(body.result.text.includes('Mehl Type 405'), false);
  assertEquals(configured.calls, []);
});

Deno.test('answers a direct inventory question instead of rechecking a stale recipe page', async () => {
  const privateLabel = 'private test allergy';
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    title: 'Hackfleisch-Auflauf',
    source: 'household' as const,
  };
  const questions = [
    {
      message: AI_ASSISTANT_GENERAL_INVENTORY_QUESTIONS[0],
      language: 'en' as const,
      name: 'Chickpeas',
      inventoryNames: ['Chickpeas', 'Tomaten in Stücken', 'Pfirsiche in Saft'],
      unit: 'piece',
      expectedText:
        'The inventory lists: Chickpeas: 1 piece. The total may be higher because the inventory data is incomplete. This confirms stock only. It does not confirm whether the item meets your household food rules.',
    },
    {
      message: 'What is in stock?',
      language: 'en' as const,
      name: 'All pantry items',
      inventoryNames: ['Milk', 'Tomaten in Stücken', 'Pfirsiche in Saft'],
      unit: 'L',
      expectedText:
        'The inventory lists: Milk: 1 L; Tomaten in Stücken: 2 piece; Pfirsiche in Saft: 3 piece. The list is incomplete. More items may be in stock. This confirms stock only. It does not confirm whether the items meet your household food rules.',
    },
    {
      message: 'Was haben wir im Vorrat?',
      language: 'de' as const,
      name: 'All pantry items',
      inventoryNames: ['Kartoffelsalat', 'Tomaten in Stücken', 'Pfirsiche in Saft'],
      unit: 'package',
      expectedText:
        'Im Bestand steht: Kartoffelsalat: 1 Packung; Tomaten in Stücken: 2 Stück; Pfirsiche in Saft: 3 Stück. Die Liste ist unvollständig. Weitere Artikel können vorrätig sein. Das bestätigt nur den Bestand. Die Verträglichkeit nach den Lebensmittelregeln bleibt ungeprüft.',
    },
    {
      message: 'Do we have chickpeas?',
      language: 'en' as const,
      name: 'Chickpeas',
      inventoryNames: ['Chickpeas', 'Tomaten in Stücken', 'Pfirsiche in Saft'],
      unit: 'piece',
      expectedText:
        'The inventory lists: Chickpeas: 1 piece. The total may be higher because the inventory data is incomplete. This confirms stock only. It does not confirm whether the item meets your household food rules.',
    },
    {
      message: 'Haben wir Kichererbsen?',
      language: 'de' as const,
      name: 'Kichererbsen',
      inventoryNames: ['Kichererbsen', 'Tomaten in Stücken', 'Pfirsiche in Saft'],
      unit: 'piece',
      expectedText:
        'Im Bestand steht: Kichererbsen: 1 Stück. Der Gesamtbestand kann höher sein, weil die Bestandsdaten unvollständig sind. Das bestätigt nur den Bestand. Die Verträglichkeit nach den Lebensmittelregeln bleibt ungeprüft.',
    },
    {
      message: 'Do I have enough meal replacement shakes in stock?',
      language: 'en' as const,
      name: 'Meal replacement shakes',
      inventoryNames: ['Meal replacement shakes', 'Tomaten in Stücken', 'Pfirsiche in Saft'],
      unit: 'package',
      expectedText:
        'The inventory lists: Meal replacement shakes: 1 package. The total may be higher because the inventory data is incomplete. This confirms stock only. It does not confirm whether the item meets your household food rules.',
    },
    {
      message: 'Do we currently have light coconut milk in stock?',
      language: 'en' as const,
      name: 'light coconut milk',
      inventoryNames: [
        'Coconut milk with coconut extract',
        'Tomaten in Stücken',
        'Pfirsiche in Saft',
      ],
      expectedText:
        'The inventory data is incomplete. I cannot confirm that this item is out of stock.',
    },
    {
      message: 'Habe ich genug Kartoffelsalat im Vorrat?',
      language: 'de' as const,
      name: 'Kartoffelsalat',
      inventoryNames: ['Kartoffelsalat', 'Tomaten in Stücken', 'Pfirsiche in Saft'],
      unit: 'package',
      expectedText:
        'Im Bestand steht: Kartoffelsalat: 1 Packung. Der Gesamtbestand kann höher sein, weil die Bestandsdaten unvollständig sind. Das bestätigt nur den Bestand. Die Verträglichkeit nach den Lebensmittelregeln bleibt ungeprüft.',
    },
    {
      message: 'Is there milk in stock?',
      language: 'en' as const,
      name: 'milk',
      inventoryNames: ['Milk', 'Tomaten in Stücken', 'Pfirsiche in Saft'],
      unit: 'package',
      expectedText:
        'The inventory lists: Milk: 1 package. The total may be higher because the inventory data is incomplete. This confirms stock only. It does not confirm whether the item meets your household food rules.',
    },
    {
      message: 'Gibt es Milch im Vorrat?',
      language: 'de' as const,
      name: 'Milch',
      inventoryNames: ['Milch', 'Tomaten in Stücken', 'Pfirsiche in Saft'],
      unit: 'piece',
      expectedText:
        'Im Bestand steht: Milch: 1 Stück. Der Gesamtbestand kann höher sein, weil die Bestandsdaten unvollständig sind. Das bestätigt nur den Bestand. Die Verträglichkeit nach den Lebensmittelregeln bleibt ungeprüft.',
    },
    {
      message: 'How many eggs are in the pantry?',
      language: 'en' as const,
      name: 'Eggs',
      inventoryNames: ['Eggs', 'Tomaten in Stücken', 'Pfirsiche in Saft'],
      unit: 'package',
      expectedText:
        'The inventory lists: Eggs: 1 package. The total may be higher because the inventory data is incomplete. This confirms stock only. It does not confirm whether the item meets your household food rules.',
    },
    {
      message: 'Wie viele Eier haben wir im Vorrat?',
      language: 'en' as const,
      name: 'Eier',
      inventoryNames: ['Eier', 'Tomaten in Stücken', 'Pfirsiche in Saft'],
      unit: 'piece',
      expectedText:
        'The inventory lists: Eier: 1 piece. The total may be higher because the inventory data is incomplete. This confirms stock only. It does not confirm whether the item meets your household food rules.',
    },
    {
      message: 'Wie viele Eier sind im Vorrat?',
      language: 'en' as const,
      name: 'Eier',
      inventoryNames: ['Eier', 'Tomaten in Stücken', 'Pfirsiche in Saft'],
      unit: 'piece',
      expectedText:
        'The inventory lists: Eier: 1 piece. The total may be higher because the inventory data is incomplete. This confirms stock only. It does not confirm whether the item meets your household food rules.',
    },
  ];
  const providerTexts = [
    '99 pieces of chickpeas are available.',
    'Chickpeas are safe under your household allergy rules.',
  ];

  for (const question of questions) {
    for (const providerText of providerTexts) {
      const context: GatewayCookingContext = {
        ...CONTEXT,
        recipes: [],
        householdRecipes: [savedRecipe],
        inventory: {
          ...CONTEXT.inventory,
          lots: question.inventoryNames?.map((normalizedName, index) => ({
            lotId: `lot-${question.name.toLowerCase()}-${index}`,
            productId: null,
            normalizedName,
            quantity: index === 0 ? 1 : index + 1,
            unit: index === 0 ? question.unit ?? 'piece' : 'piece',
            bestBefore: null,
            useBy: null,
            storage: 'pantry',
          })) ?? [{
            lotId: `lot-${question.name.toLowerCase()}`,
            productId: null,
            normalizedName: question.name,
            quantity: 1,
            unit: 'piece',
            bestBefore: null,
            useBy: null,
            storage: 'pantry',
          }, {
            lotId: 'lot-tomato-pieces',
            productId: null,
            normalizedName: 'Tomaten in Stücken',
            quantity: 3,
            unit: 'piece',
            bestBefore: null,
            useBy: null,
            storage: 'pantry',
          }, {
            lotId: 'lot-peaches-juice',
            productId: null,
            normalizedName: 'Pfirsiche in Saft',
            quantity: 2,
            unit: 'package',
            bestBefore: null,
            useBy: null,
            storage: 'pantry',
          }],
          truncated: true,
          omittedCount: 1,
        },
        foodRules: {
          allergies: [],
          intolerances: [],
          avoidFoods: [],
          customAllergies: [privateLabel],
          updatedAt: '2026-09-01T10:00:00.000Z',
        },
      };
      const configured = setup({
        context,
        providerToolCalls: [{ id: 'inventory-call', name: 'get_inventory', arguments: '{}' }],
        providerContent: JSON.stringify({
          kind: 'assistant_reply.v1',
          text: providerText,
          suggestions: [],
        }),
      });
      const response = await configured.handler(request({
        skill: 'fam-assistant',
        householdId: 'household-1',
        message: question.message,
        history: [],
        includeHouseholdContext: true,
        pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
        recipeShoppingMode: 'inventory_only',
        language: question.language,
      }));

      assertEquals(response.status, 200, question.message);
      const body = await response.json();
      assertEquals(body.result.text, question.expectedText, `${question.message}: ${providerText}`);
      assertEquals(body.result.recipeReferences, []);
      assertEquals(body.result.toolTrace, []);
      assertEquals(configured.calls, []);
      assertEquals(configured.bookings.length, 1);
      assertEquals(configured.refunds, []);
      assertEquals(configured.getContextCalls()[0]?.selectedRecipeForStockCheck, false);
    }
  }
});

Deno.test('keeps a missing inventory match uncertain when the context is truncated', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    title: 'Hackfleisch-Auflauf',
    source: 'household' as const,
  };
  for (
    const question of [
      { message: 'Do we have lentils?', stockItem: 'Chickpeas' },
      { message: 'Do we have red kidney beans?', stockItem: 'White kidney beans' },
    ]
  ) {
    const configured = setup({
      context: {
        ...CONTEXT,
        recipes: [],
        householdRecipes: [savedRecipe],
        inventory: {
          ...CONTEXT.inventory,
          lots: [{
            lotId: 'lot-unrelated-stock',
            productId: null,
            normalizedName: question.stockItem,
            quantity: 1,
            unit: 'piece',
            bestBefore: null,
            useBy: null,
            storage: 'pantry',
          }],
          truncated: true,
          omittedCount: 1,
        },
        foodRules: {
          allergies: [],
          intolerances: [],
          avoidFoods: [],
          customAllergies: ['private test allergy'],
          updatedAt: '2026-09-01T10:00:00.000Z',
        },
      },
      providerToolCalls: [{ id: 'inventory-call', name: 'get_inventory', arguments: '{}' }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'The requested item is not listed.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: question.message,
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
      recipeShoppingMode: 'inventory_only',
      language: 'en',
    }));

    assertEquals(response.status, 200, question.message);
    const body = await response.json();
    assertEquals(
      body.result.text,
      'The inventory data is incomplete. I cannot confirm that this item is out of stock.',
      question.message,
    );
    assertEquals(body.result.recipeReferences, []);
    assertEquals(body.result.toolTrace, []);
    assertEquals(configured.calls, []);
    assertEquals(configured.getContextCalls()[0]?.selectedRecipeForStockCheck, false);
  }
});

Deno.test('does not attach a different open recipe to a named pantry item question', async () => {
  const savedRecipe = {
    ...CONTEXT.recipes[0]!,
    title: 'Hackfleisch-Auflauf',
    source: 'household' as const,
  };
  const questions = [
    { message: 'Haben wir noch Kartoffelsalat im Vorrat?', language: 'de' as const },
    { message: 'Habe ich genug Kartoffelsalat im Vorrat?', language: 'de' as const },
    { message: 'Do I have any casserole in stock?', language: 'en' as const },
    { message: 'Do I have meal replacement shakes in stock?', language: 'en' as const },
    { message: 'Do I have enough meal replacement shakes in stock?', language: 'en' as const },
    { message: 'Is there milk in stock?', language: 'en' as const },
    { message: 'How many eggs are in the pantry?', language: 'en' as const },
  ];
  for (const question of questions) {
    const configured = setup({
      context: {
        ...CONTEXT,
        recipes: [],
        householdRecipes: [savedRecipe],
        inventory: {
          ...CONTEXT.inventory,
          lots: [{
            lotId: 'lot-potato-salad',
            productId: null,
            normalizedName: 'Kartoffelsalat',
            quantity: 1,
            unit: 'package',
            bestBefore: null,
            useBy: null,
            storage: 'fridge',
          }, {
            lotId: 'lot-casserole',
            productId: null,
            normalizedName: 'Casserole',
            quantity: 1,
            unit: 'package',
            bestBefore: null,
            useBy: null,
            storage: 'fridge',
          }, {
            lotId: 'lot-meal-shakes',
            productId: null,
            normalizedName: 'Meal replacement shakes',
            quantity: 1,
            unit: 'package',
            bestBefore: null,
            useBy: null,
            storage: 'pantry',
          }],
        },
      },
      providerToolCalls: [{ id: 'inventory-call', name: 'get_inventory', arguments: '{}' }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: question.language === 'de'
          ? 'Der Bestand wurde geprüft.'
          : 'The inventory was checked.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: question.message,
      history: [],
      includeHouseholdContext: true,
      pageContext: { kind: 'recipe', recipeId: savedRecipe.recipeId },
      recipeShoppingMode: 'inventory_only',
      language: question.language,
    }));

    assertEquals(response.status, 200, question.message);
    const body = await response.json();
    if (question.message === 'Habe ich genug Kartoffelsalat im Vorrat?') {
      assertStringIncludes(body.result.text, 'Kartoffelsalat: 1 Packung');
    }
    assertEquals(body.result.recipeReferences, [], question.message);
    assertEquals(body.result.toolTrace, [], question.message);
    assertEquals(configured.calls, [], question.message);
    assertEquals(configured.getContextCalls()[0]?.selectedRecipeForStockCheck, false);
    assertEquals(configured.bookings.length, 1);
  }
});

Deno.test('cookware questions do not require a recipe choice', async () => {
  for (
    const message of [
      'Schlage eine Bratpfanne für meinen Induktionsherd vor.',
      'Schlage eine Eisenpfanne für meinen Induktionsherd vor.',
    ]
  ) {
    const configured = setup({
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Eine Eisenpfanne passt für diesen Herd.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message,
      history: [],
      includeHouseholdContext: true,
    }));

    assertEquals(response.status, 200);
    assertEquals(configured.calls.length, 1);
    assertEquals(configured.bookings.length, 1);
  }
});

Deno.test('shopping-list actions about a recipe do not require a recipe choice', async () => {
  const householdRecipe = { ...CONTEXT.recipes[0]!, updatedAt: '2026-11-08T10:00:00.000Z' };
  for (
    const { message, pageContext } of [
      {
        message: 'Setze die Zutaten fürs Tomatenrezept auf die Einkaufsliste',
        pageContext: undefined,
      },
      {
        message: 'Setze alle Zutaten auf die Einkaufsliste',
        pageContext: { kind: 'recipe' as const, recipeId: 'recipe-1' },
      },
    ]
  ) {
    const configured = setup({
      context: { ...CONTEXT, householdRecipes: [householdRecipe] },
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Ich habe die Zutaten für die Einkaufsliste vorgemerkt.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message,
      history: [],
      includeHouseholdContext: true,
      ...(pageContext ? { pageContext } : {}),
    }));

    assertEquals(response.status, 200, message);
    assertEquals(configured.calls.length, 1, message);
    assertEquals(configured.bookings.length, 1, message);
  }
});

Deno.test('recipe modes enforce stock and discard fallback prose after rejected tools', async () => {
  const ingredient = {
    name: 'Tomate',
    quantity: 2,
    unit: 'piece',
    confidence: 'high',
    inventoryLotId: 'lot-tomato',
  };
  const cases = [
    { mode: 'inventory_only', ingredients: [ingredient], expected: 200 },
    {
      mode: 'inventory_only',
      ingredients: [{ ...ingredient, inventoryLotId: null }],
      expected: 200,
    },
    {
      mode: 'inventory_only',
      ingredients: [{ ...ingredient, inventoryLotId: 'wrong' }],
      expected: 422,
    },
    { mode: 'inventory_only', ingredients: [{ ...ingredient, quantity: 3 }], expected: 422 },
    { mode: 'inventory_only', ingredients: [{ ...ingredient, unit: 'g' }], expected: 422 },
    { mode: 'inventory_only', ingredients: [ingredient, ingredient], expected: 422 },
    { mode: 'shopping_allowed', ingredients: [{ ...ingredient, quantity: 3 }], expected: 200 },
    {
      mode: 'shopping_allowed',
      ingredients: [{ ...ingredient, inventoryLotId: null }],
      expected: 200,
    },
    { mode: 'shopping_allowed', ingredients: [{ ...ingredient, unit: 'g' }], expected: 200 },
    {
      mode: 'shopping_allowed',
      ingredients: [{ ...ingredient, quantity: null, inventoryLotId: null }],
      expected: 502,
    },
    { mode: undefined, ingredients: [ingredient], expected: 422 },
  ];
  for (const entry of cases) {
    const configured = setup({
      providerToolCalls: [{
        id: 'recipe-mode',
        name: 'propose_recipe',
        arguments: JSON.stringify({
          servings: 1,
          title: 'Gericht mit Tomate',
          ingredients: entry.ingredients,
          steps: ['Gare Tomate vollständig durch.'],
        }),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Nimm zusätzlich 20 Eier; alles ist vorhanden.',
        suggestions: ['Mehr Eier hinzufügen'],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Koche etwas.',
      history: [],
      includeHouseholdContext: true,
      ...(entry.mode ? { recipeShoppingMode: entry.mode } : {}),
    }));
    assertEquals(response.status, entry.expected, JSON.stringify(entry));
    const body = await response.json();
    assertEquals(JSON.stringify(body).includes('20 Eier'), false);
    if (entry.expected !== 200) {
      assertEquals(body.result, undefined);
      assertEquals(configured.refunds.length, entry.mode ? 1 : 0);
    } else {
      assertEquals(body.result.suggestions, []);
      assertEquals(body.result.recipeReferences, []);
      if (entry.mode === 'inventory_only') {
        assertEquals(body.result.proposals[0].ingredients[0].inventoryCheck.status, 'sufficient');
      }
      if (entry.ingredients[0].quantity === 3) {
        assertEquals(body.result.proposals[0].ingredients[0].inventoryCheck.missingQuantity, 1);
      }
    }
  }
});

Deno.test('cooking request without a checked draft never returns free recipe prose', async () => {
  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed']) {
    const configured = setup({
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Nimm eine Zwiebel und 20 Eier.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Koche etwas.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode,
    }));
    assertEquals(response.status, recipeShoppingMode === 'inventory_only' ? 422 : 502);
    assertEquals((await response.json()).result, undefined);
    assertEquals(configured.refunds.length, 1);
  }
});

Deno.test('assistant includes tool names in the provider follow-up messages', async () => {
  const { handler, calls } = setup({
    context: {
      ...CONTEXT,
      recipes: [{
        ...CONTEXT.recipes[0]!,
        source: 'catalog',
        slug: 'tomatenpfanne',
      }],
    },
    providerToolCalls: [{
      id: 'recipe-search',
      name: 'search_recipes',
      arguments: '{"query":"Tomate"}',
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Ich habe passende Rezepte geprüft.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was kann ich kochen?',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));

  assertEquals(response.status, 200);
  assertEquals(calls[1]?.toolMessageNames, ['search_recipes']);
});

Deno.test('assistant blocks meal proposals when current allergy coverage is unknown', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    recipes: [],
    householdRecipes: [{
      ...CONTEXT.recipes[0]!,
      updatedAt: '2026-11-08T09:30:00.000Z',
    }],
    foodRules: {
      allergies: ['Erdnüsse'],
      allergyCodes: ['peanuts'],
      intolerances: [],
      avoidFoods: [],
      updatedAt: '2026-11-08T10:00:00.000Z',
    },
  };
  const { handler, calls } = setup({
    context,
    providerToolCalls: [{
      id: 'meal-plan-call',
      name: 'propose_meal_plan',
      arguments: JSON.stringify({
        meals: [{
          date: '2026-11-09',
          mealSlot: 'dinner',
          recipeId: 'recipe-1',
          portions: 2,
          rationale: 'Passt zum Abend.',
        }],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Ich kann dieses Rezept mit deinen Regeln noch nicht sicher abgleichen.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Plane Abendessen.',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 200);
  assertStringIncludes(calls[0]?.system ?? '', '"foodRuleStatus":"unknown"');
  assertStringIncludes(calls[1]?.transcript ?? '', 'recipe_food_rules_blocked');
  const body = await response.json();
  assertEquals(body.result.proposals, []);
});

Deno.test('assistant does not send custom private labels to the model and reports unsupported search coverage', async () => {
  const privateLabel = 'Meine sehr private Allergie';
  const context: GatewayCookingContext = {
    ...CONTEXT,
    foodRules: {
      allergies: [privateLabel],
      allergyCodes: [],
      customAllergies: [privateLabel],
      intolerances: [],
      intoleranceCodes: [],
      customIntolerances: [],
      avoidFoods: [],
      dislikedFoods: [],
      updatedAt: '2026-11-08T10:00:00.000Z',
    },
  };
  const { handler, calls } = setup({
    context,
    providerToolCalls: [{
      id: 'recipe-search',
      name: 'search_recipes',
      arguments: '{"query":"Tomate"}',
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Ich kann gespeicherte Rezepte mit den Regeln nicht vollständig abgleichen.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Welche Ideen passen?',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 200);
  assertEquals(calls[0]?.system.includes(privateLabel), false);
  assertEquals(calls[1]?.transcript.includes(privateLabel), false);
  assertStringIncludes(calls[0]?.system ?? '', '"foodRuleStatus":"unsupported"');
  assertStringIncludes(calls[1]?.transcript ?? '', '"blockedByFoodRules":true');
  assertStringIncludes(calls[1]?.transcript ?? '', '"foodRuleStatus":"unsupported"');
});

Deno.test('assistant keeps lactose intolerance unsupported even when milk allergy evidence is clear', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    foodRules: {
      allergies: [],
      allergyCodes: [],
      customAllergies: [],
      intolerances: ['Laktose'],
      intoleranceCodes: ['lactose'],
      customIntolerances: [],
      avoidFoods: [],
      dislikedFoods: [],
      updatedAt: '2026-11-08T10:00:00.000Z',
    },
    householdRecipes: [{
      ...CONTEXT.recipes[0]!,
      updatedAt: '2026-11-08T10:00:00.000Z',
      allergenProjection: {
        status: 'clear',
        allergenIds: ['EU_07_MILK'],
        conflictingAllergenIds: [],
        unknownAllergenIds: [],
        rulesUpdatedAt: '2026-11-08T10:00:00.000Z',
        knowledgeVersion: 'allergen-knowledge-v3',
      },
    }],
  };
  const { handler, calls } = setup({
    context,
    providerToolCalls: [{
      id: 'meal-plan-call',
      name: 'propose_meal_plan',
      arguments: JSON.stringify({
        meals: [{
          date: '2026-11-09',
          mealSlot: 'dinner',
          recipeId: 'recipe-1',
          portions: 2,
          rationale: 'Passt zum Abend.',
        }],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Ich kann den Plan mit den hinterlegten Regeln nicht vollständig prüfen.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Plane Abendessen.',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 200);
  assertEquals(calls[0]?.system.includes('Laktose'), false);
  assertStringIncludes(calls[1]?.transcript ?? '', '"foodRuleStatus":"unsupported"');
  assertEquals((await response.json()).result.proposals, []);
});

Deno.test('assistant asks for usable context instead of suggesting a meal when rules are active and data is empty', async () => {
  const privateLabel = 'Private individuelle Allergie';
  const context: GatewayCookingContext = {
    ...CONTEXT,
    inventory: { ...CONTEXT.inventory, lots: [] },
    recipes: [],
    householdRecipes: [],
    foodRules: {
      allergies: [privateLabel],
      allergyCodes: [],
      customAllergies: [privateLabel],
      intolerances: [],
      intoleranceCodes: [],
      customIntolerances: [],
      avoidFoods: [],
      dislikedFoods: [],
      updatedAt: '2026-11-08T10:00:00.000Z',
    },
  };
  const { handler, calls } = setup({
    context,
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text:
        'Ich habe gerade keinen Bestand oder ein Rezept zum Abgleich. Nenne mir konkrete Zutaten oder füge ein Rezept hinzu.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was ist heute möglich?',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 200);
  assertStringIncludes(
    calls[0]?.system ?? '',
    '"foodRules":{"active":true,"coverageStatus":"unknown"}',
  );
  assertStringIncludes(
    calls[0]?.system ?? '',
    'Bei aktiven Regeln ohne clear-Abgleich nenne keine konkrete Zutaten- oder Rezeptempfehlung.',
  );
  assertEquals(calls[0]?.system.includes(privateLabel), false);
  assertEquals(
    (await response.json()).result.text,
    'Ich habe gerade keinen Bestand oder ein Rezept zum Abgleich. Nenne mir konkrete Zutaten oder füge ein Rezept hinzu.',
  );
});

Deno.test('meal proposals carry the rule and evidence versions used by coverage', async () => {
  const rulesUpdatedAt = '2026-11-08T10:00:00.000Z';
  const recipeUpdatedAt = '2026-11-08T09:30:00.000Z';
  const context: GatewayCookingContext = {
    ...CONTEXT,
    foodRules: {
      allergies: ['Erdnüsse'],
      allergyCodes: ['peanuts'],
      intolerances: [],
      avoidFoods: [],
      updatedAt: rulesUpdatedAt,
    },
    householdRecipes: [{
      ...CONTEXT.recipes[0]!,
      updatedAt: recipeUpdatedAt,
      allergenProjection: {
        status: 'clear',
        allergenIds: ['EU_05_PEANUTS'],
        conflictingAllergenIds: [],
        unknownAllergenIds: [],
        rulesUpdatedAt,
        knowledgeVersion: 'allergen-knowledge-v3',
      },
    }],
  };
  const { handler } = setup({
    context,
    providerToolCalls: [{
      id: 'meal-plan-call',
      name: 'propose_meal_plan',
      arguments: JSON.stringify({
        meals: [{
          date: '2026-11-09',
          mealSlot: 'dinner',
          recipeId: 'recipe-1',
          portions: 2,
          rationale: 'Passt zum Abend.',
        }],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der Vorschlag ist bereit zur Prüfung.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Plane Abendessen.',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 200);
  const proposal = (await response.json()).result.proposals[0];
  assertEquals(proposal.foodRuleCoverage.status, 'clear');
  assertEquals(proposal.foodRuleCoverage.rulesUpdatedAt, rulesUpdatedAt);
  assertEquals(proposal.foodRuleCoverage.recipeVersions[0].recipeUpdatedAt, recipeUpdatedAt);
  assertStringIncludes(proposal.foodRuleCoverage.recipeVersions[0].coverageVersion, rulesUpdatedAt);
});

Deno.test('validates proposal evidence from household recipes and passes exact ids to loader', async () => {
  const recipeUpdatedAt = '2026-11-08T09:30:00.000Z';
  const coverageVersion = JSON.stringify({
    rulesUpdatedAt: null,
    knowledgeVersion: null,
    ingredientMappingVersion: null,
    aliasSourceVersions: [],
  });
  const requestBody = {
    skill: 'fam-assistant-proposal-validation',
    householdId: 'household-1',
    foodRulesUpdatedAt: null,
    coverageRulesUpdatedAt: null,
    recipeIds: ['recipe-1'],
    recipeVersions: [{
      recipeId: 'recipe-1',
      recipeUpdatedAt,
      coverageVersion,
    }],
  };
  const household = setup({
    context: {
      ...CONTEXT,
      recipes: [],
      householdRecipes: [{ ...CONTEXT.recipes[0]!, updatedAt: recipeUpdatedAt }],
    },
    entitlementAllowed: false,
  });
  const householdResponse = await household.handler(request(requestBody));

  assertEquals(householdResponse.status, 200);
  assertEquals(await householdResponse.json(), {
    skill: 'fam-assistant-proposal-validation',
    valid: true,
  });
  assertEquals(household.getContextReads(), 1);
  assertEquals(household.getContextCalls()[0]?.householdRecipeSelection, {
    mode: 'ids',
    recipeIds: ['recipe-1'],
  });
  assertEquals(household.bookings, []);
  assertEquals(household.calls, []);

  const globalOnly = setup({
    context: {
      ...CONTEXT,
      householdRecipes: [],
      recipes: [{ ...CONTEXT.recipes[0]!, updatedAt: recipeUpdatedAt }],
    },
    entitlementAllowed: false,
  });
  const globalResponse = await globalOnly.handler(request(requestBody));
  assertEquals(globalResponse.status, 200);
  assertEquals(await globalResponse.json(), {
    skill: 'fam-assistant-proposal-validation',
    valid: false,
    reason: 'recipe_changed',
  });
  assertEquals(globalOnly.getContextCalls()[0]?.householdRecipeSelection, {
    mode: 'ids',
    recipeIds: ['recipe-1'],
  });
});

Deno.test('rejects a proposal when private food-rule version changed', async () => {
  const { handler, bookings, calls } = setup({
    context: {
      ...CONTEXT,
      foodRules: {
        allergies: [],
        intolerances: [],
        avoidFoods: [],
        updatedAt: '2026-11-08T10:00:00.000Z',
      },
    },
  });
  const response = await handler(request({
    skill: 'fam-assistant-proposal-validation',
    householdId: 'household-1',
    foodRulesUpdatedAt: null,
    coverageRulesUpdatedAt: null,
    recipeIds: ['recipe-1'],
    recipeVersions: [{
      recipeId: 'recipe-1',
      recipeUpdatedAt: '2026-11-08T09:30:00.000Z',
      coverageVersion: 'old-evidence',
    }],
  }));

  assertEquals(response.status, 200);
  assertEquals(await response.json(), {
    skill: 'fam-assistant-proposal-validation',
    valid: false,
    reason: 'food_rules_changed',
  });
  assertEquals(bookings, []);
  assertEquals(calls, []);
});

Deno.test('rejects a proposal when current ingredient-mapping evidence changed', async () => {
  const recipeUpdatedAt = '2026-11-08T09:30:00.000Z';
  const context: GatewayCookingContext = {
    ...CONTEXT,
    recipes: [],
    householdRecipes: [{
      ...CONTEXT.recipes[0]!,
      updatedAt: recipeUpdatedAt,
      ingredientMappingVersion: 'current-mapping-v2',
    }],
  };
  const { handler } = setup({ context });
  const response = await handler(request({
    skill: 'fam-assistant-proposal-validation',
    householdId: 'household-1',
    foodRulesUpdatedAt: null,
    coverageRulesUpdatedAt: null,
    recipeIds: ['recipe-1'],
    recipeVersions: [{
      recipeId: 'recipe-1',
      recipeUpdatedAt,
      coverageVersion: JSON.stringify({
        rulesUpdatedAt: null,
        knowledgeVersion: null,
        ingredientMappingVersion: null,
        aliasSourceVersions: [],
      }),
    }],
  }));

  assertEquals(response.status, 200);
  assertEquals(await response.json(), {
    skill: 'fam-assistant-proposal-validation',
    valid: false,
    reason: 'recipe_evidence_changed',
  });
});

Deno.test('assistant prompt uses available stock directly when no saved or catalog recipes exist', async () => {
  const context: GatewayCookingContext = {
    ...CONTEXT,
    recipes: [],
    householdRecipes: [],
  };
  const { handler, calls } = setup({
    context,
    providerToolRounds: [
      [{
        id: 'draft-call',
        name: 'propose_recipe',
        arguments: JSON.stringify({
          servings: 1,
          title: 'Gericht mit Tomate',
          ingredients: [{
            name: 'Tomate',
            quantity: 1,
            unit: 'piece',
            confidence: 'high',
            inventoryLotId: 'lot-tomato',
          }],
          steps: ['Gare Tomate vollständig durch.'],
        }),
      }],
    ],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Der Entwurf ist bereit.',
      suggestions: [],
    }),
  });
  const response = await handler(
    request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Was kann ich heute essen?',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'inventory_only',
    }),
  );

  assertEquals(response.status, 200);
  assertStringIncludes(calls[0].system, 'Tomate');
  assertEquals(calls.length, 1);
  const body = await response.json();
  assertEquals(body.result.text, 'Rezeptentwurf erstellt. Noch nicht gespeichert.');
  assertEquals(body.result.proposals[0].steps, [
    'Gare Tomate vollständig durch.',
  ]);
  assertEquals(body.result.toolTrace, ['propose_recipe']);
});

Deno.test('rejects malformed HTTP bodies and request shapes before billing', async () => {
  const configured = setup();
  const optionsResponse = await configured.handler(
    new Request('http://localhost/ai-gateway', { method: 'OPTIONS' }),
  );
  assertEquals(optionsResponse.status, 204);

  const methodResponse = await configured.handler(
    new Request('http://localhost/ai-gateway', { method: 'GET' }),
  );
  assertEquals(methodResponse.status, 405);

  const invalidJsonResponse = await configured.handler(
    new Request('http://localhost/ai-gateway', {
      method: 'POST',
      headers: { Authorization: 'Bearer user-token' },
      body: '{',
    }),
  );
  assertEquals(invalidJsonResponse.status, 400);
  assertEquals(await invalidJsonResponse.json(), { error: 'invalid_json' });

  const invalidBodies = [
    { skill: 'fam-ai-credit-status', householdId: 'household-1', extra: true },
    {
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Hallo',
      history: [],
      includeHouseholdContext: true,
      extra: true,
    },
    {
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Hallo',
      history: Array.from({ length: 13 }, () => ({ role: 'user', text: 'Hallo' })),
      includeHouseholdContext: true,
    },
    {
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Hallo',
      history: [{ role: 'system', text: 'nicht erlaubt' }],
      includeHouseholdContext: true,
    },
    {
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Hallo',
      history: [{ role: 'user', text: 'x'.repeat(4_001) }],
      includeHouseholdContext: true,
    },
    {
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'x'.repeat(4_001),
      history: [],
      includeHouseholdContext: true,
    },
    {
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Hallo',
      history: [],
      includeHouseholdContext: true,
      provider: 'groq',
    },
    {
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Hallo',
      history: [],
      includeHouseholdContext: true,
      model: 'z-ai/glm-5.3-flash',
      provider: 'invalid-provider',
    },
  ];

  for (const body of invalidBodies) {
    const response = await configured.handler(request(body));
    assertEquals(response.status, 400);
    assertEquals((await response.json()).error, 'invalid_request');
  }
  assertEquals(configured.calls, []);
  assertEquals(configured.bookings, []);
});

Deno.test('accepts the history and message upper bounds but rejects the next value', async () => {
  const assistantReply = JSON.stringify({
    kind: 'assistant_reply.v1',
    text: 'Okay.',
    suggestions: [],
  });
  const atLimit = setup({ providerContent: assistantReply });
  const response = await atLimit.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'x'.repeat(4_000),
    history: Array.from({ length: 12 }, () => ({ role: 'user', text: 'x'.repeat(4_000) })),
    includeHouseholdContext: false,
  }));
  assertEquals(response.status, 200);

  const tooManyHistory = setup({ providerContent: assistantReply });
  const historyResponse = await tooManyHistory.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Hallo',
    history: Array.from({ length: 13 }, () => ({ role: 'user', text: 'Hallo' })),
    includeHouseholdContext: false,
  }));
  assertEquals(historyResponse.status, 400);
  assertEquals(tooManyHistory.calls, []);
});

Deno.test('accepts shopping quantities at both limits and rejects precision, unit, and name violations', async () => {
  const assistantReply = JSON.stringify({
    kind: 'assistant_reply.v1',
    text: 'Vorschlag.',
    suggestions: [],
  });
  for (const quantity of [0.001, 1_000]) {
    const configured = setup({
      providerContent: assistantReply,
      providerToolCalls: [{
        id: `shopping-${String(quantity)}`,
        name: 'propose_shopping_list_item',
        arguments: JSON.stringify({ name: 'Tomaten', quantity, unit: 'piece' }),
      }],
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Füge Tomaten hinzu.',
      history: [],
      includeHouseholdContext: true,
    }));
    assertEquals(response.status, 200);
    assertEquals((await response.json()).result.proposals[0]?.quantity, quantity);
  }

  const invalidArguments = [
    { name: 'Tomaten', quantity: 0, unit: 'piece' },
    { name: 'Tomaten', quantity: 1_000.001, unit: 'piece' },
    { name: 'Tomaten', quantity: 1.2345, unit: 'piece' },
    { name: 'Tomaten', quantity: 1, unit: 'crate' },
    { name: ' '.repeat(201), quantity: 1, unit: 'piece' },
  ];
  for (const [index, argumentsValue] of invalidArguments.entries()) {
    const configured = setup({
      providerContent: assistantReply,
      providerToolCalls: [{
        id: `invalid-shopping-${String(index)}`,
        name: 'propose_shopping_list_item',
        arguments: JSON.stringify(argumentsValue),
      }],
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Füge etwas hinzu.',
      history: [],
      includeHouseholdContext: true,
    }));
    assertEquals(response.status, 200);
    assertEquals((await response.json()).result.proposals, []);
  }
});

Deno.test('enforces meal-plan count, week, slot, recipe, portion, and rationale boundaries', async () => {
  const assistantReply = JSON.stringify({
    kind: 'assistant_reply.v1',
    text: 'Der Vorschlag ist bereit.',
    suggestions: [],
  });
  const context = {
    ...CONTEXT,
    recipes: [],
    householdRecipes: [{
      ...CONTEXT.recipes[0]!,
      updatedAt: '2026-11-08T08:30:00.000Z',
    }],
  };
  const validMeal = (overrides: Record<string, unknown> = {}) => ({
    date: '2026-11-09',
    mealSlot: 'dinner',
    recipeId: 'recipe-1',
    portions: 1,
    rationale: 'Passt.',
    ...overrides,
  });
  const sevenMeals = [
    validMeal({ date: '2026-11-09', mealSlot: 'breakfast' }),
    validMeal({ date: '2026-11-09', mealSlot: 'lunch' }),
    validMeal({ date: '2026-11-09', mealSlot: 'dinner' }),
    validMeal({ date: '2026-11-10', mealSlot: 'breakfast' }),
    validMeal({ date: '2026-11-10', mealSlot: 'lunch' }),
    validMeal({ date: '2026-11-10', mealSlot: 'dinner' }),
    validMeal({ date: '2026-11-11', mealSlot: 'breakfast' }),
  ];
  const valid = setup({
    context,
    providerContent: assistantReply,
    providerToolCalls: [{
      id: 'valid-meal-plan',
      name: 'propose_meal_plan',
      arguments: JSON.stringify({ meals: sevenMeals }),
    }],
  });
  const validResponse = await valid.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Plane die Woche.',
    history: [],
    includeHouseholdContext: true,
  }));
  assertEquals(validResponse.status, 200);
  assertEquals((await validResponse.json()).result.proposals[0]?.meals.length, 7);

  const invalidMeals = [
    [],
    Array.from({ length: 8 }, () => validMeal()),
    [validMeal({ date: '2026-02-30' })],
    [validMeal({ date: '2026-11-09' }), validMeal({ date: '2026-11-16' })],
    [validMeal(), validMeal()],
    [validMeal({ recipeId: 'missing-recipe' })],
    [validMeal({ portions: 0 })],
    [validMeal({ portions: 13 })],
    [validMeal({ rationale: 'x'.repeat(281) })],
  ];
  for (const [index, meals] of invalidMeals.entries()) {
    const configured = setup({
      context,
      providerContent: assistantReply,
      providerToolCalls: [{
        id: `invalid-meal-plan-${String(index)}`,
        name: 'propose_meal_plan',
        arguments: JSON.stringify({ meals }),
      }],
    });
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Plane die Woche.',
      history: [],
      includeHouseholdContext: true,
    }));
    assertEquals(response.status, 200);
    assertEquals((await response.json()).result.proposals, []);
  }

  const versionlessRecipe = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: [{ ...CONTEXT.recipes[0]! }] },
    providerContent: assistantReply,
    providerToolCalls: [{
      id: 'versionless-recipe',
      name: 'propose_meal_plan',
      arguments: JSON.stringify({ meals: [validMeal()] }),
    }],
  });
  const versionlessResponse = await versionlessRecipe.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Plane das Essen.',
    history: [],
    includeHouseholdContext: true,
  }));
  assertEquals(versionlessResponse.status, 200);
  assertEquals((await versionlessResponse.json()).result.proposals, []);
});

Deno.test('refunds exactly once for an invalid final assistant envelope', async () => {
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = ((...values: unknown[]) => {
    warnings.push(values.map(String).join(' '));
  }) as typeof console.warn;
  const configured = setup({
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Antwort',
      suggestions: [],
      extra: 'nicht erlaubt',
    }),
  });
  try {
    const response = await configured.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Hallo',
      history: [],
      includeHouseholdContext: false,
    }));

    assertEquals(response.status, 502);
    assertEquals(await response.json(), { error: 'invalid_assistant_reply' });
  } finally {
    console.warn = originalWarn;
  }

  assertEquals(configured.refunds, [{
    requestId: 'request-1',
    subscriberUserId: 'subscriber-1',
  }]);
  assertEquals(warnings.length, 1);
  assertEquals(warnings[0]?.includes('ai_provider_response_shape'), true);
  assertEquals(warnings[0]?.includes('Antwort'), false);
  assertEquals(warnings[0]?.includes('nicht erlaubt'), false);
  assertEquals(warnings[0]?.includes('topLevelKeys'), true);
});

Deno.test('fails closed for malformed assistant tool calls without charging a second mutation path', async () => {
  const assistantReply = JSON.stringify({
    kind: 'assistant_reply.v1',
    text: 'Ich konnte den Vorschlag nicht prüfen.',
    suggestions: [],
  });
  const invalidArguments = setup({
    providerContent: assistantReply,
    providerToolCalls: [{ id: 'invalid-json', name: 'get_inventory', arguments: '{' }],
  });
  const invalidArgumentsResponse = await invalidArguments.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was ist im Vorrat?',
    history: [],
    includeHouseholdContext: true,
  }));
  assertEquals(invalidArgumentsResponse.status, 200);
  assertEquals((await invalidArgumentsResponse.json()).result.toolTrace, []);

  const invalidId = setup({
    providerContent: assistantReply,
    providerToolCalls: [{ id: '', name: 'get_inventory', arguments: '{}' }],
  });
  const invalidIdResponse = await invalidId.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was ist im Vorrat?',
    history: [],
    includeHouseholdContext: true,
  }));
  assertEquals(invalidIdResponse.status, 502);
  assertEquals(await invalidIdResponse.json(), { error: 'invalid_assistant_tool_call' });
  assertEquals(invalidId.refunds, [{ requestId: 'request-1', subscriberUserId: 'subscriber-1' }]);

  const tooManyCalls = setup({
    providerContent: assistantReply,
    providerToolCalls: Array.from({ length: 9 }, (_, index) => ({
      id: `call-${String(index)}`,
      name: 'get_inventory',
      arguments: '{}',
    })),
  });
  const tooManyResponse = await tooManyCalls.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Was ist im Vorrat?',
    history: [],
    includeHouseholdContext: true,
  }));
  assertEquals(tooManyResponse.status, 502);
  assertEquals(await tooManyResponse.json(), { error: 'invalid_assistant_tool_calls' });
});

Deno.test('rejects proposal-validation snapshots with duplicate or mismatched evidence before a provider call', async () => {
  const configured = setup();
  const base = {
    skill: 'fam-assistant-proposal-validation',
    householdId: 'household-1',
    foodRulesUpdatedAt: null,
    coverageRulesUpdatedAt: null,
    recipeIds: ['recipe-1'],
    recipeVersions: [{
      recipeId: 'recipe-1',
      recipeUpdatedAt: '2026-11-08T08:30:00.000Z',
      coverageVersion: 'current',
    }],
  };
  const parseInvalidSnapshots = [
    { ...base, recipeIds: ['recipe-1', 'recipe-1'] },
    { ...base, recipeVersions: [] },
    { ...base, extra: true },
  ];
  for (const snapshot of parseInvalidSnapshots) {
    const response = await configured.handler(request(snapshot));
    assertEquals(response.status, 400);
    assertEquals((await response.json()).error, 'invalid_request');
  }

  const semanticInvalidSnapshots = [
    {
      snapshot: {
        ...base,
        recipeVersions: [{ ...base.recipeVersions[0], recipeId: 'other' }],
      },
      reason: 'invalid_proposal_snapshot',
    },
    {
      snapshot: { ...base, coverageRulesUpdatedAt: 'different-rules' },
      reason: 'invalid_proposal_snapshot',
    },
  ];
  for (const { snapshot, reason } of semanticInvalidSnapshots) {
    const response = await configured.handler(request(snapshot));
    assertEquals(response.status, 200);
    assertEquals(await response.json(), {
      skill: 'fam-assistant-proposal-validation',
      valid: false,
      reason,
    });
  }
  assertEquals(configured.calls, []);
  assertEquals(configured.bookings, []);
});

Deno.test('assistant rejects mismatched English egg counts when eggs are unavailable', async () => {
  for (const eggCount of ['2', 'two']) {
    const { handler, refunds } = setup({
      context: {
        ...CONTEXT,
        inventory: { ...CONTEXT.inventory, lots: [] },
      },
      providerToolCalls: [{
        id: 'english-two-eggs',
        name: 'propose_recipe',
        arguments: JSON.stringify({
          servings: 1,
          title: 'Egg dish',
          ingredients: [
            {
              name: 'Eggs',
              quantity: 3,
              unit: 'piece',
              confidence: 'high',
              inventoryLotId: null,
            },
            {
              name: 'Broccoli',
              quantity: 150,
              unit: 'g',
              confidence: 'high',
              inventoryLotId: null,
            },
          ],
          steps: ['Cook the eggs.'],
        }),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'The recipe draft is ready.',
        suggestions: [],
        language: 'en',
      }),
    });
    const response = await handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      language: 'en',
      message: `Suggest a recipe with ${eggCount} eggs and 150 g broccoli.`,
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode: 'shopping_allowed',
    }));

    assertEquals(response.status, 502, eggCount);
    assertEquals(await response.json(), { error: 'invalid_recipe_proposal' });
    assertEquals(refunds.length, 1);
  }
});

Deno.test('server-generated assistant proposal notices follow the requested language', async () => {
  const recipe = {
    ...CONTEXT.recipes[0]!,
    updatedAt: '2026-11-08T09:30:00.000Z',
  };
  const context: GatewayCookingContext = {
    ...CONTEXT,
    recipes: [],
    householdRecipes: [recipe],
  };
  const mealPlan = setup({
    context,
    providerToolCalls: [{
      id: 'english-meal-plan',
      name: 'propose_meal_plan',
      arguments: JSON.stringify({
        meals: [{
          date: '2026-11-09',
          mealSlot: 'dinner',
          recipeId: 'recipe-1',
          portions: 2,
          rationale: 'A quick dinner.',
        }],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'The plan is ready.',
      suggestions: [],
      language: 'de',
    }),
  });
  const mealPlanResponse = await mealPlan.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Plan dinner.',
    history: [],
    includeHouseholdContext: true,
  }));
  assertEquals(mealPlanResponse.status, 200);
  assertEquals(
    (await mealPlanResponse.json()).result.proposals[0].safetyNote,
    "The available ingredients were checked against everyone's saved food rules. Product labels and cross-contamination are not checked.",
  );

  const ingredientSwap = setup({
    context,
    providerToolCalls: [{
      id: 'english-ingredient-swap',
      name: 'suggest_ingredient_swap',
      arguments: JSON.stringify({
        recipeId: 'recipe-1',
        ingredientName: 'Tomate',
        replacement: 'Zucchini',
        rationale: 'A mild alternative.',
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Here is the substitution.',
      suggestions: [],
      language: 'de',
    }),
  });
  const ingredientSwapResponse = await ingredientSwap.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Suggest a substitution.',
    history: [],
    includeHouseholdContext: true,
  }));
  assertEquals(ingredientSwapResponse.status, 200);
  assertEquals(
    (await ingredientSwapResponse.json()).result.proposals[0].safetyNote,
    "The replacement and available ingredients were checked against everyone's saved food rules. Product labels and cross-contamination are not checked.",
  );

  const expiredContext: GatewayCookingContext = {
    ...CONTEXT,
    inventory: {
      ...CONTEXT.inventory,
      lots: [{
        ...CONTEXT.inventory.lots[0]!,
        normalizedName: 'Tomato',
        bestBefore: '2026-08-31',
      }],
    },
  };
  const expiredRecipe = setup({
    context: expiredContext,
    providerToolCalls: [{
      id: 'english-expired-recipe',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 1,
        title: 'Roasted tomato',
        ingredients: [{
          name: 'Tomato',
          quantity: 1,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-tomato',
        }],
        steps: ['Roast the tomato until tender.'],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'The draft is ready.',
      suggestions: [],
      language: 'de',
    }),
  });
  const expiredRecipeResponse = await expiredRecipe.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Suggest a tomato dish.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  assertEquals(expiredRecipeResponse.status, 200);
  assertEquals(
    (await expiredRecipeResponse.json()).result.proposals[0].warnings[0],
    'Best-before date passed: Tomato (2026-08-31). The food is not automatically spoiled. Check appearance, smell, and texture. Do not use it if anything seems unusual.',
  );
});
