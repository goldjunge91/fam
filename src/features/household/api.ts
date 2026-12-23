import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/features/auth/session-provider';
import { householdsQueryKey } from '@/features/household/query-keys';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { getSupabase } from '@/lib/backend/supabase/remote-client';
import type { Database } from '@/lib/database.types';
import { getDatabase } from '@/lib/db/local-client';
import { APP_ERROR_CODES, AppError } from '@/lib/errors/app-error';
import { triggerHouseholdsPull } from '@/lib/sync/household-bootstrap-sync';

export { HOUSEHOLDS_QUERY_KEY, householdsQueryKey } from '@/features/household/query-keys';

export type Household = {
  id: string;
  name: string;
  created_by: string | null;
  created_at: string | null;
  plus_active: boolean;
  plus_expires_at: string | null;
  plus_updated_at: string | null;
  ai_active: boolean;
  ai_expires_at: string | null;
  ai_updated_at: string | null;
  ai_subscriber_id: string | null;
};

/** SQLite speichert die beiden booleschen Server-Projektionen als 0/1. */
type HouseholdRow = Omit<Household, 'plus_active' | 'ai_active'> & {
  plus_active: number;
  ai_active: number;
};

export function useHouseholds() {
  const { session, accountReady } = useSession();
  const userId = accountReady ? session?.user.id : undefined;

  return useQuery({
    queryKey: householdsQueryKey(userId),
    queryFn: async () => {
      const db = await getDatabase();
      const rows = await db.getAllAsync<HouseholdRow>(
        `select id, name, created_by, created_at,
                plus_active, plus_expires_at, plus_updated_at,
                ai_active, ai_expires_at, ai_updated_at, ai_subscriber_id
         from households order by created_at asc`,
      );
      return rows.map((row) => ({
        ...row,
        plus_active: row.plus_active === 1,
        ai_active: row.ai_active === 1,
      }));
    },
    enabled: accountReady && !!userId,
    networkMode: 'always',
  });
}

export function useCreateHouseholdMutation() {
  const queryClient = useQueryClient();
  const { session } = useSession();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async (householdName: string) => {
      const { data, error } = await getSupabase().rpc('create_household', {
        household_name: householdName,
      });

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: async () => {
      if (userId) {
        await triggerHouseholdsPull(userId, queryClient);
      }
      trackAnalyticsEvent('household.create.completed');
      trackAnalyticsEvent('activation.household_ready.completed', { path: 'created' });
    },
  });
}

export function useHouseholdMembers(householdId: string, enabled = true) {
  return useQuery({
    queryKey: ['households', householdId, 'members'],
    queryFn: async () => {
      const { data, error } = await getSupabase().rpc('household_member_profiles', {
        hid: householdId,
      });

      if (error) throw new Error(error.message);
      return data ?? [];
    },
    enabled: !!householdId && enabled,
  });
}

export function useBlockedHouseholdMembers(householdId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['households', householdId, 'blocked-members'],
    queryFn: async () => {
      const { data, error } = await getSupabase().rpc('household_blocked_member_profiles', {
        hid: householdId,
      });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    enabled: !!householdId && enabled,
  });
}

export function useBlockHouseholdMemberMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ householdId, userId }: { householdId: string; userId: string }) => {
      const { error } = await getSupabase().rpc('block_household_member', {
        hid: householdId,
        blocked_uid: userId,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: (_, { householdId }) => {
      queryClient.invalidateQueries({ queryKey: ['households', householdId, 'members'] });
      queryClient.invalidateQueries({ queryKey: ['households', householdId, 'blocked-members'] });
    },
  });
}

export function useUnblockHouseholdMemberMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ householdId, userId }: { householdId: string; userId: string }) => {
      const { error } = await getSupabase().rpc('unblock_household_member', {
        hid: householdId,
        blocked_uid: userId,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: (_, { householdId }) => {
      queryClient.invalidateQueries({ queryKey: ['households', householdId, 'blocked-members'] });
    },
  });
}

export function useUpdateMemberRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      householdId,
      userId,
      role,
    }: {
      householdId: string;
      userId: string;
      role: 'admin' | 'member';
    }) => {
      const { data, error } = await getSupabase()
        .from('household_members')
        .update({ role, updated_at: new Date().toISOString() })
        .eq('household_id', householdId)
        .eq('user_id', userId);

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['households', variables.householdId, 'members'],
      });
      trackAnalyticsEvent('household.member_update.completed', { role: variables.role });
    },
  });
}

export function useRemoveMemberMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ householdId, userId }: { householdId: string; userId: string }) => {
      const { data, error } = await getSupabase()
        .from('household_members')
        .delete()
        .eq('household_id', householdId)
        .eq('user_id', userId);

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['households', variables.householdId, 'members'],
      });
      trackAnalyticsEvent('household.member_remove.completed');
    },
  });
}

export function useLeaveHouseholdMutation() {
  const queryClient = useQueryClient();
  const { session } = useSession();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async (householdId: string) => {
      // Löscht den eigenen Eintrag aus household_members (RLS erlaubt das für sich selbst)
      const { data, error } = await getSupabase()
        .from('household_members')
        .delete()
        .eq('household_id', householdId);

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: async () => {
      if (userId) {
        await triggerHouseholdsPull(userId, queryClient);
      }
      trackAnalyticsEvent('household.leave.completed');
    },
  });
}

