import { useQuery } from '@tanstack/react-query';
import { getSupabase } from '@/lib/backend/supabase/remote-client';

export { pickRecipeImage } from './recipe-image-picker';

const COVER_BUCKET = 'recipe-covers';
const STEP_BUCKET = 'recipe-step-images';

async function uploadImageToBucket(
  bucket: string,
  path: string,
  localUri: string,
): Promise<string> {
  const { File } = require('expo-file-system') as typeof import('expo-file-system');
  const bytes = await new File(localUri).bytes();

  const { error } = await getSupabase()
    .storage.from(bucket)
    .upload(path, bytes, { contentType: 'image/jpeg', upsert: true });

  if (error) throw new Error(error.message);
  return path;
}

/**
 * Laedt ein lokal ausgewaehltes Bild in den `recipe-covers`-Bucket hoch.
 * Pfadkonvention `<household_id>/<recipe_id>.jpg` traegt die RLS in
 * `12_recipe_storage.sql`.
 */
export function uploadRecipeCoverImage(
  localUri: string,
  householdId: string,
  recipeId: string,
): Promise<string> {
  return uploadImageToBucket(COVER_BUCKET, `${householdId}/${recipeId}.jpg`, localUri);
}

export function uploadRecipeStepImage(
  localUri: string,
  householdId: string,
  stepId: string,
  imageId?: string,
): Promise<string> {
  return uploadImageToBucket(
    STEP_BUCKET,
    imageId ? `${householdId}/${stepId}/${imageId}.jpg` : `${householdId}/${stepId}.jpg`,
    localUri,
  );
}

function readImage(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// Jeder Abruf prüft die aktuelle Mitgliedschaft. Die App erzeugt keine weitergebbaren Bildlinks.
function useHouseholdImage(
  bucket: string,
  queryKeyPrefix: string,
  source: string | null | undefined,
) {
  // Alte Supabase-Links nie mit ihrem Token abrufen oder als Cache-Schlüssel speichern.
  const path = source?.split(`/storage/v1/object/sign/${bucket}/`)[1]?.split('?')[0] ?? source;
  return useQuery({
    queryKey: [queryKeyPrefix, path],
    queryFn: async ({ signal }) => {
      if (!path) return null;
      if (/^https?:\/\//i.test(path)) return path;
      const { data, error } = await getSupabase()
        .storage.from(bucket)
        .download(path, {}, { signal, cache: 'no-store' });
      if (error) throw new Error(error.message);
      return readImage(data);
    },
    enabled: !!path,
    staleTime: 60_000,
    gcTime: 0,
    retry: false,
  });
}

export function useRecipeCoverUrl(path: string | null | undefined) {
  return useHouseholdImage(COVER_BUCKET, 'RecipeCover', path);
}

export function useRecipeStepImageUrl(path: string | null | undefined) {
  return useHouseholdImage(STEP_BUCKET, 'RecipeStepImage', path);
}
