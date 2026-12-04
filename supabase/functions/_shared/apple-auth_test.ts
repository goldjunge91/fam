import { assert, assertEquals, assertMatch } from 'jsr:@std/assert@1';

import {
  createAppleClientSecret,
  exchangeAppleAuthorizationCode,
  readAppleAuthConfig,
  revokeAppleRefreshToken,
} from './apple-auth.ts';

function decodeBase64UrlJson(segment: string): Record<string, unknown> {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/').padEnd(
    Math.ceil(segment.length / 4) * 4,
    '=',
  );
  const bytes = Uint8Array.from(atob(padded), (ch) => ch.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
}

function decodeBase64UrlBytes(segment: string): Uint8Array<ArrayBuffer> {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/').padEnd(
    Math.ceil(segment.length / 4) * 4,
    '=',
  );
  const raw = atob(padded);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    out[i] = raw.charCodeAt(i);
  }
  return out;
}

async function generateTestP256Pem(): Promise<{ pem: string; publicKey: CryptoKey }> {
  const pair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify'],
  );
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey));
  let binary = '';
  for (const byte of pkcs8) {
    binary += String.fromCharCode(byte);
  }
  const base64 = btoa(binary);
  const lines = base64.match(/.{1,64}/g)?.join('\n') ?? base64;
  return {
    pem: `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----`,
    publicKey: pair.publicKey,
  };
}

Deno.test('readAppleAuthConfig returns null when any required variable is missing', () => {
  const env = new Map([
    ['APPLE_CLIENT_ID', 'com.goldjunge91.fam1'],
    ['APPLE_TEAM_ID', 'TEAM123456'],
    ['APPLE_KEY_ID', 'KEY1234567'],
  ]);

  assertEquals(readAppleAuthConfig((key: string) => env.get(key)), null);
});

Deno.test('readAppleAuthConfig unescapes newline escapes in APPLE_PRIVATE_KEY', () => {
  const env = new Map([
    ['APPLE_CLIENT_ID', ' com.goldjunge91.fam1 '],
    ['APPLE_TEAM_ID', 'TEAM123456'],
    ['APPLE_KEY_ID', 'KEY1234567'],
    ['APPLE_PRIVATE_KEY', '-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----'],
  ]);

  assertEquals(readAppleAuthConfig((key: string) => env.get(key)), {
    clientId: 'com.goldjunge91.fam1',
    teamId: 'TEAM123456',
    keyId: 'KEY1234567',
    privateKeyPem: '-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----',
  });
});

Deno.test('createAppleClientSecret builds a valid ES256 JWT verifiable with the public key', async () => {
  const { pem, publicKey } = await generateTestP256Pem();
  const token = await createAppleClientSecret(
    {
      clientId: 'com.goldjunge91.fam1',
      teamId: 'TEAM123456',
      keyId: 'KEY1234567',
      privateKeyPem: pem,
    },
    1_700_000_000,
  );

  const parts = token.split('.');
  assertEquals(parts.length, 3);
  assertMatch(parts[2], /^[A-Za-z0-9_-]+$/);

  assertEquals(decodeBase64UrlJson(parts[0]), {
    alg: 'ES256',
    kid: 'KEY1234567',
    typ: 'JWT',
  });
  assertEquals(decodeBase64UrlJson(parts[1]), {
    iss: 'TEAM123456',
    iat: 1_700_000_000,
    exp: 1_700_000_300,
    aud: 'https://appleid.apple.com',
    sub: 'com.goldjunge91.fam1',
  });

  const signedPayload = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = decodeBase64UrlBytes(parts[2]);
  const valid = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    publicKey,
    signature,
    signedPayload,
  );
  assert(valid);
});

