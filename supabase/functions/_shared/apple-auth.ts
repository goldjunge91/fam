const APPLE_TOKEN_ENDPOINT = 'https://appleid.apple.com/auth/token';
const APPLE_REVOKE_ENDPOINT = 'https://appleid.apple.com/auth/revoke';
const APPLE_AUDIENCE = 'https://appleid.apple.com';
const CLIENT_SECRET_TTL_SECONDS = 300;
const REQUEST_TIMEOUT_MS = 10_000;

export type AppleAuthConfig = {
  clientId: string;
  teamId: string;
  keyId: string;
  privateKeyPem: string;
};

export type AppleExchangeResult =
  | { refreshToken: string; error: null }
  | { refreshToken: null; error: { message: string } };

export type AppleRevokeResult = {
  error: { message: string } | null;
};

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

function readNonEmpty(
  getEnv: (key: string) => string | undefined,
  key: string,
): string | null {
  const value = getEnv(key)?.trim();
  return value ? value : null;
}

export function readAppleAuthConfig(
  getEnv: (key: string) => string | undefined = (key) => Deno.env.get(key),
): AppleAuthConfig | null {
  const clientId = readNonEmpty(getEnv, 'APPLE_CLIENT_ID');
  const teamId = readNonEmpty(getEnv, 'APPLE_TEAM_ID');
  const keyId = readNonEmpty(getEnv, 'APPLE_KEY_ID');
  const rawPrivateKey = readNonEmpty(getEnv, 'APPLE_PRIVATE_KEY');

  if (!clientId || !teamId || !keyId || !rawPrivateKey) {
    return null;
  }

  return {
    clientId,
    teamId,
    keyId,
    privateKeyPem: rawPrivateKey.replace(/\\n/g, '\n'),
  };
}

function encodeBase64UrlBytes(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeBase64UrlJson(value: Record<string, unknown>): string {
  return encodeBase64UrlBytes(new TextEncoder().encode(JSON.stringify(value)));
}

function decodePkcs8Pem(pem: string): Uint8Array<ArrayBuffer> {
  const base64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function createAppleClientSecret(
  config: AppleAuthConfig,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<string> {
  const header = encodeBase64UrlJson({
    alg: 'ES256',
    kid: config.keyId,
    typ: 'JWT',
  });
  const payload = encodeBase64UrlJson({
    iss: config.teamId,
    iat: nowSeconds,
    exp: nowSeconds + CLIENT_SECRET_TTL_SECONDS,
    aud: APPLE_AUDIENCE,
    sub: config.clientId,
  });

  const signingInput = `${header}.${payload}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    decodePkcs8Pem(config.privateKeyPem),
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      new TextEncoder().encode(signingInput),
    ),
  );

  return `${signingInput}.${encodeBase64UrlBytes(signature)}`;
}

export async function exchangeAppleAuthorizationCode({
  config,
  authorizationCode,
  fetchFn = fetch,
}: {
  config: AppleAuthConfig;
  authorizationCode: string;
  fetchFn?: FetchLike;
}): Promise<AppleExchangeResult> {
  try {
    const clientSecret = await createAppleClientSecret(config);
    const body = new URLSearchParams({
      client_id: config.clientId,
      client_secret: clientSecret,
      code: authorizationCode,
      grant_type: 'authorization_code',
    });

    const response = await fetchFn(APPLE_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      return {
        refreshToken: null,
        error: { message: `apple_token_http_${response.status}` },
      };
    }

    const parsed = (await response.json()) as { refresh_token?: unknown };
    const refreshToken = typeof parsed.refresh_token === 'string'
      ? parsed.refresh_token.trim()
      : '';
    if (!refreshToken) {
      return {
        refreshToken: null,
        error: { message: 'apple_refresh_token_missing' },
      };
    }

    return { refreshToken, error: null };
  } catch (error) {
    return {
      refreshToken: null,
      error: { message: error instanceof Error ? error.message : 'apple_token_exchange_failed' },
    };
  }
}

export async function revokeAppleRefreshToken({
  config,
  refreshToken,
  fetchFn = fetch,
}: {
  config: AppleAuthConfig;
  refreshToken: string;
  fetchFn?: FetchLike;
}): Promise<AppleRevokeResult> {
  try {
    const clientSecret = await createAppleClientSecret(config);
    const body = new URLSearchParams({
      client_id: config.clientId,
      client_secret: clientSecret,
      token: refreshToken,
      token_type_hint: 'refresh_token',
    });

    const response = await fetchFn(APPLE_REVOKE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      return { error: { message: `apple_revoke_http_${response.status}` } };
    }

    return { error: null };
  } catch (error) {
    return {
      error: { message: error instanceof Error ? error.message : 'apple_revoke_failed' },
    };
  }
}
