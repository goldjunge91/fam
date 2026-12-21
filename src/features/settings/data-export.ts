import { getSupabase } from '@/lib/backend/supabase/remote-client';
import type { Database } from '@/lib/database.types';

const PAGE_SIZE = 1000;

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type UserGoalRow = Database['public']['Tables']['user_goals']['Row'];
type FoodEntryRow = Database['public']['Tables']['food_entries']['Row'];
type WeightEntryRow = Database['public']['Tables']['weight_entries']['Row'];
type ChildProfileRow = Database['public']['Tables']['child_profiles']['Row'];
type HouseholdMemberRow = Database['public']['Tables']['household_members']['Row'];

export type UserDataExport = {
  exportedAt: string;
  format: 'fam-user-export-v1';
  profile: ProfileRow | null;
  aiConsent: Database['public']['Tables']['ai_consents']['Row'] | null;
  goals: UserGoalRow[];
  foodEntries: FoodEntryRow[];
  weightEntries: WeightEntryRow[];
  childProfiles: ChildProfileRow[];
  householdMemberships: HouseholdMemberRow[];
  gamification: GamificationDataExport;
};

/** Persoenlicher Gamification-Export (Design 17.4): alle privaten Klassen. */
export type GamificationDataExport = {
  personalParticipation: Record<string, unknown>[];
  personalIntervals: Record<string, unknown>[];
  householdParticipation: Record<string, unknown>[];
  householdIntervals: Record<string, unknown>[];
  privateSourceOutcomes: Record<string, unknown>[];
  personalContributions: Record<string, unknown>[];
  xpGrants: Record<string, unknown>[];
  achievementStates: Record<string, unknown>[];
  privateChallengeInstances: Record<string, unknown>[];
  privateChallengeInputs: Record<string, unknown>[];
  activeDays: Record<string, unknown>[];
  protectionDays: Record<string, unknown>[];
  protectionGrants: Record<string, unknown>[];
  personalStreaks: Record<string, unknown>[];
  accountTimezoneVersions: Record<string, unknown>[];
  legacyMigrations: Record<string, unknown>[];
  privateMealLogs: Record<string, unknown>[];
};

