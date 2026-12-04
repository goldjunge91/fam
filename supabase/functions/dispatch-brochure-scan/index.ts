import { createClient } from 'jsr:@supabase/supabase-js@2';

import { requireEnv } from '../_shared/env.ts';
import { requireDefaultSupabaseKey } from '../_shared/supabase-keys.ts';
import { type BrochureScanStatus, createBrochureDispatchHandler } from './handler.ts';

const supabaseUrl = requireEnv('SUPABASE_URL');
const publishableKey = requireDefaultSupabaseKey('SUPABASE_PUBLISHABLE_KEYS');

function userClient(authorization: string) {
  return createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: authorization } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

Deno.serve(
  createBrochureDispatchHandler({
    githubToken: Deno.env.get('GITHUB_WORKFLOW_DISPATCH_TOKEN'),
    getUserId: async (authorization) => {
      const { data, error } = await userClient(authorization).auth.getUser();
      return error ? null : (data.user?.id ?? null);
    },
    requestScan: async (authorization, zipCode) => {
      const { data, error } = await userClient(authorization).rpc('request_brochure_zip_scan', {
        p_zip_code: zipCode,
      });
      if (error) {
        return {
          status: null,
          error: { code: error.code, message: error.message },
        };
      }
      const status = Array.isArray(data) ? (data[0] as BrochureScanStatus | undefined) : undefined;
      if (!status) {
        return { status: null, error: { message: 'missing_scan_status' } };
      }
      return { status, error: null };
    },
  }),
);
