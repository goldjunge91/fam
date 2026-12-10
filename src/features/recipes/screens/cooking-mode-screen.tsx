import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { useOptionalActiveHousehold } from '@/features/household/active-household-provider';
import { usePremium } from '@/features/premium/premium-provider';
import { toCookingRecipeDetail, useCatalogRecipe } from '../catalog/use-recipe-catalog';
import { CookingModeFinished } from '../components/cooking-mode/cooking-mode-finished';
import { CookingModePlusFlow } from '../components/cooking-mode/cooking-mode-plus-flow';
import { CookingModeShell } from '../components/cooking-mode/cooking-mode-shell';
import { FreeCookingMode } from '../components/cooking-mode/free-cooking-mode';
import {
  type CookingSessionDomain,
  type CookingSessionRecord,
  createCookingSessionDomain,
} from '../domain/cooking-session';
import { flattenRecipeItems } from '../domain/ingredient-mentions';
import {
  replaceIngredientInText,
  replaceIngredientName,
  type TemporaryIngredientSwap,
} from '../domain/temporary-ingredient-swap';
import { useRecipeDetail } from '../hooks/use-recipes';

const styles = StyleSheet.create((theme) => ({
  loading: {
    padding: theme.space.xxxl,
    textAlign: 'center',
  },
  context: {
    paddingHorizontal: theme.space.xxl,
    paddingTop: theme.space.sm,
  },
}));

function CookingModeLoading() {
  const { t } = useTranslation();
  return (
    <CookingModeShell title={t('recipes.cooking.title')} backLabel={t('recipes.cooking.back')}>
      <Txt variant="caption" tone="secondary" style={styles.loading}>
        {t('recipes.cooking.loading')}
      </Txt>
    </CookingModeShell>
  );
}

function firstSearchParam(value: string | string[] | undefined): string | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  return typeof candidate === 'string' && candidate.trim().length > 0 ? candidate.trim() : null;
}

