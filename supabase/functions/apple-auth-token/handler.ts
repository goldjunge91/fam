import { json } from '../_shared/http.ts';

type DbError = { message: string };

type Dependencies = {
  getUserId: (authorization: string) => Promise<string | null>;
  hasAppleConfig: () => boolean;
  exchangeCode: (
    authorizationCode: string,
  ) => Promise<{ refreshToken: string; error: null } | { refreshToken: null; error: DbError }>;
  saveRefreshToken: (userId: string, refreshToken: string) => Promise<DbError | null>;
};

const MAX_AUTH_CODE_LENGTH = 2048;

const CORS_HEADERS = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Origin': '*',
};

async function readAuthorizationCode(req: Request): Promise<string | null> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return null;
  }

  if (body === null || typeof body !== 'object' || Array.isArray(body)) return null;
  const candidate = (body as { authorizationCode?: unknown }).authorizationCode;
  if (typeof candidate !== 'string') return null;

  const trimmed = candidate.trim();
  if (!trimmed || trimmed.length > MAX_AUTH_CODE_LENGTH) return null;
  return trimmed;
}

export function createAppleAuthTokenHandler({
  getUserId,
  hasAppleConfig,
  exchangeCode,
  saveRefreshToken,
}: Dependencies) {
  return async (req: Request): Promise<Response> => {
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (req.method !== 'POST') {
      return json({ error: 'method_not_allowed' }, 405, CORS_HEADERS);
    }

    const authorization = req.headers.get('Authorization');
    if (!authorization) {
      return json({ error: 'missing_authorization' }, 401, CORS_HEADERS);
    }

    const userId = await getUserId(authorization);
    if (!userId) {
      return json({ error: 'unauthorized' }, 401, CORS_HEADERS);
    }

    const authorizationCode = await readAuthorizationCode(req);
    if (!authorizationCode) {
      return json({ error: 'invalid_authorization_code' }, 400, CORS_HEADERS);
    }

    if (!hasAppleConfig()) {
      return json({ error: 'apple_auth_not_configured' }, 503, CORS_HEADERS);
    }

    const exchangeResult = await exchangeCode(authorizationCode);
    if (exchangeResult.error || !exchangeResult.refreshToken) {
      console.error('apple-auth-token exchange failed:', exchangeResult.error?.message);
      return json({ error: 'apple_token_exchange_failed' }, 502, CORS_HEADERS);
    }

    const saveError = await saveRefreshToken(userId, exchangeResult.refreshToken);
    if (saveError) {
      console.error('apple-auth-token save failed:', saveError.message);
      return json({ error: 'token_save_failed' }, 500, CORS_HEADERS);
    }

    return json({ success: true }, 200, CORS_HEADERS);
  };
}
