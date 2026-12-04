import { type BrochureScanStatus, createBrochureDispatchHandler } from './handler.ts';

const GITHUB_TOKEN = 'test-github-workflow-token';
const AUTH_HEADER = 'Bearer test-user-jwt';
const PENDING_STATUS: BrochureScanStatus = {
  requested_at: '2026-10-26T12:32:15.122062Z',
  last_successful_at: null,
  next_attempt_at: '2026-10-26T12:32:15.122062Z',
  last_error: null,
};

function assertEquals(actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}.`);
  }
}

function dispatchRequest(body: unknown, authorization: string | null = AUTH_HEADER) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (authorization !== null) headers.authorization = authorization;
  return new Request('https://project.example/functions/v1/dispatch-brochure-scan', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

Deno.test('dispatches exactly the postal code requested by an authenticated user', async () => {
  let dispatchedBody: unknown;
  const handler = createBrochureDispatchHandler({
    githubToken: GITHUB_TOKEN,
    getUserId: () => Promise.resolve('user-1'),
    requestScan: (_auth, zipCode) => {
      assertEquals(zipCode, '22043');
      return Promise.resolve({ status: PENDING_STATUS, error: null });
    },
    fetcher: (input, init) => {
      assertEquals(
        input,
        'https://api.github.com/repos/goldjunge91/fam/actions/workflows/scrape-brochures.yml/dispatches',
      );
      dispatchedBody = JSON.parse(String(init?.body));
      return Promise.resolve(new Response(null, { status: 204 }));
    },
  });

  const result = await handler(dispatchRequest({ zipCode: '22043' }));

  assertEquals(result.status, 202);
  assertEquals(await result.json(), { status: PENDING_STATUS, dispatched: true });
  assertEquals(dispatchedBody, {
    ref: 'main',
    inputs: { zip: '22043' },
  });
});

Deno.test('rejects unauthenticated requests without calling GitHub or RPC', async () => {
  let scanCalls = 0;
  let dispatchCalls = 0;
  const handler = createBrochureDispatchHandler({
    githubToken: GITHUB_TOKEN,
    getUserId: () => Promise.resolve(null),
    requestScan: () => {
      scanCalls += 1;
      return Promise.resolve({ status: PENDING_STATUS, error: null });
    },
    fetcher: () => {
      dispatchCalls += 1;
      return Promise.resolve(new Response(null, { status: 204 }));
    },
  });

  const missingHeader = await handler(dispatchRequest({ zipCode: '22043' }, null));
  const invalidUser = await handler(dispatchRequest({ zipCode: '22043' }, 'Bearer invalid'));

  assertEquals(missingHeader.status, 401);
  assertEquals(invalidUser.status, 401);
  assertEquals(scanCalls, 0);
  assertEquals(dispatchCalls, 0);
});

Deno.test('skips GitHub workflow dispatch when the postal code is already fresh', async () => {
  let dispatchCalls = 0;
  const freshStatus: BrochureScanStatus = {
    requested_at: '2026-10-26T12:32:15.122062Z',
    last_successful_at: '2026-10-26T12:32:16.000000Z',
    next_attempt_at: '2026-10-26T12:32:16.000000Z',
    last_error: null,
  };
  const handler = createBrochureDispatchHandler({
    githubToken: GITHUB_TOKEN,
    getUserId: () => Promise.resolve('user-1'),
    requestScan: () => Promise.resolve({ status: freshStatus, error: null }),
    fetcher: () => {
      dispatchCalls += 1;
      return Promise.resolve(new Response(null, { status: 204 }));
    },
  });

  const result = await handler(dispatchRequest({ zipCode: '22043' }));

  assertEquals(result.status, 200);
  assertEquals(await result.json(), { status: freshStatus, dispatched: false });
  assertEquals(dispatchCalls, 0);
});

Deno.test('rejects invalid postal-code payloads before touching Supabase or GitHub', async () => {
  let scanCalls = 0;
  let dispatchCalls = 0;
  const handler = createBrochureDispatchHandler({
    githubToken: GITHUB_TOKEN,
    getUserId: () => Promise.resolve('user-1'),
    requestScan: () => {
      scanCalls += 1;
      return Promise.resolve({ status: PENDING_STATUS, error: null });
    },
    fetcher: () => {
      dispatchCalls += 1;
      return Promise.resolve(new Response(null, { status: 204 }));
    },
  });

  const result = await handler(dispatchRequest({ zipCode: '22043;drop' }));

  assertEquals(result.status, 400);
  assertEquals(scanCalls, 0);
  assertEquals(dispatchCalls, 0);
});

Deno.test('maps account and global scan budget errors to HTTP 429', async () => {
  const handler = createBrochureDispatchHandler({
    githubToken: GITHUB_TOKEN,
    getUserId: () => Promise.resolve('user-1'),
    requestScan: () =>
      Promise.resolve({
        status: null,
        error: { code: 'P0001', message: 'brochure_scan_account_budget_exceeded' },
      }),
    fetcher: () => Promise.resolve(new Response(null, { status: 204 })),
  });

  const result = await handler(dispatchRequest({ zipCode: '22043' }));

  assertEquals(result.status, 429);
  assertEquals(await result.json(), { error: 'account_budget_exceeded' });
});

Deno.test('returns a retryable error when GitHub rejects the dispatch', async () => {
  const handler = createBrochureDispatchHandler({
    githubToken: GITHUB_TOKEN,
    getUserId: () => Promise.resolve('user-1'),
    requestScan: () => Promise.resolve({ status: PENDING_STATUS, error: null }),
    fetcher: () => Promise.resolve(new Response(null, { status: 401 })),
  });

  const result = await handler(dispatchRequest({ zipCode: '22043' }));

  assertEquals(result.status, 502);
});

Deno.test('returns 503 when the GitHub workflow dispatch token is not configured', async () => {
  const handler = createBrochureDispatchHandler({
    githubToken: undefined,
    getUserId: () => Promise.resolve('user-1'),
    requestScan: () => Promise.resolve({ status: PENDING_STATUS, error: null }),
  });

  const result = await handler(dispatchRequest({ zipCode: '22043' }));

  assertEquals(result.status, 503);
});
