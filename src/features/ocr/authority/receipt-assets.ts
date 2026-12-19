import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Database } from '@/lib/database.types';
import { type ReceiptApiDependencies, requireText, supabaseFor } from './receipt-api-helpers';

export type ReceiptAssetRow = Database['public']['Tables']['receipt_assets']['Row'];

export type ReceiptAssetReference = {
  householdId: string;
  receiptId: string;
};

export type ReceiptAssetSignedUrlInput = ReceiptAssetReference & { storagePath: string };

export type DeleteReceiptAssetInput = ReceiptAssetSignedUrlInput & { assetId: string };

const RECEIPT_ASSET_BUCKET = 'receipt-images';
export const RECEIPT_ASSET_SIGNED_URL_TTL_SECONDS = 60 * 60;
const RECEIPT_ASSET_DELETE_BATCH_SIZE = 1000;

export function receiptAssetsQueryKey(
  householdId: string | undefined,
  receiptId: string | undefined,
) {
  return ['receipt-authority', 'receipt-assets', householdId, receiptId] as const;
}

export function receiptAssetSignedUrlQueryKey(
  householdId: string | undefined,
  receiptId: string | undefined,
  assetId: string,
) {
  return [...receiptAssetsQueryKey(householdId, receiptId), 'signed-url', assetId] as const;
}

function assertReceiptAssetPath(input: ReceiptAssetSignedUrlInput): void {
  const prefix = `${input.householdId}/${input.receiptId}/`;
  if (
    !input.storagePath.startsWith(prefix) ||
    input.storagePath.includes('..') ||
    input.storagePath.endsWith('/')
  ) {
    throw new Error('Receipt-Asset-Pfad gehört nicht zum Receipt-Haushalt.');
  }
}

export async function purgeReceiptAssets(
  input: ReceiptAssetReference,
  deletedAt: string,
  deps: ReceiptApiDependencies,
): Promise<void> {
  const supabase = supabaseFor(deps);
  const { data: assets, error: assetsError } = await supabase
    .from('receipt_assets')
    .select('storage_path')
    .eq('household_id', input.householdId)
    .eq('receipt_id', input.receiptId);
  if (assetsError) throw new Error(assetsError.message);

  const storagePaths = (assets ?? []).map((asset) => {
    assertReceiptAssetPath({ ...input, storagePath: asset.storage_path });
    return asset.storage_path;
  });

  const storage = supabase.storage.from(RECEIPT_ASSET_BUCKET);
  for (let start = 0; start < storagePaths.length; start += RECEIPT_ASSET_DELETE_BATCH_SIZE) {
    const paths = storagePaths.slice(start, start + RECEIPT_ASSET_DELETE_BATCH_SIZE);
    const { error: storageError } = await storage.remove(paths);
    if (storageError) throw new Error(storageError.message);
  }

  if (storagePaths.length === 0) return;

  const { error: metadataError } = await supabase
    .from('receipt_assets')
    .update({ deleted_at: deletedAt })
    .eq('household_id', input.householdId)
    .eq('receipt_id', input.receiptId)
    .is('deleted_at', null);
  if (metadataError) throw new Error(metadataError.message);
}

export async function listReceiptAssets(
  input: ReceiptAssetReference,
  deps: ReceiptApiDependencies = {},
): Promise<ReceiptAssetRow[]> {
  requireText(input.householdId, 'Haushalt');
  requireText(input.receiptId, 'Receipt');
  const { data, error } = await supabaseFor(deps)
    .from('receipt_assets')
    .select('*')
    .eq('household_id', input.householdId)
    .eq('receipt_id', input.receiptId)
    .is('deleted_at', null)
    .order('sort_order', { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createReceiptAssetSignedUrl(
  input: ReceiptAssetSignedUrlInput,
  deps: ReceiptApiDependencies = {},
): Promise<string> {
  requireText(input.householdId, 'Haushalt');
  requireText(input.receiptId, 'Receipt');
  requireText(input.storagePath, 'Storage-Pfad');
  assertReceiptAssetPath(input);
  const { data, error } = await supabaseFor(deps)
    .storage.from(RECEIPT_ASSET_BUCKET)
    .createSignedUrl(input.storagePath, RECEIPT_ASSET_SIGNED_URL_TTL_SECONDS);
  if (error) throw new Error(error.message);
  if (!data?.signedUrl) throw new Error('Supabase lieferte keine Signed URL.');
  return data.signedUrl;
}

export const getReceiptAssetSignedUrl = createReceiptAssetSignedUrl;

export async function deleteReceiptAsset(
  input: DeleteReceiptAssetInput,
  deps: ReceiptApiDependencies = {},
): Promise<void> {
  requireText(input.assetId, 'Asset-ID');
  assertReceiptAssetPath(input);
  const supabase = supabaseFor(deps);
  const { error: storageError } = await supabase.storage
    .from(RECEIPT_ASSET_BUCKET)
    .remove([input.storagePath]);
  if (storageError) throw new Error(storageError.message);

  const { data, error } = await supabase
    .from('receipt_assets')
    .update({ deleted_at: (deps.now?.() ?? new Date()).toISOString() })
    .eq('id', input.assetId)
    .eq('receipt_id', input.receiptId)
    .eq('household_id', input.householdId)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Receipt-Asset wurde im Haushalt nicht gefunden.');
}

export const removeReceiptAsset = deleteReceiptAsset;

export async function cancelReceiptAssetQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  householdId: string,
  receiptId: string,
): Promise<void> {
  const queryKey = receiptAssetsQueryKey(householdId, receiptId);
  return queryClient.cancelQueries({ queryKey });
}

export async function discardReceiptAssetQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  householdId: string,
  receiptId: string,
): Promise<void> {
  const queryKey = receiptAssetsQueryKey(householdId, receiptId);
  await cancelReceiptAssetQueries(queryClient, householdId, receiptId);
  queryClient.removeQueries({ queryKey });
}

function invalidateReceiptAssetQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  householdId: string,
  receiptId: string,
): void {
  void queryClient.invalidateQueries({
    queryKey: receiptAssetsQueryKey(householdId, receiptId),
    exact: true,
  });
}

export function useReceiptAssets(householdId: string | undefined, receiptId: string | undefined) {
  return useQuery({
    queryKey: receiptAssetsQueryKey(householdId, receiptId),
    queryFn: () =>
      listReceiptAssets({ householdId: householdId as string, receiptId: receiptId as string }),
    enabled: !!householdId && !!receiptId,
  });
}

export function useDeleteReceiptAssetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DeleteReceiptAssetInput) => deleteReceiptAsset(input),
    onMutate: async (input) => {
      await cancelReceiptAssetQueries(queryClient, input.householdId, input.receiptId);
    },
    onSuccess: (_, input) => {
      const assetsQueryKey = receiptAssetsQueryKey(input.householdId, input.receiptId);
      queryClient.setQueryData<ReceiptAssetRow[] | undefined>(assetsQueryKey, (assets) =>
        assets?.filter((asset) => asset.id !== input.assetId),
      );
      queryClient.removeQueries({
        queryKey: receiptAssetSignedUrlQueryKey(input.householdId, input.receiptId, input.assetId),
        exact: true,
      });
      invalidateReceiptAssetQueries(queryClient, input.householdId, input.receiptId);
    },
    onError: (_, input) => {
      void queryClient.invalidateQueries({
        queryKey: receiptAssetsQueryKey(input.householdId, input.receiptId),
      });
    },
  });
}
