import type { QueryClient } from '@tanstack/react-query';
import { queryClient as defaultQueryClient } from '@/lib/data/query-client';
import { getDatabase } from '@/lib/db/local-client';
import { debugWarn } from '@/lib/observability/debug-log';
import { triggerHouseholdsPull } from '@/lib/sync/household-bootstrap-sync';
import type { PaywallTier } from './types';

export interface PollHouseholdEntitlementOptions {
  tier: PaywallTier;
  userId: string;
  activeHouseholdId?: string | null;
  queryClient?: QueryClient;
  maxWaitMs?: number;
  initialDelayMs?: number;
  pollIntervalMs?: number;
}

/**
 * Pollt den Haushalts-Sync kurzzeitig nach einem Kauf oder Restore,
 * bis der serverseitige Webhook die Projektion (plus_active / ai_active)
 * auf den Zielhaushalt in Supabase angewendet und in die lokale SQLite-DB
 * gespiegelt hat. Gibt null zurück, wenn ein Pull oder lokaler Read fehlschlägt.
 */
export async function pollHouseholdUntilEntitlementActive({
  tier,
  userId,
  activeHouseholdId,
  queryClient = defaultQueryClient,
  maxWaitMs = 8000,
  initialDelayMs = 600,
  pollIntervalMs = 1200,
}: PollHouseholdEntitlementOptions): Promise<boolean | null> {
  if (!userId) return null;

  const startTime = Date.now();

  if (initialDelayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, initialDelayMs));
  }

  let lastConfirmedStatus: boolean | null = null;

  while (Date.now() - startTime < maxWaitMs) {
    const outcomes = await triggerHouseholdsPull(userId, queryClient);
    if (outcomes === null || outcomes.some((outcome) => outcome.error !== undefined)) {
      lastConfirmedStatus = null;
    } else {
      try {
        const db = await getDatabase();
        const rows = await db.getAllAsync<{ id: string; plus_active: number; ai_active: number }>(
          `select id, plus_active, ai_active from households`,
        );
        const match = rows.find((r) => (activeHouseholdId ? r.id === activeHouseholdId : true));
        if (match) {
          lastConfirmedStatus = tier === 'plus' ? match.plus_active === 1 : match.ai_active === 1;
          if (lastConfirmedStatus) return true;
        } else {
          lastConfirmedStatus = null;
        }
      } catch (err) {
        lastConfirmedStatus = null;
        debugWarn(
          '[pollHouseholdUntilEntitlementActive] Fehler beim Prüfen der Haushaltszeile:',
          err,
        );
      }
    }

    if (Date.now() - startTime + pollIntervalMs >= maxWaitMs) {
      break;
    }

    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }

  return lastConfirmedStatus;
}
