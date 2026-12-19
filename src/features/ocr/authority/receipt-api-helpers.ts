import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';
import type { SqlDatabase } from '@/lib/db/types';

export type ReceiptApiDependencies = {
  db?: SqlDatabase;
  supabase?: TypedSupabaseClient;
  now?: () => Date;
};

export function supabaseFor(deps: ReceiptApiDependencies): TypedSupabaseClient {
  if (deps.supabase) return deps.supabase;
  // Keep the native Supabase client out of Node and SQLite test startup.
  const { getSupabase } =
    require('@/lib/backend/supabase/remote-client') as typeof import('@/lib/backend/supabase/remote-client');
  return getSupabase();
}

export function requireText(value: string, field: string): string {
  if (value.trim().length === 0) throw new Error(`${field} ist erforderlich.`);
  return value;
}
