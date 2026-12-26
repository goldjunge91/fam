import type { getSupabase } from '@/lib/backend/supabase/remote-client';

// Storage kann ein Bild nach dem Entzug noch ausliefern. Die Haushaltsabfrage
// prüft den Zugriff unabhängig vom Bildspeicher mit der laufenden Sitzung.
export async function downloadHouseholdImage(
  client: ReturnType<typeof getSupabase>,
  bucket: string,
  path: string,
  signal: AbortSignal,
) {
  const [folder] = path.split('/');
  const sharedCover =
    bucket === 'recipe-covers' && (folder === 'templates' || folder === 'catalog');
  if (!sharedCover) {
    const { data: household, error } = await client
      .from('households')
      .select('id')
      .eq('id', folder)
      .setHeader('Cache-Control', 'no-store')
      .abortSignal(signal)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!household || household.id !== folder) return null;
  }
  if (signal.aborted) return null;
  const { data, error } = await client.storage
    .from(bucket)
    .download(path, sharedCover ? {} : { cacheNonce: String(Date.now()) }, {
      signal,
      cache: 'no-store',
    });
  if (error) throw new Error(error.message);
  return signal.aborted ? null : data;
}
