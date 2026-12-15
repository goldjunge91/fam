import { assertEquals } from 'jsr:@std/assert@1';

import { AI_GATEWAY_FLOWS, GROQ_RECIPE_MODEL } from './config.ts';
import { createGroqAudioTranscriber, createProviderCompleter } from './providers.ts';

function okResponse(overrides: Record<string, unknown> = {}): Response {
  return new Response(
    JSON.stringify({
      choices: [{ message: { content: 'Antwort vom Modell' } }],
      usage: { prompt_tokens: 12, completion_tokens: 7, total_tokens: 19 },
      ...overrides,
    }),
    { status: 200 },
  );
}

Deno.test('sends public media URLs to Groq Whisper and accepts silence', async () => {
  let url = '';
  let init: RequestInit | undefined;
  const transcribe = createGroqAudioTranscriber({
    groqKey: 'groq-test-key',
    groqBaseUrl: 'https://groq.example/openai/v1/',
  }, (nextUrl, nextInit) => {
    url = String(nextUrl);
    init = nextInit;
    return Promise.resolve(new Response(JSON.stringify({ text: ' Rezept gesprochen. ' })));
  });

  assertEquals(await transcribe('https://scontent.cdninstagram.com/reel.mp4'), {
    ok: true,
    text: 'Rezept gesprochen.',
  });
  assertEquals(url, 'https://groq.example/openai/v1/audio/transcriptions');
  assertEquals(new Headers(init?.headers).get('authorization'), 'Bearer groq-test-key');
  assertEquals(new Headers(init?.headers).get('content-type'), null);
  const form = init?.body;
  assertEquals(form instanceof FormData, true);
  if (!(form instanceof FormData)) return;
  assertEquals(form.get('url'), 'https://scontent.cdninstagram.com/reel.mp4');
  assertEquals(form.get('model'), 'whisper-large-v3-turbo');
  assertEquals(form.get('response_format'), 'json');

  const silent = createGroqAudioTranscriber(
    { groqKey: 'groq-test-key' },
    () => Promise.resolve(new Response(JSON.stringify({ text: '   ' }))),
  );
  assertEquals(await silent('https://scontent.cdninstagram.com/music.mp4'), {
    ok: true,
    text: null,
  });
});

Deno.test('maps Groq Whisper configuration and upstream failures without leaking bodies', async () => {
  let called = false;
  const missingKey = createGroqAudioTranscriber({}, () => {
    called = true;
    return Promise.resolve(new Response(JSON.stringify({ text: 'private' })));
  });
  assertEquals(await missingKey('https://scontent.cdninstagram.com/reel.mp4'), {
    ok: false,
    status: 503,
    error: 'groq_transcription_not_configured',
  });
  assertEquals(called, false);

  for (
    const [upstreamStatus, status, error] of [
      [429, 429, 'groq_transcription_rate_limited'],
      [400, 422, 'groq_transcription_rejected'],
      [500, 502, 'groq_transcription_unavailable'],
    ] as const
  ) {
    const transcribe = createGroqAudioTranscriber(
      { groqKey: 'groq-test-key' },
      () => Promise.resolve(new Response('private upstream body', { status: upstreamStatus })),
    );
    assertEquals(await transcribe('https://scontent.cdninstagram.com/reel.mp4'), {
      ok: false,
      status,
      error,
    });
  }

  const malformed = createGroqAudioTranscriber(
    { groqKey: 'groq-test-key' },
    () => Promise.resolve(new Response(JSON.stringify({ text: 42 }))),
  );
  assertEquals(await malformed('https://scontent.cdninstagram.com/reel.mp4'), {
    ok: false,
    status: 502,
    error: 'groq_transcription_invalid_response',
  });
});

