import { assertEquals } from 'jsr:@std/assert@1';

import { createAppleAuthTokenHandler } from './handler.ts';

Deno.test('apple-auth-token enforces POST and bearer auth', async () => {
  const handler = createAppleAuthTokenHandler({
    getUserId: () => Promise.resolve('user-1'),
    hasAppleConfig: () => true,
    exchangeCode: () => Promise.resolve({ refreshToken: 'rt-1', error: null }),
    saveRefreshToken: () => Promise.resolve(null),
  });

  const getRes = await handler(new Request('http://localhost/apple-auth-token', { method: 'GET' }));
  assertEquals(getRes.status, 405);

  const unauthRes = await handler(
    new Request('http://localhost/apple-auth-token', {
      method: 'POST',
      body: JSON.stringify({ authorizationCode: 'code-1' }),
    }),
  );
  assertEquals(unauthRes.status, 401);
});

Deno.test('apple-auth-token rejects invalid payload or missing config before exchanging code', async () => {
  let exchanged = false;
  const handler = createAppleAuthTokenHandler({
    getUserId: () => Promise.resolve('user-1'),
    hasAppleConfig: () => true,
    exchangeCode: () => {
      exchanged = true;
      return Promise.resolve({ refreshToken: 'rt-1', error: null });
    },
    saveRefreshToken: () => Promise.resolve(null),
  });

  const badBody = await handler(
    new Request('http://localhost/apple-auth-token', {
      method: 'POST',
      headers: { Authorization: 'Bearer jwt' },
      body: JSON.stringify({ authorizationCode: '   ' }),
    }),
  );
  assertEquals(badBody.status, 400);
  assertEquals(exchanged, false);

  const unconfigured = createAppleAuthTokenHandler({
    getUserId: () => Promise.resolve('user-1'),
    hasAppleConfig: () => false,
    exchangeCode: () => {
      exchanged = true;
      return Promise.resolve({ refreshToken: 'rt-1', error: null });
    },
    saveRefreshToken: () => Promise.resolve(null),
  });
  const configRes = await unconfigured(
    new Request('http://localhost/apple-auth-token', {
      method: 'POST',
      headers: { Authorization: 'Bearer jwt' },
      body: JSON.stringify({ authorizationCode: 'code-1' }),
    }),
  );
  assertEquals(configRes.status, 503);
  assertEquals(await configRes.json(), { error: 'apple_auth_not_configured' });
  assertEquals(exchanged, false);
});

Deno.test('apple-auth-token exchanges code and persists refresh_token without echoing secrets', async () => {
  let savedUserId = '';
  let savedToken = '';
  const handler = createAppleAuthTokenHandler({
    getUserId: () => Promise.resolve('user-1'),
    hasAppleConfig: () => true,
    exchangeCode: (code: string) => {
      assertEquals(code, 'code-123');
      return Promise.resolve({ refreshToken: 'rt-secret-value', error: null });
    },
    saveRefreshToken: (userId: string, refreshToken: string) => {
      savedUserId = userId;
      savedToken = refreshToken;
      return Promise.resolve(null);
    },
  });

  const res = await handler(
    new Request('http://localhost/apple-auth-token', {
      method: 'POST',
      headers: { Authorization: 'Bearer jwt' },
      body: JSON.stringify({ authorizationCode: 'code-123' }),
    }),
  );

  assertEquals(res.status, 200);
  assertEquals(await res.json(), { success: true });
  assertEquals(savedUserId, 'user-1');
  assertEquals(savedToken, 'rt-secret-value');
});

Deno.test('apple-auth-token maps exchange and storage failures cleanly', async () => {
  let savedCalled = false;
  const failedExchange = createAppleAuthTokenHandler({
    getUserId: () => Promise.resolve('user-1'),
    hasAppleConfig: () => true,
    exchangeCode: () =>
      Promise.resolve({ refreshToken: null, error: { message: 'invalid_grant' } }),
    saveRefreshToken: () => {
      savedCalled = true;
      return Promise.resolve(null);
    },
  });

  const exchangeRes = await failedExchange(
    new Request('http://localhost/apple-auth-token', {
      method: 'POST',
      headers: { Authorization: 'Bearer jwt' },
      body: JSON.stringify({ authorizationCode: 'expired' }),
    }),
  );
  assertEquals(exchangeRes.status, 502);
  assertEquals(await exchangeRes.json(), { error: 'apple_token_exchange_failed' });
  assertEquals(savedCalled, false);

  const failedSave = createAppleAuthTokenHandler({
    getUserId: () => Promise.resolve('user-1'),
    hasAppleConfig: () => true,
    exchangeCode: () => Promise.resolve({ refreshToken: 'rt-1', error: null }),
    saveRefreshToken: () => Promise.resolve({ message: 'db down' }),
  });

  const saveRes = await failedSave(
    new Request('http://localhost/apple-auth-token', {
      method: 'POST',
      headers: { Authorization: 'Bearer jwt' },
      body: JSON.stringify({ authorizationCode: 'valid' }),
    }),
  );
  assertEquals(saveRes.status, 500);
  assertEquals(await saveRes.json(), { error: 'token_save_failed' });
});
