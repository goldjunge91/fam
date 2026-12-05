import { useQueryClient } from '@tanstack/react-query';
import { create } from 'zustand';
import { useSession } from '@/features/auth/session-provider';
import { createWeightEntry, latestWeightEntryQueryKey } from '@/features/calorie-tracking/api';
import { markOnboardingCompleted } from '@/features/onboarding/api';
import { persistOnboardingCompleted } from '@/features/onboarding/onboarding-completion';
import { updateProfile } from '@/features/profile/api';
import {
  INITIAL_MODULE_PREFERENCES,
  saveModulePreferences,
} from '@/features/settings/module-preferences';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { getSupabase } from '@/lib/backend/supabase/remote-client';
import { APP_ERROR_CODES, AppError } from '@/lib/errors/app-error';
import { debugWarn } from '@/lib/observability/debug-log';
import { registerLocalAccountCache } from '@/lib/storage/local-account-cache-registry';
import { triggerHouseholdsPull } from '@/lib/sync/household-bootstrap-sync';
import {
  DEFAULT_HOUSEHOLD_NAME,
  type HouseholdOnboardingData,
  type ModulePreferencesData,
  type OnboardingProfileData,
  type OnboardingState,
  type PermissionsOnboardingData,
} from './types';

const initialState: OnboardingState = {
  currentStep: 1,
  profile: {},
  household: { choice: 'solo' },
  modules: INITIAL_MODULE_PREFERENCES,
  permissions: {
    notificationsRequested: false,
    cameraRequested: false,
    microphoneRequested: false,
    locationRequested: false,
  },
};

interface OnboardingStore {
  state: OnboardingState;
  isLoading: boolean;
  error: Error | null;
  updateProfileData: (data: Partial<OnboardingProfileData>) => void;
  updateHouseholdData: (data: Partial<HouseholdOnboardingData>) => void;
  updateModulesData: (data: Partial<ModulePreferencesData>) => void;
  updatePermissionsData: (data: Partial<PermissionsOnboardingData>) => void;
  setStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  setStatus: (status: { isLoading?: boolean; error?: Error | null }) => void;
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingStore>((set) => ({
  state: initialState,
  isLoading: false,
  error: null,
  updateProfileData: (data) =>
    set(({ state }) => ({ state: { ...state, profile: { ...state.profile, ...data } } })),
  updateHouseholdData: (data) =>
    set(({ state }) => ({ state: { ...state, household: { ...state.household, ...data } } })),
  updateModulesData: (data) =>
    set(({ state }) => ({ state: { ...state, modules: { ...state.modules, ...data } } })),
  updatePermissionsData: (data) =>
    set(({ state }) => ({ state: { ...state, permissions: { ...state.permissions, ...data } } })),
  setStep: (step) => set(({ state }) => ({ state: { ...state, currentStep: step } })),
  nextStep: () => set(({ state }) => ({ state: { ...state, currentStep: state.currentStep + 1 } })),
  prevStep: () =>
    set(({ state }) => ({ state: { ...state, currentStep: Math.max(1, state.currentStep - 1) } })),
  setStatus: (status) => set(status),
  reset: () => set({ state: initialState, isLoading: false, error: null }),
}));

registerLocalAccountCache('onboarding-store', () => {
  useOnboardingStore.getState().reset();
});

export function useOnboarding() {
  const store = useOnboardingStore();
  const { session } = useSession();
  const queryClient = useQueryClient();

  async function completeOnboarding(): Promise<boolean> {
    if (!session) {
      store.setStatus({ error: new AppError(APP_ERROR_CODES.missingAuthentication) });
      return false;
    }
    store.setStatus({ isLoading: true, error: null });
    try {
      const state = useOnboardingStore.getState().state;
      const profileData = {
        displayName: state.profile.displayName,
        birthDate: state.profile.birthDate,
        heightCm: state.profile.heightCm,
        weightKg: state.profile.weightKg,
        sex: state.profile.sex,
        activityLevel: state.profile.activityLevel,
      };
      const hasProfileData = Object.values(profileData).some((value) => value !== undefined);
      if (hasProfileData) {
        const { error } = await updateProfile(session.user.id, profileData);
        if (error) throw error;
      }
      if (state.profile.weightKg !== undefined) {
        await createWeightEntry({ userId: session.user.id, weightKg: state.profile.weightKg });
        await queryClient.invalidateQueries({
          queryKey: latestWeightEntryQueryKey(session.user.id),
        });
      }
      const { error: modulesError } = await saveModulePreferences(session.user.id, state.modules);
      if (modulesError) throw modulesError;
      const supabase = getSupabase();
      const { data: households, error: householdError } = await supabase
        .from('households')
        .select('id')
        .limit(1);
      if (householdError) debugWarn('Hinweis beim Prüfen bestehender Haushalte:', householdError);
      if (!households?.length) {
        const request =
          state.household.choice === 'join' && state.household.inviteCode
            ? supabase.rpc('redeem_invite', { invite_code: state.household.inviteCode.trim() })
            : supabase.rpc('create_household', {
                household_name:
                  state.household.choice === 'create'
                    ? state.household.name?.trim() || DEFAULT_HOUSEHOLD_NAME
                    : DEFAULT_HOUSEHOLD_NAME,
              });
        const { data, error } = await request;
        if (error) throw error;
        if (state.household.choice === 'join' && !data) {
          throw new AppError(APP_ERROR_CODES.invalidInvite);
        }
      }
      await triggerHouseholdsPull(session.user.id, queryClient);
      const { error } = await markOnboardingCompleted(session.user.id);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ['profile', session.user.id] });
      await persistOnboardingCompleted(session.user.id);
      trackAnalyticsEvent('onboarding.flow.completed');
      store.setStatus({ isLoading: false });
      return true;
    } catch (error) {
      store.setStatus({
        isLoading: false,
        error: error instanceof Error ? error : new AppError(APP_ERROR_CODES.saveFailed),
      });
      return false;
    }
  }

  return { ...store, completeOnboarding };
}