Deno.test('sends OpenRouter requests with existing JSON mode and attribution headers', async () => {
  let url = '';
  let init: RequestInit | undefined;
  const complete = createProviderCompleter({
    defaultProvider: 'openrouter',
    openRouterKey: 'openrouter-test-key',
    openRouterBaseUrl: 'https://openrouter.example/api/v1/',
    openRouterSiteUrl: 'https://fam.example',
    openRouterSiteName: 'fam',
  }, (nextUrl, nextInit) => {
    url = String(nextUrl);
    init = nextInit;
    return Promise.resolve(okResponse());
  });

  const result = await complete({
    flow: AI_GATEWAY_FLOWS.assistant,
    model: 'z-ai/glm-5.3-flash',
    messages: [{ role: 'user', content: 'Hallo' }],
  });

  assertEquals(url, 'https://openrouter.example/api/v1/chat/completions');
  assertEquals(new Headers(init?.headers).get('authorization'), 'Bearer openrouter-test-key');
  assertEquals(new Headers(init?.headers).get('HTTP-Referer'), 'https://fam.example');
  assertEquals(new Headers(init?.headers).get('X-Title'), 'fam');
  assertEquals(JSON.parse(String(init?.body)), {
    model: 'z-ai/glm-5.3-flash',
    messages: [{ role: 'user', content: 'Hallo' }],
    max_tokens: 1536,
    response_format: { type: 'json_object' },
    usage: { include: true },
  });
  assertEquals(result.ok, true);
  if (result.ok) {
    assertEquals(result.model, 'z-ai/glm-5.3-flash');
    assertEquals(result.content, 'Antwort vom Modell');
    assertEquals(result.usage, { prompt_tokens: 12, completion_tokens: 7, total_tokens: 19 });
  }
});

Deno.test('hides Groq Qwen reasoning for opted-in JSON completions and keeps dedicated reasoning out of content', async () => {
  let requestBody = '';
  const complete = createProviderCompleter({
    defaultProvider: 'groq',
    groqKey: 'groq-test-key',
  }, (_url, init) => {
    requestBody = String(init?.body);
    return Promise.resolve(okResponse({
      choices: [{
        message: {
          content: '{"kind":"recipe_import_draft.v1"}',
          reasoning: 'private schema deliberation',
        },
      }],
    }));
  });

  const result = await complete({
    flow: AI_GATEWAY_FLOWS.recipeImport,
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
    messages: [{ role: 'user', content: 'Extrahiere das Rezept.' }],
  });

  const body = JSON.parse(requestBody) as Record<string, unknown>;
  assertEquals(body.response_format, { type: 'json_object' });
  assertEquals(body?.reasoning_format, 'hidden');
  assertEquals(body?.reasoning_effort, 'none');
  assertEquals(result.ok, true);
  if (result.ok) {
    assertEquals(result.content, '{"kind":"recipe_import_draft.v1"}');
  }
});

Deno.test('hides Groq Qwen reasoning for explicit JSON completions', async () => {
  let requestBody = '';
  const recipeContent = JSON.stringify({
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
  });
  const complete = createProviderCompleter({
    defaultProvider: 'groq',
    groqKey: 'groq-test-key',
  }, (_url, init) => {
    requestBody = String(init?.body);
    const body = JSON.parse(requestBody) as Record<string, unknown>;
    const hasExpectedReasoningControls = body.reasoning_format === 'hidden' &&
      body.reasoning_effort === 'none';
    return Promise.resolve(okResponse({
      choices: [{
        message: hasExpectedReasoningControls
          ? { content: recipeContent }
          : { content: null, reasoning: 'private schema deliberation' },
      }],
    }));
  });

  const result = await complete({
    flow: AI_GATEWAY_FLOWS.cookingFromInventory,
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
    messages: [{ role: 'user', content: 'Was kann ich aus dem Vorrat kochen?' }],
    responseFormat: 'json_object',
  });

  const body = JSON.parse(requestBody) as Record<string, unknown>;
  assertEquals(body.response_format, { type: 'json_object' });
  assertEquals(body.reasoning_format, 'hidden');
  assertEquals(body.reasoning_effort, 'none');
  assertEquals(body.max_completion_tokens, 4_096);
  assertEquals('tools' in body, false);
  assertEquals(result.ok, true);
  if (result.ok) {
    assertEquals(result.content, recipeContent);
  }
});