export function useDeleteHouseholdMutation() {
  const queryClient = useQueryClient();
  const { session } = useSession();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async (householdId: string) => {
      // Kontrollierte Loeschgrenze (Grok-Review #4): Admin-Pruefung,
      // Contribution-Reversal, Grant-Neutralisierung, Refold und die
      // Guard-konforme Loeschreihenfolge liegen serverseitig. Ein direkter
      // PostgREST-Delete scheitert an den append-only-Guards.
      const { error } = await getSupabase().rpc('delete_household_with_gamification', {
        p_household_id: householdId,
      });

      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      if (userId) {
        await triggerHouseholdsPull(userId, queryClient);
      }
      trackAnalyticsEvent('household.delete.completed');
    },
  });
}

export function useHouseholdInvites(householdId: string) {
  return useQuery({
    queryKey: ['households', householdId, 'invites'],
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .from('household_invites')
        .select('*')
        .eq('household_id', householdId)
        .is('revoked_at', null)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      return data;
    },
    enabled: !!householdId,
  });
}

export function useCreateInviteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      householdId,
      createdBy,
      expiresDays = 7,
      maxUses = 1,
    }: {
      householdId: string;
      createdBy: string;
      expiresDays?: number;
      maxUses?: number;
    }) => {
      const expiresAt = new Date(Date.now() + expiresDays * 86400000).toISOString();
      const { data, error } = await getSupabase()
        .from('household_invites')
        .insert({
          household_id: householdId,
          created_by: createdBy,
          expires_at: expiresAt,
          max_uses: maxUses,
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['households', variables.householdId, 'invites'],
      });
    },
  });
}

export function useRevokeInviteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      inviteId,
      householdId: _householdId,
    }: {
      inviteId: string;
      householdId: string;
    }) => {
      const { data, error } = await getSupabase()
        .from('household_invites')
        .update({ revoked_at: new Date().toISOString() })
        .eq('id', inviteId);

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['households', variables.householdId, 'invites'],
      });
    },
  });
}

export function useRedeemInviteMutation() {
  const queryClient = useQueryClient();
  const { session } = useSession();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async (inviteToken: string) => {
      const trimmedInvite = inviteToken.trim();
      const inviteCode = /^[0-9a-f-]{36}$/i.test(trimmedInvite)
        ? trimmedInvite
        : trimmedInvite.toUpperCase().replace(/[\s-]/g, '');
      const { data, error } = await getSupabase().rpc('redeem_invite', {
        invite_code: inviteCode,
      });

      if (error) throw new Error(error.message);
      if (!data) throw new AppError(APP_ERROR_CODES.invalidInvite);
      return data;
    },
    onSuccess: async () => {
      if (userId) {
        await triggerHouseholdsPull(userId, queryClient);
      }
      trackAnalyticsEvent('household.join.completed');
      trackAnalyticsEvent('activation.household_ready.completed', { path: 'joined' });
    },
  });
}

export function useChildProfiles(householdId: string) {
  return useQuery({
    queryKey: ['households', householdId, 'children'],
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .from('child_profiles')
        .select('*')
        .eq('household_id', householdId)
        .order('created_at', { ascending: true });

      if (error) throw new Error(error.message);
      return data;
    },
    enabled: !!householdId,
  });
}

export function useAddChildProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      householdId,
      displayName,
      birthDate,
      sex,
      heightCm,
      managedBy,
    }: {
      householdId: string;
      displayName: string;
      birthDate?: string | null;
      sex?: string | null;
      heightCm?: number | null;
      managedBy?: string | null;
    }) => {
      const { data, error } = await getSupabase()
        .from('child_profiles')
        .insert({
          household_id: householdId,
          display_name: displayName,
          birth_date: birthDate ?? null,
          sex: sex ?? null,
          height_cm: heightCm ?? null,
          managed_by: managedBy ?? null,
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['households', variables.householdId, 'children'],
      });
    },
  });
}

export function useDeleteChildProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, householdId: _householdId }: { id: string; householdId: string }) => {
      const { data, error } = await getSupabase().from('child_profiles').delete().eq('id', id);

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['households', variables.householdId, 'children'],
      });
    },
  });
}

export function useUpdateChildProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      householdId: _householdId,
      displayName,
      birthDate,
      sex,
      heightCm,
    }: {
      id: string;
      householdId: string;
      displayName?: string;
      birthDate?: string | null;
      sex?: string | null;
      heightCm?: number | null;
    }) => {
      const updates: Database['public']['Tables']['child_profiles']['Update'] = {
        updated_at: new Date().toISOString(),
      };
      if (displayName !== undefined) updates.display_name = displayName;
      if (birthDate !== undefined) updates.birth_date = birthDate;
      if (sex !== undefined) updates.sex = sex;
      if (heightCm !== undefined) updates.height_cm = heightCm;

      const { data, error } = await getSupabase()
        .from('child_profiles')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['households', variables.householdId, 'children'],
      });
    },
  });
}