Deno.test('exchangeAppleAuthorizationCode exchanges an authorization code for a refresh token', async () => {
  const { pem } = await generateTestP256Pem();
  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;

  const result = await exchangeAppleAuthorizationCode({
    config: {
      clientId: 'com.goldjunge91.fam1',
      teamId: 'TEAM123456',
      keyId: 'KEY1234567',
      privateKeyPem: pem,
    },
    authorizationCode: 'auth-code-123',
    fetchFn: (input: string | URL | Request, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedInit = init;
      return Promise.resolve(
        new Response(JSON.stringify({ access_token: 'at', refresh_token: 'rt-apple-1' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    },
  });

  assertEquals(result, { refreshToken: 'rt-apple-1', error: null });
  assertEquals(capturedUrl, 'https://appleid.apple.com/auth/token');
  assertEquals(capturedInit?.method, 'POST');
  const params = new URLSearchParams(String(capturedInit?.body));
  assertEquals(params.get('client_id'), 'com.goldjunge91.fam1');
  assertEquals(params.get('code'), 'auth-code-123');
  assertEquals(params.get('grant_type'), 'authorization_code');
  assertEquals(String(params.get('client_secret')).split('.').length, 3);
});

Deno.test('exchangeAppleAuthorizationCode fails when Apple returns an error or omits refresh_token', async () => {
  const { pem } = await generateTestP256Pem();
  const config = {
    clientId: 'com.goldjunge91.fam1',
    teamId: 'TEAM123456',
    keyId: 'KEY1234567',
    privateKeyPem: pem,
  };

  const badStatus = await exchangeAppleAuthorizationCode({
    config,
    authorizationCode: 'bad-code',
    fetchFn: () => Promise.resolve(new Response('{"error":"invalid_grant"}', { status: 400 })),
  });
  assertEquals(badStatus.refreshToken, null);
  assert(badStatus.error !== null);

  const missingToken = await exchangeAppleAuthorizationCode({
    config,
    authorizationCode: 'no-rt',
    fetchFn: () =>
      Promise.resolve(new Response(JSON.stringify({ access_token: 'only-at' }), { status: 200 })),
  });
  assertEquals(missingToken.refreshToken, null);
  assert(missingToken.error !== null);
});

Deno.test('revokeAppleRefreshToken posts token revocation to Apple with refresh_token hint', async () => {
  const { pem } = await generateTestP256Pem();
  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;

  const result = await revokeAppleRefreshToken({
    config: {
      clientId: 'com.goldjunge91.fam1',
      teamId: 'TEAM123456',
      keyId: 'KEY1234567',
      privateKeyPem: pem,
    },
    refreshToken: 'rt-apple-1',
    fetchFn: (input: string | URL | Request, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedInit = init;
      return Promise.resolve(new Response(null, { status: 200 }));
    },
  });

  assertEquals(result, { error: null });
  assertEquals(capturedUrl, 'https://appleid.apple.com/auth/revoke');
  assertEquals(capturedInit?.method, 'POST');
  const params = new URLSearchParams(String(capturedInit?.body));
  assertEquals(params.get('client_id'), 'com.goldjunge91.fam1');
  assertEquals(params.get('token'), 'rt-apple-1');
  assertEquals(params.get('token_type_hint'), 'refresh_token');
  assertEquals(String(params.get('client_secret')).split('.').length, 3);
});

Deno.test('revokeAppleRefreshToken reports non-2xx responses and network failures', async () => {
  const { pem } = await generateTestP256Pem();
  const config = {
    clientId: 'com.goldjunge91.fam1',
    teamId: 'TEAM123456',
    keyId: 'KEY1234567',
    privateKeyPem: pem,
  };

  const upstreamError = await revokeAppleRefreshToken({
    config,
    refreshToken: 'rt-apple-1',
    fetchFn: () => Promise.resolve(new Response('{"error":"invalid_client"}', { status: 400 })),
  });
  assert(upstreamError.error !== null);

  const networkError = await revokeAppleRefreshToken({
    config,
    refreshToken: 'rt-apple-1',
    fetchFn: () => Promise.reject(new Error('network down')),
  });
  assert(networkError.error !== null);
});