Deno.test('keeps Groq Qwen reasoning controls off for ordinary JSON completions', async () => {
  let requestBody = '';
  const complete = createProviderCompleter({
    defaultProvider: 'groq',
    groqKey: 'groq-test-key',
  }, (_url, init) => {
    requestBody = String(init?.body);
    return Promise.resolve(okResponse());
  });

  await complete({
    flow: AI_GATEWAY_FLOWS.assistant,
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
    messages: [{ role: 'user', content: 'Was ist noch im Vorrat?' }],
  });

  const body = JSON.parse(requestBody) as Record<string, unknown>;
  assertEquals(body.response_format, { type: 'json_object' });
  assertEquals('reasoning_format' in body, false);
  assertEquals('reasoning_effort' in body, false);
});

Deno.test('serializes the explicit JSON mode marker as an object', async () => {
  let requestBody = '';
  const complete = createProviderCompleter({
    defaultProvider: 'groq',
    groqKey: 'groq-test-key',
  }, (_url, init) => {
    requestBody = String(init?.body);
    return Promise.resolve(okResponse());
  });

  await complete({
    flow: AI_GATEWAY_FLOWS.assistant,
    provider: 'groq',
    model: 'openai/gpt-oss-120b',
    messages: [{ role: 'user', content: 'Gib JSON zurück.' }],
    responseFormat: 'json_object',
  });

  const body = JSON.parse(requestBody) as Record<string, unknown>;
  assertEquals(body.response_format, { type: 'json_object' });
});

Deno.test('routes Groq tool calls through its OpenAI-compatible endpoint and token parameter', async () => {
  let url = '';
  let init: RequestInit | undefined;
  const complete = createProviderCompleter({
    defaultProvider: 'openrouter',
    groqKey: 'groq-test-key',
  }, (nextUrl, nextInit) => {
    url = String(nextUrl);
    init = nextInit;
    return Promise.resolve(okResponse({
      choices: [{
        message: {
          content: null,
          tool_calls: [{
            id: 'call-1',
            type: 'function',
            function: { name: 'get_inventory', arguments: '{}' },
          }],
        },
      }],
    }));
  });

  const result = await complete({
    flow: AI_GATEWAY_FLOWS.assistant,
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
    messages: [{ role: 'user', content: 'Was ist noch im Vorrat?' }],
    tools: [{
      type: 'function',
      function: {
        name: 'get_inventory',
        description: 'Read inventory',
        parameters: {},
      },
    }],
    parallelToolCalls: false,
  });

  assertEquals(url, 'https://api.groq.com/openai/v1/chat/completions');
  assertEquals(new Headers(init?.headers).get('authorization'), 'Bearer groq-test-key');
  const body = JSON.parse(String(init?.body));
  assertEquals(body.model, 'qwen/qwen3.8-27b');
  assertEquals(body.max_completion_tokens, 1_536);
  assertEquals('response_format' in body, false);
  assertEquals('reasoning_format' in body, false);
  assertEquals('reasoning_effort' in body, false);
  assertEquals(body.tools[0].function.name, 'get_inventory');
  assertEquals(body.tool_choice, 'auto');
  assertEquals(body.parallel_tool_calls, false);
  assertEquals(result.ok, true);
  if (result.ok) {
    assertEquals(result.content, null);
    assertEquals(result.toolCalls, [{ id: 'call-1', name: 'get_inventory', arguments: '{}' }]);
  }
});

Deno.test('sends strict GPT-OSS recipes without tools or Qwen options', async () => {
  let requestBody = '';
  const messages = [{ role: 'user' as const, content: 'Frittata für zwei' }];
  const responseFormat = {
    type: 'json_schema',
    json_schema: {
      name: 'recipe',
      strict: true,
      schema: {
        type: 'object',
        properties: { title: { type: 'string' } },
        required: ['title'],
        additionalProperties: false,
      },
    },
  };
  const complete = createProviderCompleter({
    defaultProvider: 'groq',
    groqKey: 'groq-test-key',
  }, (_url, init) => {
    requestBody = String(init?.body);
    return Promise.resolve(okResponse({
      choices: [{ message: { content: '{"title":"Frittata"}' } }],
    }));
  });
  const result = await complete({
    flow: AI_GATEWAY_FLOWS.assistant,
    model: GROQ_RECIPE_MODEL,
    messages,
    responseFormat,
  });
  assertEquals(JSON.parse(requestBody), {
    model: 'openai/gpt-oss-120b',
    messages,
    max_completion_tokens: 4_096,
    response_format: responseFormat,
    temperature: 0.2,
  });
  assertEquals(result.ok && result.content, '{"title":"Frittata"}');
});