export function CookingModeScreen() {
  const { id, slug, swapIngredient, swapReplacement } = useLocalSearchParams<{
    id?: string;
    slug?: string;
    swapIngredient?: string;
    swapReplacement?: string;
  }>();
  const { t } = useTranslation();
  const temporarySwap = useMemo<TemporaryIngredientSwap | null>(() => {
    const ingredientName = firstSearchParam(swapIngredient);
    const replacement = firstSearchParam(swapReplacement);
    if (
      !ingredientName ||
      !replacement ||
      ingredientName.length > 120 ||
      replacement.length > 120
    ) {
      return null;
    }
    return { ingredientName, replacement };
  }, [swapIngredient, swapReplacement]);
  const recipeQuery = useRecipeDetail(id);
  const catalogQuery = useCatalogRecipe(slug);
  const catalogData = catalogQuery.data;
  const data = recipeQuery.data ?? (catalogData ? toCookingRecipeDetail(catalogData) : null);
  const isCatalog = !id && Boolean(slug);
  const isLoading = isCatalog ? catalogQuery.isLoading : recipeQuery.isLoading;
  const { hasPlus } = usePremium();
  const { session } = useSession();
  const activeHousehold = useOptionalActiveHousehold();
  const accountId = session?.user.id ?? null;
  const householdId = activeHousehold?.activeHouseholdId ?? data?.recipe.household_id ?? null;
  const recipeId = data?.recipe.id ?? null;
  const cookingSessionDomain = useMemo<CookingSessionDomain | null>(
    () => (accountId ? createCookingSessionDomain({ accountId }) : null),
    [accountId],
  );
  const [finished, setFinished] = useState(false);
  const [lastPlusStepIndex, setLastPlusStepIndex] = useState(0);
  const [cookingSession, setCookingSession] = useState<CookingSessionRecord | null>(null);
  const [handsFreeChoice, setHandsFreeChoice] = useState<{
    key: string;
    enabled: boolean;
  } | null>(null);
  const handsFreePromptedRef = useRef<string | null>(null);
  const finishingRef = useRef(false);
  const handsFreePromptKey =
    data && data.steps.length > 0
      ? `${isCatalog ? 'catalog' : 'recipe'}:${isCatalog ? (slug ?? data.recipe.id) : data.recipe.id}`
      : null;
  const handsFreeEnabled = handsFreeChoice?.key === handsFreePromptKey && handsFreeChoice.enabled;
  const displayedSteps = useMemo(
    () =>
      data?.steps.map((step) => ({
        ...step,
        text: replaceIngredientInText(step.text, temporarySwap),
      })) ?? [],
    [data, temporarySwap],
  );
  const displayedIngredients = useMemo(
    () =>
      data
        ? flattenRecipeItems(data.items, data.productsById).map((ingredient) => ({
            ...ingredient,
            name: replaceIngredientName(ingredient.name, temporarySwap),
          }))
        : [],
    [data, temporarySwap],
  );
  useEffect(() => {
    if (!hasPlus || !handsFreePromptKey || handsFreePromptedRef.current === handsFreePromptKey) {
      return;
    }

    handsFreePromptedRef.current = handsFreePromptKey;
    setHandsFreeChoice({ key: handsFreePromptKey, enabled: false });
    Alert.alert(t('recipes.cooking.handsFreeTitle'), t('recipes.cooking.handsFreeMessage'), [
      {
        text: t('recipes.cooking.no'),
        style: 'cancel',
        onPress: () => setHandsFreeChoice({ key: handsFreePromptKey, enabled: false }),
      },
      {
        text: t('recipes.cooking.enableHandsFree'),
        onPress: () => setHandsFreeChoice({ key: handsFreePromptKey, enabled: true }),
      },
    ]);
  }, [handsFreePromptKey, hasPlus, t]);

  useEffect(() => {
    if (!hasPlus || !cookingSessionDomain || !householdId || !recipeId) return;

    let cancelled = false;
    void cookingSessionDomain
      .startSession({ householdId, recipeId })
      .then((record) => {
        if (!cancelled) setCookingSession(record);
      })
      .catch(() => {
        // Der Kochmodus bleibt sichtbar. Ohne dauerhafte Session gibt es keinen Abschluss.
      });

    return () => {
      cancelled = true;
    };
  }, [cookingSessionDomain, hasPlus, householdId, recipeId]);

  const ensureCookingSession = useCallback(async (): Promise<CookingSessionRecord | null> => {
    if (!cookingSessionDomain || !recipeId || !householdId) return null;
    if (cookingSession?.recipeId === recipeId && cookingSession.householdId === householdId) {
      return cookingSession;
    }

    const started = await cookingSessionDomain.startSession({ householdId, recipeId });
    setCookingSession(started);
    return started;
  }, [cookingSession, cookingSessionDomain, householdId, recipeId]);

  const finishCookingSession = useCallback(
    async (stepIndex?: number) => {
      if (finishingRef.current) return;
      finishingRef.current = true;

      try {
        if (stepIndex !== undefined) setLastPlusStepIndex(stepIndex);
        setHandsFreeChoice((current) =>
          current?.key === handsFreePromptKey ? { ...current, enabled: false } : current,
        );
        const session = await ensureCookingSession();
        if (!session || !cookingSessionDomain) return;

        const completed =
          session.state === 'reopened'
            ? await cookingSessionDomain.recompleteSession({ sessionId: session.sessionId })
            : await cookingSessionDomain.completeSession({ sessionId: session.sessionId });
        setCookingSession(completed);
        setFinished(true);
      } catch {
        // Ohne persistierte Evidence bleibt der Finished Screen geschlossen.
      } finally {
        finishingRef.current = false;
      }
    },
    [cookingSessionDomain, ensureCookingSession, handsFreePromptKey],
  );

  const reopenCookingSession = useCallback(async () => {
    if (!cookingSessionDomain || !cookingSession?.completionEvidence) {
      setFinished(false);
      return;
    }

    try {
      const reopened = await cookingSessionDomain.reopenSession({
        sessionId: cookingSession.sessionId,
      });
      setCookingSession(reopened);
      setFinished(false);
    } catch {
      // Ein fehlender Reopen-Command darf den bestätigten Abschluss nicht löschen.
    }
  }, [cookingSession, cookingSessionDomain]);

  if (isLoading || !data) return <CookingModeLoading />;
  if (!hasPlus) return <FreeCookingMode data={data} temporarySwap={temporarySwap} />;
  if (finished) {
    return (
      <CookingModeFinished
        recipe={data.recipe}
        onBack={reopenCookingSession}
        isCatalog={isCatalog}
      />
    );
  }

  return (
    <CookingModeShell title={t('recipes.cooking.title')} backLabel={t('recipes.cooking.close')}>
      {temporarySwap ? (
        <Txt variant="caption" tone="secondary" style={styles.context}>
          {t('recipes.cooking.temporarySwap', {
            ingredient: temporarySwap.ingredientName,
            replacement: temporarySwap.replacement,
          })}
        </Txt>
      ) : null}
      <CookingModePlusFlow
        recipe={data.recipe}
        steps={displayedSteps}
        ingredients={displayedIngredients}
        catalogStepImages={catalogData?.stepImages}
        initialStepIndex={lastPlusStepIndex}
        handsFreeEnabled={handsFreeEnabled}
        onFinish={finishCookingSession}
      />
    </CookingModeShell>
  );
}
