const LOCAL_SUPABASE_HOSTS = new Set([
  '127.0.0.1',
  '::1',
  '[::1]',
  'host.docker.internal',
  'kong',
  'localhost',
]);

/** Identifies the disposable local Supabase stack. */
export function isLocalSupabaseUrl(supabaseUrl: string): boolean {
  try {
    return LOCAL_SUPABASE_HOSTS.has(new URL(supabaseUrl).hostname.toLowerCase());
  } catch {
    return false;
  }
}