Deno.test('recognizes json_validate_failed only as a format error for strict recipes', async () => {
  const complete = createProviderCompleter({
    defaultProvider: 'groq',
    groqKey: 'groq-test-key',
  }, () =>
    Promise.resolve(Response.json({
      error: { code: 'json_validate_failed', failed_generation: 'private' },
    }, { status: 400 })));
  const result = await complete({
    flow: AI_GATEWAY_FLOWS.assistant,
    messages: [{ role: 'user', content: 'Frittata' }],
    responseFormat: { type: 'json_schema', json_schema: { name: 'recipe', strict: true } },
  });
  assertEquals(result, { ok: false, status: 502, error: 'provider_invalid_json' });
});

Deno.test('requires the recipe tool only for single-tool Groq drafts', async () => {
  let requestBody = '';
  const complete = createProviderCompleter({
    defaultProvider: 'groq',
    groqKey: 'groq-test-key',
  }, (_url, init) => {
    requestBody = String(init?.body);
    return Promise.resolve(okResponse());
  });
  for (const direct of [true, false]) {
    await complete({
      flow: AI_GATEWAY_FLOWS.assistant,
      messages: [{ role: 'user', content: 'Frittata für zwei' }],
      tools: [{
        type: 'function',
        function: { name: 'propose_recipe', description: 'Recipe draft.', parameters: {} },
      }],
      parallelToolCalls: direct ? false : undefined,
    });
    const body = JSON.parse(requestBody) as Record<string, unknown>;
    assertEquals(body.tool_choice, direct ? 'required' : 'auto');
    assertEquals(body.temperature, direct ? 0.2 : undefined);
    assertEquals(body.parallel_tool_calls, direct ? false : undefined);
  }
});

Deno.test('omits JSON mode for plain text model tests and reports a missing provider key', async () => {
  let init: RequestInit | undefined;
  const withKey = createProviderCompleter({
    defaultProvider: 'groq',
    groqKey: 'groq-test-key',
  }, (_url, nextInit) => {
    init = nextInit;
    return Promise.resolve(okResponse());
  });
  const result = await withKey({
    flow: AI_GATEWAY_FLOWS.localModelTest,
    model: 'openai/gpt-oss-120b',
    messages: [{ role: 'user', content: 'Test' }],
    responseFormat: null,
  });
  assertEquals(result.ok, true);
  assertEquals('response_format' in JSON.parse(String(init?.body)), false);
  assertEquals('reasoning_format' in JSON.parse(String(init?.body)), false);
  assertEquals('reasoning_effort' in JSON.parse(String(init?.body)), false);
  assertEquals(JSON.parse(String(init?.body)).max_completion_tokens, 1024);

  let called = false;
  const withoutKey = createProviderCompleter({
    defaultProvider: 'groq',
  }, () => {
    called = true;
    return Promise.resolve(okResponse());
  });
  const missing = await withoutKey({
    flow: AI_GATEWAY_FLOWS.assistant,
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
    messages: [{ role: 'user', content: 'Test' }],
  });
  assertEquals(missing, { ok: false, status: 503, error: 'provider_not_configured' });
  assertEquals(called, false);
});

Deno.test('treats whitespace-only provider keys as unconfigured without making a network call', async () => {
  let called = false;
  for (const [provider, key] of [['openrouter', '   '], ['groq', '\t\n']] as const) {
    const complete = createProviderCompleter({
      defaultProvider: provider,
      ...(provider === 'openrouter' ? { openRouterKey: key } : { groqKey: key }),
    }, () => {
      called = true;
      return Promise.resolve(okResponse());
    });
    const result = await complete({
      flow: AI_GATEWAY_FLOWS.assistant,
      model: 'test-model',
      messages: [{ role: 'user', content: 'Test' }],
    });
    assertEquals(result, { ok: false, status: 503, error: 'provider_not_configured' });
  }
  assertEquals(called, false);
});