/** Liest alle Zeilen einer Tabelle fuer `userId`, seitenweise gegen `PAGE_SIZE`. */
async function fetchAllPages<T>(
  table: 'user_goals' | 'food_entries' | 'weight_entries',
  userId: string,
): Promise<T[]> {
  const rows: T[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await getSupabase()
      .from(table)
      .select('*')
      .eq('user_id', userId)
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;

    rows.push(...(data as T[]));
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return rows;
}

type GamificationOwnerTable =
  | 'gamification_personal_participation'
  | 'gamification_personal_intervals'
  | 'gamification_household_participation'
  | 'gamification_household_intervals'
  | 'gamification_personal_contributions'
  | 'gamification_xp_grants'
  | 'gamification_achievement_states'
  | 'gamification_private_challenge_instances'
  | 'gamification_private_challenge_inputs'
  | 'gamification_personal_active_days'
  | 'gamification_protection_days'
  | 'gamification_protection_grants'
  | 'gamification_personal_streaks'
  | 'gamification_account_timezone_versions'
  | 'gamification_legacy_migrations'
  | 'private_meal_logs';

/** Liest alle Zeilen einer Owner-Tabelle des Accounts, seitenweise. */
async function fetchOwnerPages<T>(table: GamificationOwnerTable, userId: string): Promise<T[]> {
  const rows: T[] = [];
  let from = 0;
  while (true) {
    const { data, error } = await getSupabase()
      .from(table)
      .select('*')
      .eq('owner_account_id', userId)
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    rows.push(...(data as T[]));
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return rows;
}

/** Liest alle Zeilen von gamification_private_source_outcomes_v seitenweise. */
async function fetchPrivateSourceOutcomePages(): Promise<Record<string, unknown>[]> {
  const supabase = getSupabase();
  const rows: Record<string, unknown>[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('gamification_private_source_outcomes_v')
      .select('*')
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;

    rows.push(...(data as Record<string, unknown>[]));
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return rows;
}

async function fetchGamificationData(userId: string): Promise<GamificationDataExport> {
  const [
    personalParticipation,
    personalIntervals,
    householdParticipation,
    householdIntervals,
    privateSourceOutcomes,
    personalContributions,
    xpGrants,
    achievementStates,
    privateChallengeInstances,
    privateChallengeInputs,
    activeDays,
    protectionDays,
    protectionGrants,
    personalStreaks,
    accountTimezoneVersions,
    legacyMigrations,
    privateMealLogs,
  ] = await Promise.all([
    fetchOwnerPages<Record<string, unknown>>('gamification_personal_participation', userId),
    fetchOwnerPages<Record<string, unknown>>('gamification_personal_intervals', userId),
    fetchOwnerPages<Record<string, unknown>>('gamification_household_participation', userId),
    fetchOwnerPages<Record<string, unknown>>('gamification_household_intervals', userId),
    fetchPrivateSourceOutcomePages(),
    fetchOwnerPages<Record<string, unknown>>('gamification_personal_contributions', userId),
    fetchOwnerPages<Record<string, unknown>>('gamification_xp_grants', userId),
    fetchOwnerPages<Record<string, unknown>>('gamification_achievement_states', userId),
    fetchOwnerPages<Record<string, unknown>>('gamification_private_challenge_instances', userId),
    fetchOwnerPages<Record<string, unknown>>('gamification_private_challenge_inputs', userId),
    fetchOwnerPages<Record<string, unknown>>('gamification_personal_active_days', userId),
    fetchOwnerPages<Record<string, unknown>>('gamification_protection_days', userId),
    fetchOwnerPages<Record<string, unknown>>('gamification_protection_grants', userId),
    fetchOwnerPages<Record<string, unknown>>('gamification_personal_streaks', userId),
    fetchOwnerPages<Record<string, unknown>>('gamification_account_timezone_versions', userId),
    fetchOwnerPages<Record<string, unknown>>('gamification_legacy_migrations', userId),
    fetchOwnerPages<Record<string, unknown>>('private_meal_logs', userId),
  ]);
  return {
    personalParticipation,
    personalIntervals,
    householdParticipation,
    householdIntervals,
    privateSourceOutcomes,
    personalContributions,
    xpGrants,
    achievementStates,
    privateChallengeInstances,
    privateChallengeInputs,
    activeDays,
    protectionDays,
    protectionGrants,
    personalStreaks,
    accountTimezoneVersions,
    legacyMigrations,
    privateMealLogs,
  };
}

export async function buildUserDataExport(userId: string): Promise<UserDataExport> {
  const supabase = getSupabase();

  const [
    profileResult,
    consentResult,
    childProfilesResult,
    membershipsResult,
    goals,
    foodEntries,
    weightEntries,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('ai_consents').select('*').eq('user_id', userId).maybeSingle(),
    // Kinderprofile mit exportieren, da der Nutzer sie verwaltet.
    supabase.from('child_profiles').select('*').eq('managed_by', userId),
    supabase.from('household_members').select('*').eq('user_id', userId),
    fetchAllPages<UserGoalRow>('user_goals', userId),
    fetchAllPages<FoodEntryRow>('food_entries', userId),
    fetchAllPages<WeightEntryRow>('weight_entries', userId),
  ]);

  if (profileResult.error) throw profileResult.error;
  if (consentResult.error) throw consentResult.error;
  if (childProfilesResult.error) throw childProfilesResult.error;
  if (membershipsResult.error) throw membershipsResult.error;

  const gamification = await fetchGamificationData(userId);
  return {
    exportedAt: new Date().toISOString(),
    format: 'fam-user-export-v1',
    profile: profileResult.data,
    aiConsent: consentResult.data,
    goals,
    foodEntries,
    weightEntries,
    childProfiles: childProfilesResult.data ?? [],
    householdMemberships: membershipsResult.data ?? [],
    gamification,
  };
}
