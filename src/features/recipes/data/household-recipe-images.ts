import { useQuery } from '@tanstack/react-query';
import { getSupabase } from '@/lib/backend/supabase/remote-client';
import { downloadHouseholdImage } from './download-household-image';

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
    .upload(path, bytes, { contentType: 'image/jpeg', upsert: true, cacheControl: '0' });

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

function useHouseholdImage(
  bucket: string,
  queryKeyPrefix: string,
  source: string | null | undefined,
) {
  // Alte Supabase-Links nie mit ihrem Token abrufen oder als Cache-Schlüssel speichern.
  const stored = source?.match(
    /\/storage\/v1\/object\/(?:sign|authenticated|public)\/(recipe-covers|recipe-step-images)\/([^?#]+)/,
  );
  const path = stored ? (stored[1] === bucket ? stored[2] : null) : source;
  return useQuery({
    queryKey: [queryKeyPrefix, path],
    queryFn: async ({ signal }) => {
      if (!path) return null;
      if (/^https?:\/\//i.test(path)) return path;
      const image = await downloadHouseholdImage(getSupabase(), bucket, path, signal);
      return image ? readImage(image) : null;
    },
    enabled: !!path,
    staleTime: 0,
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