Deno.test('normalizes provider request failures without leaking upstream response bodies', async () => {
  const complete = createProviderCompleter({
    defaultProvider: 'groq',
    groqKey: 'groq-test-key',
  }, () => Promise.resolve(new Response('secret upstream details', { status: 401 })));

  const result = await complete({
    flow: AI_GATEWAY_FLOWS.assistant,
    model: 'qwen/qwen3.8-27b',
    messages: [{ role: 'user', content: 'Test' }],
  });
  assertEquals(result, { ok: false, status: 502, error: 'provider_request_failed' });
});

Deno.test('marks Groq rejected tool generations for one safe recovery attempt', async () => {
  const warnings: string[] = [];
  const originalWarn = console.warn;
  let requestBody = '';
  console.warn = ((...values: unknown[]) => {
    warnings.push(values.map(String).join(' '));
  }) as typeof console.warn;
  try {
    const complete = createProviderCompleter({
      defaultProvider: 'groq',
      groqKey: 'groq-test-key',
    }, (_url, init) => {
      requestBody = String(init?.body);
      return Promise.resolve(
        new Response(
          JSON.stringify({
            error: {
              message: 'Invalid tool call generated',
              type: 'invalid_request_error',
              failed_generation: {
                reason: 'Tool call arguments are not valid JSON',
                tool_call_id: 'call-1',
                attempted_arguments: 'private upstream content',
              },
            },
          }),
          { status: 400 },
        ),
      );
    });

    const result = await complete({
      flow: AI_GATEWAY_FLOWS.assistant,
      model: 'qwen/qwen3.8-27b',
      messages: [{ role: 'user', content: 'Was ist im Vorrat?' }],
      tools: [{
        type: 'function',
        function: { name: 'get_inventory', description: 'Vorrat lesen.', parameters: {} },
      }],
      requestId: 'request-17',
      attempt: 2,
    });

    assertEquals(result, {
      ok: false,
      status: 502,
      error: 'provider_request_failed',
      recoverableToolCallGeneration: true,
    });
    assertEquals(JSON.stringify(result).includes('private upstream content'), false);
    assertEquals('requestId' in JSON.parse(requestBody), false);
    assertEquals('attempt' in JSON.parse(requestBody), false);
  } finally {
    console.warn = originalWarn;
  }
  assertEquals(warnings, [JSON.stringify({
    event: 'ai_provider_request_failed',
    requestId: 'request-17',
    attempt: 2,
    provider: 'groq',
    model: 'qwen/qwen3.8-27b',
    reason: 'invalid_tool_call_generation',
    upstreamStatus: 400,
  })]);
});

Deno.test('does not retry unrelated Groq 400s as tool failures or log upstream text', async () => {
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = (line: string) => warnings.push(line);
  try {
    for (
      const body of [
        '',
        JSON.stringify({ error: { code: 'json_validate_failed', message: 'private' } }),
        JSON.stringify({
          error: {
            type: 'invalid_request_error',
            code: 'private code',
            message: 'private message',
            failed_generation: { reason: 'private reason' },
          },
        }),
      ]
    ) {
      const complete = createProviderCompleter({
        defaultProvider: 'groq',
        groqKey: 'groq-test-key',
      }, () => Promise.resolve(new Response(body, { status: 400 })));
      const result = await complete({
        flow: AI_GATEWAY_FLOWS.assistant,
        messages: [{ role: 'user', content: 'private prompt' }],
        tools: [{
          type: 'function',
          function: { name: 'get_inventory', description: 'Inventory', parameters: {} },
        }],
      });
      assertEquals(result, { ok: false, status: 502, error: 'provider_request_failed' });
    }
  } finally {
    console.warn = originalWarn;
  }
  assertEquals(warnings.map((line) => JSON.parse(line).reason), [
    'upstream_http_error',
    'invalid_json_generation',
    'invalid_request',
  ]);
  assertEquals(warnings.join('').includes('private'), false);
});

