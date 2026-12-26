import type { QueryClient } from '@tanstack/react-query';
import type { Household } from '@/features/household/api';
import { householdsQueryKey } from '@/features/household/query-keys';
import { getSupabase } from '@/lib/backend/supabase/remote-client';
import { queryClient as defaultQueryClient } from '@/lib/data/query-client';
import { getActiveDatabaseAccount, getDatabase } from '@/lib/db/local-client';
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

function confirmsActivation(active: boolean, expires: string | null): boolean {
  return active && (expires === null || Date.parse(expires) > Date.now());
}

// Nach dem Store-Dialog kann der lokale Spiegel noch hinter dem Server liegen.
// Nur den angefragten Tarif eines bereits sichtbaren Haushalts aktualisieren.
async function confirmRemoteEntitlement(
  userId: string,
  householdId: string,
  tier: PaywallTier,
  queryClient: QueryClient,
  generation: number,
): Promise<boolean | null> {
  const key = householdsQueryKey(userId);
  const current = queryClient.getQueryData<Household[]>(key)?.find((h) => h.id === householdId);
  if (!current) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const { data, error } = await getSupabase()
      .from('households')
      .select(
        'id,plus_active,plus_expires_at,plus_updated_at,ai_active,ai_expires_at,ai_updated_at,ai_subscriber_id',
      )
      .eq('id', householdId)
      .setHeader('Cache-Control', 'no-cache')
      .abortSignal(controller.signal)
      .maybeSingle();
    if (error || !data || data.id !== householdId) return null;
    const owner = getActiveDatabaseAccount();
    if (owner.userId !== userId || owner.generation !== generation) return null;

    const expires = data[`${tier}_expires_at`];
    if (!confirmsActivation(data[`${tier}_active`], expires)) return false;

    const rows = queryClient.getQueryData<Household[]>(key);
    const target = rows?.find((row) => row.id === householdId);
    if (!rows || !target) return null;
    const previous = target[`${tier}_updated_at`];
    const updated = data[`${tier}_updated_at`];
    if (previous && (!updated || !(Date.parse(updated) >= Date.parse(previous)))) return null;
    if (target !== current && !target[`${tier}_active`]) return null;

    const patch =
      tier === 'plus'
        ? { plus_active: data.plus_active, plus_expires_at: expires, plus_updated_at: updated }
        : {
            ai_active: data.ai_active,
            ai_expires_at: expires,
            ai_updated_at: updated,
            ai_subscriber_id: data.ai_subscriber_id,
          };
    queryClient.setQueryData(
      key,
      rows.map((row) => (row === target ? { ...row, ...patch } : row)),
    );
    return true;
  } catch (error) {
    debugWarn('[Premium] Haushaltsrecht konnte nicht bestätigt werden:', error);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/** Wartet nach Kauf oder Wiederherstellung auf das Recht im aktiven Haushalt. */
export async function pollHouseholdUntilEntitlementActive({
  tier,
  userId,
  activeHouseholdId,
  queryClient = defaultQueryClient,
  maxWaitMs = 8000,
  initialDelayMs = 600,
  pollIntervalMs = 1200,
}: PollHouseholdEntitlementOptions): Promise<boolean | null> {
  if (!userId || !activeHouseholdId) return null;

  const account = getActiveDatabaseAccount();
  if (account.userId !== userId) return null;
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
        const [match] = await db.getAllAsync<{
          plus_active: number;
          ai_active: number;
          plus_expires_at: string | null;
          ai_expires_at: string | null;
        }>(
          `select plus_active, ai_active, plus_expires_at, ai_expires_at from households where id = ?`,
          [activeHouseholdId],
        );
        if (getActiveDatabaseAccount().generation !== account.generation) return null;
        if (match) {
          lastConfirmedStatus = confirmsActivation(
            match[`${tier}_active`] === 1,
            match[`${tier}_expires_at`],
          );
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

  if (getActiveDatabaseAccount().generation !== account.generation) return null;
  return (
    (await confirmRemoteEntitlement(
      userId,
      activeHouseholdId,
      tier,
      queryClient,
      account.generation,
    )) ?? lastConfirmedStatus
  );
}
