import { useQuery } from '@tanstack/react-query';
import {
  fromStoredProfileFoodRules,
  type ProfileFoodRules,
  toStoredProfileFoodRules,
} from '@/features/profile/domain/food-rules';
import { getSupabase } from '@/lib/backend/supabase/remote-client';

export type SavedRules = ProfileFoodRules & { revision?: string; consent?: boolean };
export function profileFoodRulesQueryKey(userId: string | undefined, childId?: string) {
  return childId
    ? (['child-food-rules', userId, childId] as const)
    : (['profile-food-rules', userId] as const);
}

export async function fetchProfileFoodRules(userId: string, childId?: string): Promise<SavedRules> {
  const fields =
    'allergy_codes, custom_allergies, intolerance_codes, custom_intolerances, disliked_foods, updated_at, health_consent_version';
  const db = getSupabase();
  const { data, error } = childId
    ? await db
        .from('child_profile_food_rules')
        .select(fields)
        .eq('child_profile_id', childId)
        .maybeSingle()
    : await db.from('profile_food_rules').select(fields).eq('user_id', userId).maybeSingle();
  if (error) throw new Error(error.message);
  return {
    ...fromStoredProfileFoodRules(data),
    ...(data?.updated_at
      ? { revision: data.updated_at, consent: data.health_consent_version === 1 }
      : {}),
  };
}

export function useProfileFoodRules(userId: string | undefined, childId?: string) {
  return useQuery({
    queryKey: profileFoodRulesQueryKey(userId, childId),
    queryFn: () => fetchProfileFoodRules(userId as string, childId),
    enabled: Boolean(userId),
    gcTime: 0,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });
}

export function needsHealthConsent(rules: ProfileFoodRules) {
  return rules.allergies.length + rules.intolerances.length > 0;
}

export async function saveProfileFoodRules(
  userId: string,
  rules: ProfileFoodRules,
  decision: { revision?: string; accepted: boolean; childId?: string; guardian?: boolean },
) {
  const { revision, childId, accepted, guardian } = decision;
  const sensitive = needsHealthConsent(rules);
  if (sensitive && (!accepted || (childId && !guardian)))
    throw new Error('food_rule_consent_required');
  const values = {
    ...toStoredProfileFoodRules(rules),
    health_consent_version: sensitive ? 1 : null,
  };
  const db = getSupabase();
  // Ein veraltetes Formular darf einen zwischenzeitlichen Widerruf nicht überschreiben.
  const write = childId
    ? revision
      ? db
          .from('child_profile_food_rules')
          .update(values)
          .eq('child_profile_id', childId)
          .eq('updated_at', revision)
      : db.from('child_profile_food_rules').insert({ ...values, child_profile_id: childId })
    : revision
      ? db
          .from('profile_food_rules')
          .update(values)
          .eq('user_id', userId)
          .eq('updated_at', revision)
      : db.from('profile_food_rules').insert({ ...values, user_id: userId });
  const { error, data } = await write.select('updated_at').single();
  if (error || !data) throw new Error('food_rules_save_failed');
  return data.updated_at;
}