Deno.test('logs safe metadata when a successful provider response is not JSON', async () => {
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = ((...values: unknown[]) => {
    warnings.push(values.map(String).join(' '));
  }) as typeof console.warn;
  try {
    const complete = createProviderCompleter({
      defaultProvider: 'openrouter',
      openRouterKey: 'openrouter-test-key',
    }, () =>
      Promise.resolve(
        new Response('private provider response', {
          status: 200,
          headers: { 'content-type': 'text/html; data=private' },
        }),
      ));
    const result = await complete({
      flow: AI_GATEWAY_FLOWS.assistant,
      model: 'z-ai/glm-5.3-flash',
      messages: [{ role: 'user', content: 'private prompt' }],
    });
    assertEquals(result, { ok: false, status: 502, error: 'provider_invalid_response' });
  } finally {
    console.warn = originalWarn;
  }

  assertEquals(warnings.length, 1);
  assertEquals(warnings[0]?.includes('ai_provider_response_unusable'), true);
  assertEquals(warnings[0]?.includes('invalid_json'), true);
  assertEquals(warnings[0]?.includes('text/html'), true);
  assertEquals(warnings[0]?.includes('data=private'), false);
  assertEquals(warnings[0]?.includes('private prompt'), false);
  assertEquals(warnings[0]?.includes('private provider response'), false);
});

Deno.test('normalizes fetch throws and upstream status failures without exposing provider details', async () => {
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = ((...values: unknown[]) => {
    warnings.push(values.map(String).join(' '));
  }) as typeof console.warn;
  try {
    const thrown = createProviderCompleter(
      {
        defaultProvider: 'groq',
        groqKey: 'groq-test-key',
      },
      () =>
        Promise.reject(Object.assign(new Error('private upstream failure'), { name: 'private' })),
    );
    assertEquals(
      await thrown({
        flow: AI_GATEWAY_FLOWS.assistant,
        model: 'qwen/qwen3.8-27b',
        messages: [{ role: 'user', content: 'private prompt' }],
      }),
      { ok: false, status: 502, error: 'provider_unavailable' },
    );

    for (
      const [status, error] of [[429, 'provider_rate_limited'], [
        503,
        'provider_request_failed',
      ]] as const
    ) {
      const complete = createProviderCompleter({
        defaultProvider: 'openrouter',
        openRouterKey: 'openrouter-test-key',
      }, () => Promise.resolve(new Response('private upstream body', { status })));
      assertEquals(
        await complete({
          flow: AI_GATEWAY_FLOWS.assistant,
          model: 'z-ai/glm-5.3-flash',
          messages: [{ role: 'user', content: 'private prompt' }],
        }),
        { ok: false, status: 502, error },
      );
    }
  } finally {
    console.warn = originalWarn;
  }

  assertEquals(warnings, [
    JSON.stringify({
      event: 'ai_provider_request_failed',
      provider: 'groq',
      model: 'qwen/qwen3.8-27b',
      reason: 'transport_error',
    }),
    JSON.stringify({
      event: 'ai_provider_request_failed',
      provider: 'openrouter',
      model: 'z-ai/glm-5.3-flash',
      reason: 'rate_limited',
      upstreamStatus: 429,
    }),
    JSON.stringify({
      event: 'ai_provider_request_failed',
      provider: 'openrouter',
      model: 'z-ai/glm-5.3-flash',
      reason: 'upstream_http_error',
      upstreamStatus: 503,
    }),
  ]);
  assertEquals(warnings.some((warning) => warning.includes('private')), false);
});

Deno.test('fails closed for empty, non-object, and malformed tool-call responses', async () => {
  const bodies: unknown[] = [
    [],
    { choices: [] },
    { choices: [{ message: null }] },
    { choices: [{ message: { content: '' } }] },
    {
      choices: [{
        message: {
          content: null,
          tool_calls: [{ id: 'call-1', type: 'function', function: { name: 'get_inventory' } }],
        },
      }],
    },
  ];
  for (const body of bodies) {
    const complete = createProviderCompleter({
      defaultProvider: 'openrouter',
      openRouterKey: 'openrouter-test-key',
    }, () => Promise.resolve(new Response(JSON.stringify(body), { status: 200 })));
    const result = await complete({
      flow: AI_GATEWAY_FLOWS.assistant,
      model: 'z-ai/glm-5.3-flash',
      messages: [{ role: 'user', content: 'Test' }],
    });
    assertEquals(result, {
      ok: false,
      status: 502,
      error: body instanceof Array ? 'provider_invalid_response' : 'provider_empty_response',
    });
  }

  const mixedToolCalls = createProviderCompleter({
    defaultProvider: 'openrouter',
    openRouterKey: 'openrouter-test-key',
  }, () =>
    Promise.resolve(
      new Response(
        JSON.stringify({
          choices: [{
            message: {
              content: 'Fallback-Antwort',
              tool_calls: [
                { id: 'valid', function: { name: 'get_inventory', arguments: '{}' } },
                { id: 'broken', function: { name: 'get_inventory' } },
              ],
            },
          }],
        }),
        { status: 200 },
      ),
    ));
  const mixed = await mixedToolCalls({
    flow: AI_GATEWAY_FLOWS.assistant,
    model: 'z-ai/glm-5.3-flash',
    messages: [{ role: 'user', content: 'Test' }],
  });
  assertEquals(mixed, {
    ok: true,
    content: 'Fallback-Antwort',
    toolCalls: [{ id: 'valid', name: 'get_inventory', arguments: '{}' }],
    model: 'z-ai/glm-5.3-flash',
  });
});

