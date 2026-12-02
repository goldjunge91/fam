import { createClient } from 'jsr:@supabase/supabase-js@2';

import { exchangeAppleAuthorizationCode, readAppleAuthConfig } from '../_shared/apple-auth.ts';
import { requireEnv } from '../_shared/env.ts';
import { requireDefaultSupabaseKey } from '../_shared/supabase-keys.ts';
import { createAppleAuthTokenHandler } from './handler.ts';

const supabaseUrl = requireEnv('SUPABASE_URL');
const adminClient = createClient(
  supabaseUrl,
  requireDefaultSupabaseKey('SUPABASE_SECRET_KEYS'),
);

function userClient(authorization: string) {
  return createClient(supabaseUrl, requireDefaultSupabaseKey('SUPABASE_PUBLISHABLE_KEYS'), {
    global: { headers: { Authorization: authorization } },
  });
}

Deno.serve(
  createAppleAuthTokenHandler({
    getUserId: async (authorization) => {
      const { data, error } = await userClient(authorization).auth.getUser();
      return error ? null : (data.user?.id ?? null);
    },
    hasAppleConfig: () => readAppleAuthConfig() !== null,
    exchangeCode: (authorizationCode) => {
      const config = readAppleAuthConfig();
      if (!config) {
        return Promise.resolve({
          refreshToken: null,
          error: { message: 'apple_auth_not_configured' },
        });
      }
      return exchangeAppleAuthorizationCode({ config, authorizationCode });
    },
    saveRefreshToken: async (userId, refreshToken) => {
      const { error } = await adminClient
        .from('apple_auth_tokens')
        .upsert({ user_id: userId, refresh_token: refreshToken }, { onConflict: 'user_id' });
      return error ? { message: error.message } : null;
    },
  }),
);
