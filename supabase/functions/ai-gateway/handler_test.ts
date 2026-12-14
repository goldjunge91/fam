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
  resolveAiGatewayFlowConfig,
  SHARED_COMPLETION_MAX_TOKENS,
} from './config.ts';
import { measureRecipeDraftQuality } from './testing/recipe-quality.ts';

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

const COOKING_RESULT = {
  schema_version: 1,
  meals: [{
    title: 'Tomatenpfanne',
    source: 'model_generated',
    recipe_id: null,
    servings: 2,
    used_items: [],
    shopping_needs: [],
    additional_ingredients: [],
    steps: ['Tomaten garen.'],
    notes: [],
  }],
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

function cookStep(...ingredientIndexes: number[]) {
  return [{ action: 'cook', ingredientIndexes }];
}

function setup(
  options: {
    providerContent?: string;
    providerEmptyBelowCookingBudget?: boolean;
    providerToolCalls?: Array<{ id: string; name: string; arguments: string }>;
    providerToolRounds?: Array<Array<{ id: string; name: string; arguments: string }>>;
    context?: GatewayCookingContext;
    contextError?: { status: number; error: string; message?: string };
    model?: string;
    providerModel?: string;
    rateLimited?: boolean;
    memberAllowed?: boolean;
    entitlementAllowed?: boolean;
    entitlementUnavailable?: boolean;
    bookingAllowed?: boolean;
    providerFailed?: boolean;
    providerEmptyResponses?: number;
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
  }> = [];
  const handler = createAiGatewayHandler({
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
    loadHouseholdFoodRules: () =>
      Promise.resolve({ ok: true as const, foodRules: defaultFoodRules }),
    loadCookingContext: (
      _householdId,
      _authorization,
      foodRules,
      _requestedAllergies,
      pageContext,
      _clientOverride,
      focusedInventoryLotIds,
      householdRecipeSelection,
      inventoryFocus,
    ) => {
      contextReads += 1;
      contextCalls.push({
        pageContext,
        focusedInventoryLotIds,
        householdRecipeSelection,
        inventoryFocus,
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
    complete: ({ flow, provider, model, messages, responseFormat, tools }) => {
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
        transcript: messages.map((message) => contentAsText(message.content)).join('\n'),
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
      const content = options.providerEmptyBelowCookingBudget &&
          provider === 'openrouter' &&
          model === 'z-ai/glm-5.3-flash' &&
          (resolved.maxTokens < 4_096)
        ? ''
        : options.providerContent ?? JSON.stringify(COOKING_RESULT);
      return Promise.resolve({
        ok: true as const,
        content,
        model: options.providerModel ?? model,
        usage: { prompt_tokens: 12, completion_tokens: 7, total_tokens: 19, cost: 0.0001 },
      });
    },
    isRateLimited: () => options.rateLimited ?? false,
    defaultModel: options.model ?? 'z-ai/glm-5.3-flash',
    defaultProvider: 'openrouter',
    providerModels: { openrouter: ALLOWED_MODELS, groq: GROQ_ALLOWED_MODELS },
    providerDefaultModels: {
      openrouter: 'z-ai/glm-5.3-flash',
      groq: 'qwen/qwen3.8-27b',
    },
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
  };
}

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
  const invalid = await handler(
    request({ skill: 'fam-cook-from-inventory', householdId: 'h' }),
  );
  assertEquals(invalid.status, 400);

  const disallowed = await handler(
    request({
      skill: 'fam-cook-from-inventory',
      householdId: 'household-1',
      userText: 'Was kann ich kochen?',
      servings: null,
      maxMinutes: null,
      dietaryPattern: null,
      allergies: [],
      model: 'unknown/provider',
    }),
  );
  assertEquals(disallowed.status, 400);
  assertEquals(calls, []);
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
  assertEquals(body.text, JSON.stringify(COOKING_RESULT));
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
  assertEquals((await assistantResponse.json()).result.language, 'en');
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

Deno.test('uses OpenRouter media fallback for Groq sources the selected model cannot accept', async () => {
  const { handler, calls } = setup({
    modelOverridesEnabled: true,
    providerContent: JSON.stringify(RECIPE_IMPORT_RESULT),
  });
  const response = await handler(request({
    skill: 'fam-recipe-import',
    householdId: 'household-1',
    sourceType: 'pdf',
    attachments: [{ filename: 'recipe.pdf', mimeType: 'application/pdf', data: 'aGVsbG8=' }],
    provider: 'groq',
    model: 'openai/gpt-oss-120b',
  }));

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.provider, 'openrouter');
  assertEquals(body.model, 'qwen/qwen3.8-flash');
  assertEquals(calls[0]?.provider, 'openrouter');
  assertEquals(calls[0]?.model, 'qwen/qwen3.8-flash');
  assertEquals(calls[0]?.flow, AI_GATEWAY_FLOWS.recipeImport);
  assertEquals(calls[0]?.maxTokens, SHARED_COMPLETION_MAX_TOKENS);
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

Deno.test('reads structured URL imports first and falls back to safe page text', async () => {
  const structured = setup({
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

Deno.test('builds a cooking prompt from gateway context and returns validated JSON', async () => {
  const { handler, calls, bookings, getContextReads } = setup();
  const response = await handler(
    request({
      skill: 'fam-cook-from-inventory',
      householdId: 'household-1',
      userText: 'Was kann ich heute kochen?',
      servings: 2,
      maxMinutes: 30,
      dietaryPattern: 'vegetarian',
      allergies: [],
    }),
  );

  assertEquals(response.status, 200);
  const body = await response.json();
  assertEquals(body.requestId, 'request-1');
  assertEquals(calls.length, 1);
  assertEquals(calls[0]?.flow, AI_GATEWAY_FLOWS.cookingFromInventory);
  assertEquals(calls[0]?.maxTokens, 4_096);
  assertEquals(bookings, [{
    action: 'recipe',
    householdId: 'household-1',
    requestId: body.requestId,
    subscriberUserId: 'subscriber-1',
  }]);
  assertEquals(body.result, COOKING_RESULT);
  assertEquals(getContextReads(), 1);
  assertStringIncludes(calls[0]?.system ?? '', 'lot-tomato');
  assertStringIncludes(calls[0]?.user ?? '', 'vegetarian');
});

Deno.test('gives OpenRouter cooking completions enough budget for structured recipe output', async () => {
  const { handler, calls } = setup({ providerEmptyBelowCookingBudget: true });
  const response = await handler(request({
    skill: 'fam-cook-from-inventory',
    householdId: 'household-1',
    userText: 'Was kann ich heute kochen?',
    servings: 2,
    maxMinutes: 30,
    dietaryPattern: 'vegetarian',
    allergies: [],
  }));

  assertEquals(response.status, 200);
  assertEquals(calls[0]?.provider, 'openrouter');
  assertEquals(calls[0]?.flow, AI_GATEWAY_FLOWS.cookingFromInventory);
  assertEquals(calls[0]?.maxTokens, 4_096);
  const body = await response.json();
  assertEquals(body.result, COOKING_RESULT);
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

Deno.test('cooking rejects allergen rules when recipes have no current reviewed projection', async () => {
  const { handler, calls, bookings } = setup();
  const response = await handler(request({
    skill: 'fam-cook-from-inventory',
    householdId: 'household-1',
    userText: 'Was kann ich kochen?',
    servings: null,
    maxMinutes: null,
    dietaryPattern: null,
    allergies: ['peanuts'],
  }));

  assertEquals(response.status, 422);
  assertEquals(await response.json(), { error: 'no_safe_recipe' });
  assertEquals(calls, []);
  assertEquals(bookings, []);
});

Deno.test('cooking accepts a recipe only when the projection covers the exact active allergy set', async () => {
  const { handler, calls } = setup({
    context: {
      ...CONTEXT,
      recipes: [{
        ...CONTEXT.recipes[0]!,
        steps: ['Tomaten garen.'],
        allergenProjection: {
          status: 'clear',
          allergenIds: ['EU_05_PEANUTS'],
          conflictingAllergenIds: [],
          unknownAllergenIds: [],
          rulesUpdatedAt: null,
          knowledgeVersion: 'v1',
        },
      }],
    },
  });
  const response = await handler(request({
    skill: 'fam-cook-from-inventory',
    householdId: 'household-1',
    userText: 'Was kann ich kochen?',
    servings: null,
    maxMinutes: null,
    dietaryPattern: null,
    allergies: ['peanuts'],
  }));

  assertEquals(response.status, 200);
  assertEquals(calls.length, 0);
});

Deno.test('rejects provider output that invents an inventory lot', async () => {
  const { handler, refunds } = setup({
    providerContent: JSON.stringify({
      ...COOKING_RESULT,
      meals: [{
        ...COOKING_RESULT.meals[0],
        used_items: [{ inventory_item_id: 'lot-invented', quantity: 1, unit: 'piece' }],
      }],
    }),
  });
  const response = await handler(
    request({
      skill: 'fam-cook-from-inventory',
      householdId: 'household-1',
      userText: 'Was kann ich heute kochen?',
      servings: null,
      maxMinutes: null,
      dietaryPattern: null,
      allergies: [],
    }),
  );

  assertEquals(response.status, 502);
  const body = await response.json();
  assertEquals(body.error, 'provider_contract_violation');
  assert(body.issues.some((issue: { code: string }) => issue.code === 'invalid_reference'));
  assertEquals(refunds, [{ requestId: 'request-1', subscriberUserId: 'subscriber-1' }]);
});

Deno.test('rejects a provider model that differs from the allowlisted request', async () => {
  const { handler, refunds } = setup({ providerModel: 'google/gemma-4-31b-it' });
  const response = await handler(
    request({
      skill: 'fam-cook-from-inventory',
      householdId: 'household-1',
      userText: 'Was kann ich heute kochen?',
      servings: null,
      maxMinutes: null,
      dietaryPattern: null,
      allergies: [],
    }),
  );

  assertEquals(response.status, 502);
  assertEquals(await response.json(), { error: 'provider_model_mismatch' });
  assertEquals(refunds.length, 1);
});

Deno.test('does not call the provider or book credits without an active AI entitlement', async () => {
  const { handler, calls, bookings } = setup({ entitlementAllowed: false });
  const response = await handler(
    request({
      skill: 'fam-cook-from-inventory',
      householdId: 'household-1',
      userText: 'Was kann ich heute kochen?',
      servings: null,
      maxMinutes: null,
      dietaryPattern: null,
      allergies: [],
    }),
  );

  assertEquals(response.status, 402);
  assertEquals(calls, []);
  assertEquals(bookings, []);
});

Deno.test('rejects non-members before entitlement, context, booking, or provider calls', async () => {
  const { handler, calls, bookings, getContextReads } = setup({ memberAllowed: false });
  const response = await handler(
    request({
      skill: 'fam-cook-from-inventory',
      householdId: 'household-1',
      userText: 'Was kann ich heute kochen?',
      servings: null,
      maxMinutes: null,
      dietaryPattern: null,
      allergies: [],
    }),
  );

  assertEquals(response.status, 403);
  assertEquals(calls, []);
  assertEquals(bookings, []);
  assertEquals(getContextReads(), 0);
});

Deno.test('denies access when RevenueCat cannot confirm the current AI status', async () => {
  const { handler, calls, bookings } = setup({ entitlementUnavailable: true });
  const response = await handler(
    request({
      skill: 'fam-cook-from-inventory',
      householdId: 'household-1',
      userText: 'Was kann ich heute kochen?',
      servings: null,
      maxMinutes: null,
      dietaryPattern: null,
      allergies: [],
    }),
  );

  assertEquals(response.status, 503);
  assertEquals(calls, []);
  assertEquals(bookings, []);
});

Deno.test('does not call the provider when the credit booking is rejected', async () => {
  const { handler, calls, bookings } = setup({ bookingAllowed: false });
  const response = await handler(
    request({
      skill: 'fam-cook-from-inventory',
      householdId: 'household-1',
      userText: 'Was kann ich heute kochen?',
      servings: null,
      maxMinutes: null,
      dietaryPattern: null,
      allergies: [],
    }),
  );

  assertEquals(response.status, 429);
  assertEquals(bookings[0]?.action, 'recipe');
  assertEquals(calls, []);
});

Deno.test('refunds the booking when the provider returns no result', async () => {
  const { handler, bookings, refunds } = setup({ providerFailed: true });
  const response = await handler(
    request({
      skill: 'fam-cook-from-inventory',
      householdId: 'household-1',
      userText: 'Was kann ich heute kochen?',
      servings: null,
      maxMinutes: null,
      dietaryPattern: null,
      allergies: [],
    }),
  );

  assertEquals(response.status, 502);
  assertEquals(bookings[0]?.requestId, refunds[0]?.requestId);
  assertEquals(refunds, [{ requestId: 'request-1', subscriberUserId: 'subscriber-1' }]);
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

Deno.test('refunds credits when the provider throws or a refund itself fails', async () => {
  const providerFailure = setup({ providerThrows: true });
  const requestBody = {
    skill: 'fam-cook-from-inventory',
    householdId: 'household-1',
    userText: 'Was kann ich heute kochen?',
    servings: null,
    maxMinutes: null,
    dietaryPattern: null,
    allergies: [],
  };
  const providerResponse = await providerFailure.handler(request(requestBody));
  assertEquals(providerResponse.status, 502);
  assertEquals(providerFailure.refunds.length, 1);

  const refundFailure = setup({ providerFailed: true, refundThrows: true });
  const refundResponse = await refundFailure.handler(request(requestBody));
  assertEquals(refundResponse.status, 500);
  assertEquals(await refundResponse.json(), {
    error: 'credit_refund_failed',
    requestId: 'request-1',
    message: 'refund failed',
  });
});

Deno.test('applies the gateway rate limit before loading context or calling the provider', async () => {
  const { handler, calls, getContextReads } = setup({ rateLimited: true });
  const response = await handler(
    request({
      skill: 'fam-cook-from-inventory',
      householdId: 'household-1',
      userText: 'Was kann ich heute kochen?',
      servings: null,
      maxMinutes: null,
      dietaryPattern: null,
      allergies: [],
    }),
  );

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

Deno.test('rejects non-JSON provider output without fallback text', async () => {
  const { handler, usageRecords } = setup({ providerContent: 'Ich würde Pasta kochen.' });
  const response = await handler(
    request({
      skill: 'fam-cook-from-inventory',
      householdId: 'household-1',
      userText: 'Was kann ich heute kochen?',
      servings: null,
      maxMinutes: null,
      dietaryPattern: null,
      allergies: [],
    }),
  );

  assertEquals(response.status, 502);
  assertEquals(await response.json(), { error: 'provider_invalid_json' });
  assertEquals(usageRecords.length, 1);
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
  assertStringIncludes(
    calls[0].system,
    'vom Server bereitgestellten, passenden und begrenzten Katalogteilbestand',
  );
  assertStringIncludes(calls[0].system, '"foodRuleStatus":"clear"');
  assertStringIncludes(calls[0].system, '"today":"2026-09-01"');
  assertStringIncludes(calls[0].system, '"bestBefore":"2026-09-03"');
  assertStringIncludes(
    calls[0].system,
    'Bei überschrittenem MHD nenne das Datum und warne: Das Lebensmittel ist dadurch nicht automatisch verdorben.',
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
    assertEquals(response.status, 200);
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

Deno.test('a stock check on the current recipe cannot be replaced by a model draft', async () => {
  const { handler } = setup({
    context: { ...CONTEXT, recipes: [], householdRecipes: CONTEXT.recipes },
    providerToolCalls: [{
      id: 'alternative',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 2,
        language: 'de',
        ingredients: [{
          name: 'Tomate',
          quantity: 2,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-tomato',
        }],
        steps: cookStep(0),
        notes: null,
        warnings: [],
      }),
    }],
    providerContent: 'Hier ist ein anderer Entwurf.',
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Reicht der Vorrat für dieses Rezept?',
    history: [],
    includeHouseholdContext: true,
    pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
    recipeShoppingMode: 'inventory_only',
  }));
  assertEquals(response.status, 200);
  const { result } = await response.json();
  assertEquals(result.proposals, []);
  assertEquals(result.recipeReferences[0].inventory[0].recipeQuantity, 1);
  assertEquals(result.toolTrace.includes('propose_recipe'), false);
});

Deno.test('a recipe page cannot bypass stock-only checks or replace an unrelated request', async () => {
  for (
    const [message, recipeShoppingMode, status] of [
      ['Check this recipe against our stock.', 'inventory_only', 422],
      ['Suggest a new recipe for dinner.', 'shopping_allowed', 502],
      ['Prüfe dieses Rezept ohne Tomate.', 'shopping_allowed', 502],
    ] as const
  ) {
    const { handler, refunds } = setup({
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
    assertEquals(refunds.length, 1);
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
        language: 'de',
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
          { action: 'prepare', ingredientIndexes: [0] },
          { action: 'cook', ingredientIndexes: [0, 1] },
        ],
        notes: null,
        warnings: [],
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
      'Gare Tomate, bis die Zutaten vollständig durchgegart sind. Rühre dann Ei in die Mischung ein und gare es, bis es gerade gestockt ist.',
    ],
    notes: null,
    warnings: [],
  }]);
  assertEquals(body.result.toolTrace, ['propose_recipe']);
  assertStringIncludes(calls[0].system, 'propose_recipe');
  assertStringIncludes(calls[0].system, 'inventoryLotId');
});

Deno.test('links Qwen null lot references by unique exact name before checking shopping amounts', async () => {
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
    modelOverridesEnabled: true,
    providerToolCalls: [{
      id: 'qwen-recipe-call',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 2,
        language: 'de',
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
        steps: cookStep(0, 1, 2, 3),
        notes: null,
        warnings: [],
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
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
  }));

  assertEquals(response.status, 200);
  assertEquals(calls[0]?.provider, 'groq');
  assertEquals(calls[0]?.model, 'qwen/qwen3.8-27b');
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
        language: 'de',
        ingredients: [{
          name: 'Tomate',
          quantity: 1,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-tomato',
        }],
        steps: cookStep(0),
        notes: null,
        warnings: [],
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

Deno.test('assistant recipe proposal warns when food rules cannot be fully checked', async () => {
  const { handler } = setup({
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
      id: 'recipe-call-rules',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: null,
        language: 'de',
        ingredients: [{
          name: 'Tomate',
          quantity: 1,
          unit: 'piece',
          confidence: 'low',
          inventoryLotId: 'lot-tomato',
        }],
        steps: cookStep(0),
        notes: 'Reste verwerten.',
        warnings: ['Mengen sind geschätzt.'],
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
  const proposal = body.result.proposals[0];
  assertEquals(proposal.kind, 'recipe_proposal.v1');
  assertEquals(proposal.servings, null);
  assertEquals(proposal.notes, null);
  assertEquals(proposal.warnings, [
    'Die Zutaten konnten nicht vollständig mit den hinterlegten Lebensmittelregeln aller Mitessenden abgeglichen werden. Prüfe den Entwurf vor dem Speichern.',
  ]);
  assertStringIncludes(body.result.text, 'Rezeptentwurf');
});

Deno.test('recipe rendering improves the potato example in both languages and shopping modes', async () => {
  const baselineIngredients = [
    'Kartoffeln',
    'Karotten',
    'Zwiebeln',
    'Olivenöl',
    'Eier',
    'Salz',
    'Schwarzgeriebener Pfeffer',
  ];
  const oldDraft = {
    language: 'de' as const,
    title: 'Kartoffeln, Karotten',
    ingredientNames: baselineIngredients,
    steps: [
      'Bereite Kartoffeln, Karotten, Zwiebeln vor.',
      'Schneide Zwiebeln, Karotten, Kartoffeln klein.',
      'Erhitze Olivenöl.',
      'Gare Zwiebeln, Karotten, Olivenöl, bis alles gar ist.',
      'Vermische Kartoffeln, Salz, Schwarzgeriebener Pfeffer.',
      'Gare Kartoffeln, Karotten, Zwiebeln, Olivenöl, Eier, Salz, Schwarzgeriebener Pfeffer, bis alles gar ist.',
      'Serviere Kartoffeln, Karotten, Zwiebeln, Olivenöl, Eier, Salz, Schwarzgeriebener Pfeffer.',
    ],
  };
  assertEquals(measureRecipeDraftQuality(oldDraft), {
    hasDishTitle: false,
    concreteStepCount: 0,
    observableDonenessCueCount: 0,
    completeIngredientListStepCount: 2,
  });

  const stepActions = [
    { action: 'prepare', ingredientIndexes: [0, 1, 2] },
    { action: 'chop', ingredientIndexes: [2, 1, 0] },
    { action: 'heat', ingredientIndexes: [3] },
    { action: 'cook', ingredientIndexes: [2, 1, 3] },
    { action: 'mix', ingredientIndexes: [0, 5, 6] },
    { action: 'cook', ingredientIndexes: [0, 1, 2, 3, 4, 5, 6] },
    { action: 'serve', ingredientIndexes: [0, 1, 2, 3, 4, 5, 6] },
  ];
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
        language,
        ingredients: sourceIngredients.map((ingredient, index) => ({
          ...ingredient,
          confidence: 'high',
          inventoryLotId: index < stockedCount ? `${language}-lot-${index}` : null,
        })),
        steps: stepActions,
        notes: null,
        warnings: [],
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
      const proposal = body.result.proposals[0];
      const ingredientNames = proposal.ingredients.map((ingredient: { name: string }) =>
        ingredient.name
      );
      const quality = measureRecipeDraftQuality({
        language,
        title: proposal.title,
        steps: proposal.steps,
        ingredientNames,
      });

      assertEquals(proposal.kind, 'recipe_proposal.v1');
      assertEquals(quality, {
        hasDishTitle: true,
        concreteStepCount: 5,
        observableDonenessCueCount: 3,
        completeIngredientListStepCount: 0,
      });
      assertEquals(
        proposal.steps.at(-2),
        language === 'de'
          ? 'Gare Kartoffeln, Karotten und Zwiebeln in der Pfanne, bis die Zutaten vollständig durchgegart sind. Rühre dann Eier in die Mischung ein und gare sie, bis sie gerade gestockt sind.'
          : 'Cook Potatoes, Carrots and Onions in the pan until the ingredients are cooked through. Then stir Eggs into the mixture and cook until just set.',
      );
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

Deno.test('stock-only recipe steps are rendered from indexed ingredients', async () => {
  const { handler } = setup({
    providerToolCalls: [{
      id: 'stock-recipe',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 1,
        language: 'de',
        ingredients: [{
          name: 'Tomate',
          quantity: 1,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-tomato',
        }],
        steps: [
          { action: 'prepare', ingredientIndexes: [0] },
          { action: 'cook', ingredientIndexes: [0] },
        ],
        notes: 'Füge Pfeffer hinzu.',
        warnings: ['Pfeffer hinzufügen.'],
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
    message: 'Koche nur mit meinem Vorrat.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'inventory_only',
  }));
  const body = await response.json();
  const proposal = body.result.proposals[0];

  assertEquals(response.status, 200);
  assertEquals(proposal.steps, [
    'Bereite Tomate vor.',
    'Gare Tomate vollständig durch und prüfe die dickste Stelle.',
  ]);
  assertEquals(proposal.notes, null);
  assertEquals(proposal.warnings, []);
  assertEquals(JSON.stringify(proposal).includes('Pfeffer'), false);
});

Deno.test('shopping recipes keep exact stock deficits and discard unlisted food prose', async () => {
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
        language: 'de',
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
        steps: cookStep(0, 1, 2),
        notes: 'Als Beilage passt Salat mit Gurke oder Schinken.',
        warnings: ['Salz nach Geschmack hinzufügen.'],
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
    'Gare Blattspinat und Brokkoli, bis die Zutaten vollständig durchgegart sind. Rühre dann Eier in Blattspinat und Brokkoli ein und gare sie, bis sie gerade gestockt sind.',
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
        language: 'de',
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
        steps: cookStep(0, 1, 2, 3, 4, 5),
        notes: null,
        warnings: [],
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
      language: 'de',
      ingredients,
      steps: cookStep(...ingredients.map((_, index) => index)),
      notes: null,
      warnings: [],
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

  const unusedSpinach = makeDraft(2, 150);
  unusedSpinach.steps = cookStep(0);
  for (
    const draft of [
      makeDraft(1, 150),
      makeDraft(2),
      makeDraft(2, 150, false),
      unusedSpinach,
    ]
  ) {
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
          language: 'de',
          ingredients: [{
            name: 'Blattspinat',
            quantity: 150,
            unit: 'g',
            confidence: 'high',
            inventoryLotId: 'lot-spinach',
          }],
          steps: cookStep(0),
          notes: null,
          warnings: [],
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
        language: 'de',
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
        steps: cookStep(0, 1),
        notes: null,
        warnings: [],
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

Deno.test('recipe modes reject excluded eggs and requested ingredients unused in steps', async () => {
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
          steps: cookStep(0, 1),
        },
        {
          message: 'Schlage ein Gericht mit 2 Eiern und 150 g Blattspinat vor.',
          steps: cookStep(0),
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
            language: 'de',
            ingredients,
            steps: scenario.steps,
            notes: null,
            warnings: [],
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
          language: 'de',
          ingredients: [ingredients[1]],
          steps: cookStep(0),
          notes: null,
          warnings: [],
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
        language: 'en',
        ingredients,
        steps: cookStep(...ingredients.map((_, index) => index)),
        notes: null,
        warnings: [],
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

Deno.test('recipe modes count and reference every occurrence of a requested ingredient', async () => {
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
    for (const steps of [cookStep(0), cookStep(0, 1)]) {
      const configured = setup({
        context,
        providerToolCalls: [{
          id: 'duplicate-requested-eggs',
          name: 'propose_recipe',
          arguments: JSON.stringify({
            servings: 1,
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
                name: 'Eier',
                quantity: 3,
                unit: 'piece',
                confidence: 'high',
                inventoryLotId: 'lot-eggs',
              },
            ],
            steps,
            notes: null,
            warnings: [],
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
  }
});

Deno.test('shopping mode rejects free-text steps that can add unlisted foods', async () => {
  const configured = setup({
    providerToolCalls: [{
      id: 'free-text-shopping-recipe',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 1,
        language: 'de',
        ingredients: [{
          name: 'Tomate',
          quantity: 1,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-tomato',
        }],
        steps: ['Salze die Tomaten und serviere sie mit Salat.'],
        notes: 'Mit Schinken servieren.',
        warnings: [],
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
    message: 'Schlage ein Tomatengericht vor.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  const body = await response.json();

  assertEquals(response.status, 502);
  assertEquals(body.error, 'invalid_recipe_proposal');
  assertEquals(body.result, undefined);
  assertEquals(configured.refunds.length, 1);
  for (const extra of ['Salz', 'Salat', 'Schinken']) {
    assertEquals(JSON.stringify(body).includes(extra), false);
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
        language: 'de',
        ingredients: [{
          name: 'Eier',
          quantity: 2,
          unit: 'Stück',
          confidence: 'high',
          inventoryLotId: 'lot-eggs',
        }],
        steps: cookStep(0),
        notes: 'Die Eier sind abgelaufen.',
        warnings: ['Mindesthaltbarkeitsdatum überschritten: Eier (2026-12-13).'],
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

Deno.test('shopping recipe warnings contain only server-verified food and expiry warnings', async () => {
  const warnings = Array.from({ length: 20 }, (_, index) => `Modellhinweis ${index + 1}.`);
  const { handler } = setup({
    context: {
      ...CONTEXT,
      foodRules: {
        allergies: ['Nüsse'],
        allergyCodes: ['tree_nuts'],
        intolerances: [],
        avoidFoods: [],
        updatedAt: 'rules-v1',
      },
      inventory: {
        ...CONTEXT.inventory,
        lots: [{ ...CONTEXT.inventory.lots[0]!, bestBefore: '2026-08-31' }],
      },
    },
    providerToolCalls: [{
      id: 'warning-recipe',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 1,
        language: 'de',
        ingredients: [{
          name: 'Tomate',
          quantity: 1,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-tomato',
        }],
        steps: cookStep(0),
        notes: null,
        warnings,
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Entwurf bereit.',
      suggestions: [],
    }),
  });
  const response = await handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Erstelle ein Tomatenrezept.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  const body = await response.json();
  const proposal = body.result.proposals[0];

  assertEquals(response.status, 200);
  assertEquals(proposal.warnings.length, 2);
  assertStringIncludes(proposal.warnings[0], 'Tomate (2026-08-31)');
  assertStringIncludes(proposal.warnings[1], 'Lebensmittelregeln');
  assertStringIncludes(body.result.text, 'nicht vollständig gegen alle Lebensmittelregeln');
  assertEquals(
    body.result.text,
    'Ich habe einen Rezeptentwurf vorbereitet. Er konnte nicht vollständig gegen alle Lebensmittelregeln geprüft werden. Prüfe ihn vor dem Speichern.',
  );
});

Deno.test('assistant rejects invalid recipe proposals', async () => {
  const validRecipe = {
    servings: 2,
    language: 'de',
    ingredients: [{ name: 'Tomate', quantity: 2, unit: 'Stück', confidence: 'high' }],
    steps: cookStep(0),
    notes: null,
    warnings: [],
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
    { ...validRecipe, notes: 'x'.repeat(2001) },
    { ...validRecipe, warnings: [''] },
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

Deno.test('recipe revisions return only the final valid draft and reject corrupt final text', async () => {
  const draft = {
    servings: 2,
    language: 'de',
    ingredients: [{
      name: 'Tomate',
      quantity: 2,
      unit: 'piece',
      confidence: 'high',
      inventoryLotId: 'lot-tomato',
    }],
    steps: cookStep(0),
    notes: null as string | null,
    warnings: [],
  };
  const brokenDrafts = [
    { ...draft, title: '/>[{&[{' },
    { ...draft, title: '> [{' },
    { ...draft, title: '> {&[{&[{&;([{&) & {Einfache Tomatensauce, 2 Portionen' },
    { ...draft, steps: ['}>[{Tomaten erhitzen.'] },
    { ...draft, steps: ['> {Tomaten erhitzen.'] },
    { ...draft, notes: '> {Mit Kräutern servieren.' },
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
  for (const sameRound of [true, false]) {
    const revisions = [
      { ...draft, title: 'Erster Entwurf' },
      ...brokenDrafts.slice(0, 3),
      draft,
    ].map(toolCall);
    const configured = setup({
      providerToolRounds: sameRound ? [revisions] : revisions.map((call) => [call]),
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Rohe Prosa darf nicht erscheinen.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request(payload));
    const body = await response.json();
    assertEquals(response.status, 200);
    assertEquals(body.result.proposals.length, 1);
    assertEquals(body.result.proposals[0].title, 'Gericht mit Tomate');
    assertEquals(body.result.proposals[0].steps, [
      'Gare Tomate vollständig durch und prüfe die dickste Stelle.',
    ]);
    assertEquals(body.result.text.includes('Rohe Prosa'), false);
    assertEquals(configured.refunds.length, 0);
  }
  for (const broken of brokenDrafts) {
    const configured = setup({
      providerToolRounds: [[toolCall(draft, 0)], [toolCall(broken, 1)]],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Nimm stattdessen 3 Stück Eier.',
        suggestions: [],
      }),
    });
    const response = await configured.handler(request(payload));
    assertEquals(response.status, 502);
    assertEquals(await response.json(), { error: 'invalid_recipe_proposal' });
    assertEquals(configured.refunds.length, 1);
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
      message: 'Koche etwas.',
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
              inventoryLotId: { type: ['string', 'null'] },
            },
            required: ['name', 'quantity', 'unit', 'confidence', 'inventoryLotId'],
          },
        },
      },
    });
    const prompt = configured.calls[0].system;
    assertStringIncludes(prompt, 'Rezeptmenge und Einheit sind immer konkret und niemals null.');
    assertEquals(prompt.includes('Unbekannte Rezeptmengen bleiben null'), false);
    assertEquals(prompt.includes('erfinde nur aus Vorratszutaten'), false);
    assertStringIncludes(tool.function.description, 'Verwende request.language');
    assertStringIncludes(
      prompt,
      'Erzeuge einen kurzen Gerichtstitel aus einer erlaubten Kochmethode und den referenzierten Hauptzutaten.',
    );
    assertStringIncludes(
      prompt,
      'Jeder Schritt nutzt eine erlaubte Aktion und exakte Zutatenindizes.',
    );
    assertStringIncludes(prompt, 'Der Server gibt nur sichere Gatewaywarnungen aus.');
    const properties = tool.function.parameters.properties as Record<string, unknown>;
    const required = tool.function.parameters.required as string[];
    assertEquals('title' in properties, false);
    assertEquals(required.includes('title'), false);
    assertObjectMatch(tool.function.parameters, {
      properties: {
        language: { type: 'string', enum: ['de'] },
        steps: {
          items: {
            type: 'object',
            properties: {
              action: {
                type: 'string',
                enum: [
                  'prepare',
                  'chop',
                  'peel',
                  'grate',
                  'mix',
                  'heat',
                  'cook',
                  'dice',
                  'slice',
                  'pan_fry',
                  'scramble_eggs',
                  'bake',
                  'simmer',
                  'serve',
                ],
              },
              ingredientIndexes: {
                type: 'array',
                minItems: 1,
                uniqueItems: true,
                items: { type: 'integer', minimum: 0, maximum: 59 },
              },
            },
            required: ['action', 'ingredientIndexes'],
          },
        },
        notes: { type: 'null' },
        warnings: { type: 'array', maxItems: 0 },
      },
    });
    if (recipeShoppingMode === 'shopping_allowed') {
      assertStringIncludes(prompt, 'Nur inventoryLotId ist bei zusätzlichen Zutaten null.');
      assertStringIncludes(
        prompt,
        'Ohne Lebensmittelregeln dürfen im erlaubten Einkaufsmodus zusätzliche Zutaten vorkommen.',
      );
    } else {
      assertStringIncludes(prompt, 'Jede Zutat braucht eine exakte inventoryLotId');
      assertStringIncludes(prompt, 'Keine zusätzlichen Zutaten');
    }
  }
});

Deno.test('recipe titles use referenced ingredients and reject provider titles in both modes', async () => {
  for (const recipeShoppingMode of ['inventory_only', 'shopping_allowed'] as const) {
    const args = {
      servings: 1,
      language: 'de',
      ingredients: [{
        name: 'Tomate',
        quantity: 1,
        unit: 'piece',
        confidence: 'high',
        inventoryLotId: 'lot-tomato',
      }],
      steps: cookStep(0),
      notes: null,
      warnings: [],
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
    assertEquals(validBody.result.proposals[0].title, 'Gericht mit Tomate');

    const malicious = setup({
      providerToolCalls: [{
        id: 'provider-title',
        name: 'propose_recipe',
        arguments: JSON.stringify({ ...args, title: 'Schinkenpfanne' }),
      }],
      providerContent: JSON.stringify({
        kind: 'assistant_reply.v1',
        text: 'Der Entwurf ist bereit.',
        suggestions: [],
      }),
    });
    const maliciousResponse = await malicious.handler(request({
      skill: 'fam-assistant',
      householdId: 'household-1',
      message: 'Schlage ein Tomatengericht vor.',
      history: [],
      includeHouseholdContext: true,
      recipeShoppingMode,
    }));

    const maliciousBody = await maliciousResponse.json();
    // Stock-only failures use the unavailable response. Shopping failures expose
    // an invalid provider draft. Both paths refund the single pre-provider booking.
    assertEquals(maliciousResponse.status, recipeShoppingMode === 'inventory_only' ? 422 : 502);
    assertEquals(
      maliciousBody.error,
      recipeShoppingMode === 'inventory_only'
        ? 'inventory_recipe_unavailable'
        : 'invalid_recipe_proposal',
    );
    assertEquals(malicious.bookings.length, 1);
    assertEquals(malicious.bookings[0]?.action, 'suggestion');
    assertEquals(malicious.refunds, [{
      requestId: malicious.bookings[0]?.requestId,
      subscriberUserId: 'subscriber-1',
    }]);
  }
});

Deno.test('recipe rejection diagnostics expose bounded codes without recipe data', async () => {
  const marker = 'PRIVATE_RECIPE_DETAIL';
  const draft = {
    servings: 1,
    language: 'de',
    ingredients: [{
      name: 'Tomate',
      quantity: 1,
      unit: 'piece',
      confidence: 'high',
      inventoryLotId: 'lot-tomato',
    }],
    steps: cookStep(0),
    notes: marker,
    warnings: [],
  };
  const ingredient = draft.ingredients[0];
  const cases: Array<{
    args: unknown;
    reason: string;
  }> = [
    { args: { ...draft, title: `> {${marker}` }, reason: 'recipe_arguments_invalid' },
    { args: { ...draft, steps: [`}>[{${marker}`] }, reason: 'recipe_steps_invalid' },
    { args: { ...draft, notes: `> {${marker}` }, reason: 'recipe_notes_invalid' },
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
        message: 'Koche etwas.',
        history: [],
        includeHouseholdContext: true,
        recipeShoppingMode: 'shopping_allowed',
      }));
      assertEquals(response.status, 502);
      assertEquals(await response.json(), { error: 'invalid_recipe_proposal' });
      assertEquals(configured.refunds.length, 1);
      assertEquals(logs.filter((line) => line.includes('recipe_proposal_rejected')), [
        JSON.stringify({ event: 'recipe_proposal_rejected', reason: entry.reason }),
      ]);
      assertEquals(logs.join('\n').includes(marker), false);
      if (entry.args !== undefined) {
        assertEquals(configured.calls[1].toolResults, [JSON.stringify({ error: entry.reason })]);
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
    logs.at(-1),
    JSON.stringify({ event: 'recipe_proposal_rejected', reason: 'arguments_too_large' }),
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
  const configured = setup({
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'Ich habe die Zutaten für die Einkaufsliste vorgemerkt.',
      suggestions: [],
    }),
  });
  const response = await configured.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    message: 'Setze die Zutaten fürs Tomatenrezept auf die Einkaufsliste',
    history: [],
    includeHouseholdContext: true,
  }));

  assertEquals(response.status, 200);
  assertEquals(configured.calls.length, 1);
  assertEquals(configured.bookings.length, 1);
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
          language: 'de',
          ingredients: entry.ingredients,
          steps: cookStep(0),
          notes: null,
          warnings: [],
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
      [
        { id: 'inventory-call', name: 'get_inventory', arguments: '{}' },
        { id: 'recipe-call', name: 'search_recipes', arguments: '{"query":"Abendessen"}' },
      ],
      [{
        id: 'draft-call',
        name: 'propose_recipe',
        arguments: JSON.stringify({
          servings: 1,
          language: 'de',
          ingredients: [{
            name: 'Tomate',
            quantity: 1,
            unit: 'piece',
            confidence: 'high',
            inventoryLotId: 'lot-tomato',
          }],
          steps: [{ action: 'cook', ingredientIndexes: [0] }],
          notes: null,
          warnings: [],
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
  assertStringIncludes(
    calls[0].system,
    'Nutze bei leerer Rezeptsuche propose_recipe gemäß der Einkaufswahl.',
  );
  assertStringIncludes(calls[0].system, '"foodRules":{"active":false,"coverageStatus":"clear"}');
  assertStringIncludes(calls[1].transcript, 'Tomate');
  assertStringIncludes(calls[2].transcript, 'Tomate');
  const body = await response.json();
  assertEquals(body.result.text, 'Rezeptentwurf erstellt. Noch nicht gespeichert.');
  assertEquals(body.result.proposals[0].steps, [
    'Gare Tomate vollständig durch und prüfe die dickste Stelle.',
  ]);
  assertEquals(body.result.toolTrace, ['get_inventory', 'search_recipes', 'propose_recipe']);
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
          language: 'en',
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
          steps: cookStep(0, 1),
          notes: null,
          warnings: [],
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
        language: 'en',
        ingredients: [{
          name: 'Tomato',
          quantity: 1,
          unit: 'piece',
          confidence: 'high',
          inventoryLotId: 'lot-tomato',
        }],
        steps: cookStep(0),
        notes: null,
        warnings: [],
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

  const ruleContext: GatewayCookingContext = {
    ...CONTEXT,
    inventory: { ...CONTEXT.inventory, lots: [] },
    foodRules: {
      allergies: ['Peanuts'],
      allergyCodes: ['peanuts'],
      intolerances: [],
      avoidFoods: [],
      updatedAt: 'rules-v1',
    },
  };
  const ruleCheckedRecipe = setup({
    context: ruleContext,
    providerToolCalls: [{
      id: 'english-rule-check-recipe',
      name: 'propose_recipe',
      arguments: JSON.stringify({
        servings: 1,
        language: 'en',
        ingredients: [{
          name: 'Broccoli',
          quantity: 150,
          unit: 'g',
          confidence: 'high',
          inventoryLotId: null,
        }],
        steps: cookStep(0),
        notes: null,
        warnings: [],
      }),
    }],
    providerContent: JSON.stringify({
      kind: 'assistant_reply.v1',
      text: 'The draft is ready.',
      suggestions: [],
      language: 'en',
    }),
  });
  const ruleCheckedResponse = await ruleCheckedRecipe.handler(request({
    skill: 'fam-assistant',
    householdId: 'household-1',
    language: 'en',
    message: 'Suggest a broccoli dish.',
    history: [],
    includeHouseholdContext: true,
    recipeShoppingMode: 'shopping_allowed',
  }));
  assertEquals(ruleCheckedResponse.status, 200);
  assertEquals(
    (await ruleCheckedResponse.json()).result.proposals[0].warnings[0],
    "The ingredients could not be fully checked against everyone's saved food rules. Review the draft before saving.",
  );
});