Deno.test('preserves malformed recipe calls as ordered invalid revisions', async () => {
  for (
    const toolCalls of [
      [
        { id: 'valid-recipe', function: { name: 'propose_recipe', arguments: '{"steps":[]}' } },
        { id: 'invalid-recipe', function: { name: 'propose_recipe', arguments: null } },
      ],
      [
        { id: 'invalid-recipe', function: { name: 'propose_recipe', arguments: null } },
        { id: 'valid-recipe', function: { name: 'propose_recipe', arguments: '{"steps":[]}' } },
      ],
      [{ id: '', function: { name: 'propose_recipe', arguments: '{"steps":[]}' } }],
    ]
  ) {
    const complete = createProviderCompleter({
      defaultProvider: 'openrouter',
      openRouterKey: 'openrouter-test-key',
    }, () =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: null, tool_calls: toolCalls } }],
          }),
          { status: 200 },
        ),
      ));

    const result = await complete({
      flow: AI_GATEWAY_FLOWS.assistant,
      model: 'z-ai/glm-5.3-flash',
      messages: [{ role: 'user', content: 'Make a recipe.' }],
    });

    assertEquals(result, {
      ok: true,
      content: null,
      toolCalls: toolCalls.map((call) => ({
        id: call.id.trim().length > 0 && call.id.length <= 128 ? call.id : 'invalid-recipe-call',
        name: 'propose_recipe',
        arguments: call.id.trim().length > 0 && call.id.length <= 128
          ? call.function.arguments ?? 'null'
          : 'null',
      })),
      model: 'z-ai/glm-5.3-flash',
    });
  }
});

Deno.test('keeps provider-specific token and JSON options bounded for both providers', async () => {
  let openRouterBody: Record<string, unknown> | null = null;
  const openRouter = createProviderCompleter({
    defaultProvider: 'openrouter',
    openRouterKey: 'openrouter-test-key',
  }, (_url, init) => {
    openRouterBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return Promise.resolve(okResponse());
  });
  await openRouter({
    flow: AI_GATEWAY_FLOWS.assistant,
    model: 'ibm-granite/granite-4.2-8b',
    messages: [{ role: 'user', content: 'Test' }],
  });
  assertEquals(openRouterBody, {
    model: 'ibm-granite/granite-4.2-8b',
    messages: [{ role: 'user', content: 'Test' }],
    max_tokens: 1_536,
    response_format: { type: 'json_object' },
    usage: { include: true },
    reasoning: { enabled: false },
  });

  let groqBody: Record<string, unknown> | null = null;
  const groq = createProviderCompleter({
    defaultProvider: 'groq',
    groqKey: 'groq-test-key',
  }, (_url, init) => {
    groqBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return Promise.resolve(okResponse());
  });
  await groq({
    flow: AI_GATEWAY_FLOWS.cookingFromInventory,
    model: 'qwen/qwen3.8-27b',
    messages: [{ role: 'user', content: 'Test' }],
    responseFormat: null,
  });
  assertEquals(groqBody, {
    model: 'qwen/qwen3.8-27b',
    messages: [{ role: 'user', content: 'Test' }],
    max_completion_tokens: 4_096,
  });
});
