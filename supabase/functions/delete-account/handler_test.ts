import { deepStrictEqual as assertEquals } from 'node:assert';

import {
  type AnalyticsDeletionResult,
  createDeleteAccountHandler,
  type DbError,
  LAST_ADMIN_SQLSTATE,
} from './handler.ts';

const AUTH = 'Bearer redacted-test-token';
const USER_ID = 'redacted-user-id';

function setup(
  {
    userId = USER_ID,
    prepareError = null,
    analyticsError = null,
    analyticsResult = { status: 'not_found' },
    includeAnalytics = false,
    appleRevokeError = null,
    includeAppleRevoke = false,
    deleteError = null,
  }: {
    userId?: string | null;
    prepareError?: DbError | null;
    analyticsError?: DbError | null;
    analyticsResult?: AnalyticsDeletionResult;
    includeAnalytics?: boolean;
    appleRevokeError?: DbError | null;
    includeAppleRevoke?: boolean;
    deleteError?: DbError | null;
  } = {},
) {
  const calls: string[] = [];
  const analyticsOutcome = analyticsError ?? analyticsResult;
  const handler = createDeleteAccountHandler({
    getUserId: () => Promise.resolve(userId),
    prepareDeletion: () => {
      calls.push('prepare');
      return Promise.resolve(prepareError);
    },
    deleteAnalyticsData: includeAnalytics
      ? (id: string) => {
        calls.push(`analytics:${id}`);
        return Promise.resolve(analyticsOutcome);
      }
      : () => Promise.resolve(analyticsResult),
    revokeAppleAuth: includeAppleRevoke
      ? (id: string) => {
        calls.push(`revokeApple:${id}`);
        return Promise.resolve(appleRevokeError);
      }
      : () => Promise.resolve(appleRevokeError),
    deleteUser: (id) => {
      calls.push(`delete:${id}`);
      return Promise.resolve(deleteError);
    },
  });
  return { handler, calls };
}

const post = (headers: HeadersInit = { Authorization: AUTH }) =>
  new Request('http://localhost/delete-account', { method: 'POST', headers });

Deno.test('rejects non-POST requests', async () => {
  const { handler, calls } = setup();
  const res = await handler(new Request('http://localhost/delete-account'));
  assertEquals(res.status, 405);
  assertEquals(calls, []);
});

Deno.test('returns 401 without Authorization header', async () => {
  const { handler, calls } = setup();
  const res = await handler(post({}));
  assertEquals(res.status, 401);
  assertEquals(await res.json(), { error: 'missing_authorization' });
  assertEquals(calls, []);
});

Deno.test('returns 401 for an invalid token', async () => {
  const { handler, calls } = setup({ userId: null });
  assertEquals((await handler(post())).status, 401);
  assertEquals(calls, []);
});

Deno.test('returns 409 for the stable last-admin SQLSTATE without deleting the user', async () => {
  const { handler, calls } = setup({
    prepareError: { message: 'database rejected the deletion', code: LAST_ADMIN_SQLSTATE },
  });
  const res = await handler(post());
  assertEquals(res.status, 409);
  assertEquals(await res.json(), { error: 'last_admin_with_members' });
  assertEquals(calls, ['prepare']);
});

Deno.test('does not classify a SQL error from its message text', async () => {
  const { handler, calls } = setup({
    prepareError: { message: 'last_admin_with_members: household (redacted)', code: 'P0001' },
  });
  const res = await handler(post());
  assertEquals(res.status, 500);
  assertEquals(await res.json(), { error: 'prepare_failed' });
  assertEquals(calls, ['prepare']);
});

Deno.test('hides internal error details when prepare fails', async () => {
  const { handler, calls } = setup({ prepareError: { message: 'redacted-database-error' } });
  const res = await handler(post());
  assertEquals(res.status, 500);
  assertEquals(await res.json(), { error: 'prepare_failed' });
  assertEquals(calls, ['prepare']);
});

Deno.test('hides internal error details when the admin delete fails', async () => {
  const { handler, calls } = setup({ deleteError: { message: 'redacted-delete-error' } });
  const res = await handler(post());
  assertEquals(res.status, 500);
  assertEquals(await res.json(), { error: 'delete_failed' });
  assertEquals(calls, ['prepare', `delete:${USER_ID}`]);
});

