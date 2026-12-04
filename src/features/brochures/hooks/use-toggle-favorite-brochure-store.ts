import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { useSession } from '@/features/auth/session-provider';
import { getDatabase } from '@/lib/db/local-client';
import { enqueueMutation } from '@/lib/db/outbox';
import { applyLocalMirrorWrite } from '@/lib/sync/mirror-write';

type ExistingFavoriteRow = {
  id: string;
  deleted_at: string | null;
};

/**
 * Schaltet den Favoritenstatus eines Prospekt-Markts lokal in SQLite um
 * und reiht die Änderung für den Account-Sync in die Outbox ein.
 */
export function useToggleFavoriteBrochureStore() {
  const { session } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: 'always',
    mutationFn: async (storeId: string): Promise<boolean> => {
      const userId = session?.user.id;
      if (!userId) {
        throw new Error('Für Favoriten ist eine Anmeldung erforderlich.');
      }

      const db = await getDatabase();
      const existing = await db.getFirstAsync<ExistingFavoriteRow>(
        'SELECT id, deleted_at FROM favorite_brochure_stores WHERE user_id = ? AND store_id = ? LIMIT 1',
        [userId, storeId],
      );
      const now = new Date().toISOString();
      const nowMs = Date.now();

      if (!existing) {
        const id = Crypto.randomUUID();
        const payload = { id, user_id: userId, store_id: storeId, created_at: now };
        await enqueueMutation(db, {
          entity: 'favorite_brochure_stores',
          entityId: id,
          op: 'insert',
          payload,
          applyLocally: (txn) =>
            applyLocalMirrorWrite(txn, 'favorite_brochure_stores', 'insert', payload, nowMs),
        });
        return true;
      }

      if (existing.deleted_at === null) {
        const payload = { id: existing.id };
        await enqueueMutation(db, {
          entity: 'favorite_brochure_stores',
          entityId: existing.id,
          op: 'delete',
          payload,
          applyLocally: (txn) =>
            applyLocalMirrorWrite(txn, 'favorite_brochure_stores', 'delete', payload, nowMs),
        });
        return false;
      }

      const payload = { id: existing.id };
      await enqueueMutation(db, {
        entity: 'favorite_brochure_stores',
        entityId: existing.id,
        op: 'restore',
        payload,
        applyLocally: (txn) =>
          applyLocalMirrorWrite(txn, 'favorite_brochure_stores', 'restore', payload, nowMs),
      });
      return true;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['brochures'] });
      void queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}
