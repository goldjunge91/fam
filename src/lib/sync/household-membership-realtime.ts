import type { RealtimeChannel } from '@supabase/supabase-js';
import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';

export function subscribeHouseholdMembershipRealtime(
  supabase: TypedSupabaseClient,
  userId: string,
  onMembershipChange: () => void,
): () => void {
  const topic = `household-memberships:${userId}`;
  for (const stale of supabase.getChannels()) {
    if (stale.topic === `realtime:${topic}`) void supabase.removeChannel(stale);
  }

  let stopped = false;
  const channel: RealtimeChannel = supabase
    .channel(topic)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'household_members',
        filter: `user_id=eq.${userId}`,
      },
      () => {
        if (!stopped) onMembershipChange();
      },
    )
    // DELETE unterstützt keinen Serverfilter. Nur die eigene Mitgliedschaft löst einen erneuten Abruf aus.
    .on<{ household_id: string; user_id: string }>(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'household_members' },
      ({ old }) => {
        if (!stopped && old.user_id === userId) onMembershipChange();
      },
    )
    .subscribe();

  return () => {
    stopped = true;
    void supabase.removeChannel(channel);
  };
}