Deno.test('does not delete the account while analytics deletion is accepted but unverified', async () => {
  const { handler, calls } = setup({
    includeAnalytics: true,
    analyticsResult: { status: 'accepted' },
  });
  const res = await handler(post());
  assertEquals(res.status, 202);
  assertEquals(await res.json(), { error: 'analytics_delete_pending' });
  assertEquals(calls, ['prepare', `analytics:${USER_ID}`]);
});

Deno.test('does not delete the account for an unknown analytics status', async () => {
  const { handler, calls } = setup({
    includeAnalytics: true,
    analyticsResult: { status: 'unexpected' } as unknown as AnalyticsDeletionResult,
  });
  const res = await handler(post());
  assertEquals(res.status, 502);
  assertEquals(await res.json(), { error: 'analytics_delete_failed' });
  assertEquals(calls, ['prepare', `analytics:${USER_ID}`]);
});

Deno.test('returns not_found for analytics without claiming deletion completion', async () => {
  const { handler, calls } = setup({ includeAnalytics: true });
  const res = await handler(post());
  assertEquals(res.status, 200);
  assertEquals(await res.json(), { success: true, analyticsDeletion: 'not_found' });
  assertEquals(calls, ['prepare', `analytics:${USER_ID}`, `delete:${USER_ID}`]);
});

Deno.test('deletes the account only after analytics deletion is verified', async () => {
  const { handler, calls } = setup({
    includeAnalytics: true,
    analyticsResult: { status: 'verified' },
  });
  const res = await handler(post());
  assertEquals(res.status, 200);
  assertEquals(await res.json(), { success: true, analyticsDeletion: 'verified' });
  assertEquals(calls, ['prepare', `analytics:${USER_ID}`, `delete:${USER_ID}`]);
});

Deno.test('does not delete the account when analytics deletion fails', async () => {
  const { handler, calls } = setup({
    includeAnalytics: true,
    analyticsError: {
      code: 'posthog_person_delete_payload',
      message: 'PostHog response was invalid',
    },
  });
  const res = await handler(post());
  assertEquals(res.status, 502);
  assertEquals(await res.json(), { error: 'analytics_delete_failed' });
  assertEquals(calls, ['prepare', `analytics:${USER_ID}`]);
});

Deno.test('logs only the stable analytics failure code', async () => {
  const { handler } = setup({
    includeAnalytics: true,
    analyticsError: {
      code: 'posthog_person_delete_403',
      message: 'redacted-provider-error',
    },
  });
  const logs: unknown[][] = [];
  const originalConsoleError = console.error;
  console.error = (...args: unknown[]) => logs.push(args);
  try {
    await handler(post());
  } finally {
    console.error = originalConsoleError;
  }

  assertEquals(logs, [[
    JSON.stringify({
      event: 'delete_account_analytics_failed',
      provider: 'posthog',
      code: 'posthog_person_delete_403',
    }),
  ]]);
});

Deno.test('deletes exactly the authenticated user after prepare succeeds', async () => {
  const { handler, calls } = setup();
  const res = await handler(post());
  assertEquals(res.status, 200);
  assertEquals(await res.json(), { success: true, analyticsDeletion: 'not_found' });
  assertEquals(calls, ['prepare', `delete:${USER_ID}`]);
});

Deno.test('revokes Apple auth after analytics cleanup and before deleting the user', async () => {
  const { handler, calls } = setup({
    includeAnalytics: true,
    includeAppleRevoke: true,
    analyticsResult: { status: 'verified' },
  });
  const res = await handler(post());
  assertEquals(res.status, 200);
  assertEquals(await res.json(), { success: true, analyticsDeletion: 'verified' });
  assertEquals(calls, [
    'prepare',
    `analytics:${USER_ID}`,
    `revokeApple:${USER_ID}`,
    `delete:${USER_ID}`,
  ]);
});

Deno.test('does not delete the account when Apple token revocation fails', async () => {
  const { handler, calls } = setup({
    includeAnalytics: true,
    includeAppleRevoke: true,
    appleRevokeError: { code: 'apple_revoke_failed', message: 'HTTP 400' },
  });
  const res = await handler(post());
  assertEquals(res.status, 502);
  assertEquals(await res.json(), { error: 'apple_revoke_failed' });
  assertEquals(calls, ['prepare', `analytics:${USER_ID}`, `revokeApple:${USER_ID}`]);
});
