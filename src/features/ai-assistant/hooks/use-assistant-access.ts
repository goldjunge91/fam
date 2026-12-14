import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';
import { pollHouseholdUntilEntitlementActive } from '@/features/premium/household-entitlement-sync';
import { usePremium } from '@/features/premium/premium-provider';
import { syncRevenueCatAiEntitlement } from '@/features/premium/revenuecat-entitlement-sync';
import { hasAIEntitlement, restorePurchases } from '@/lib/backend/revenuecat';
import { getAiCreditStatus } from '../data/assistant-api';

/** Owns assistant access checks, household entitlement restore, and credit status. */
export function useAssistantAccess(userId: string | undefined, householdId: string | null) {
  const { t } = useTranslation();
  const { hasAI, refresh: refreshPremium } = usePremium();
  const [creditStatus, setCreditStatus] = useState<Awaited<
    ReturnType<typeof getAiCreditStatus>
  > | null>(null);
  const [isRestoringPurchases, setIsRestoringPurchases] = useState(false);

  useEffect(() => {
    if (!householdId || !hasAI) {
      setCreditStatus(null);
      return;
    }

    let current = true;
    void getAiCreditStatus(householdId)
      .then((status) => {
        if (current) setCreditStatus(status);
      })
      .catch(() => {
        if (current) setCreditStatus(null);
      });
    return () => {
      current = false;
    };
  }, [hasAI, householdId]);

  /** Refreshes credits without clearing the last known status on failure. */
  const refreshCreditStatus = useCallback(async () => {
    if (!householdId) return null;
    const status = await getAiCreditStatus(householdId);
    setCreditStatus(status);
    return status;
  }, [householdId]);

  /** Restores the AI purchase and waits until its household entitlement is active. */
  const restoreAIEntitlement = useCallback(async () => {
    if (isRestoringPurchases) return;
    setIsRestoringPurchases(true);
    try {
      const result = await restorePurchases();
      if (!result.ok) {
        Alert.alert(
          t('aiAssistant.restore.failedTitle'),
          result.error instanceof Error
            ? result.error.message
            : t('aiAssistant.restore.genericFailure'),
        );
        return;
      }

      await refreshPremium();
      if (!hasAIEntitlement(result.customerInfo)) {
        Alert.alert(
          t('aiAssistant.restore.noEntitlementTitle'),
          t('aiAssistant.restore.noEntitlementMessage'),
        );
        return;
      }

      const synced = await syncRevenueCatAiEntitlement(householdId, result.customerInfo);
      const householdActive = userId
        ? await pollHouseholdUntilEntitlementActive({
            tier: 'ai',
            userId,
            activeHouseholdId: householdId,
          })
        : null;
      await refreshPremium();

      if (!synced || householdActive === null) {
        Alert.alert(t('aiAssistant.restore.failedTitle'), t('aiAssistant.restore.genericFailure'));
        return;
      }

      if (!householdActive) {
        Alert.alert(
          t('aiAssistant.restore.householdInactiveTitle'),
          t('aiAssistant.restore.householdInactiveMessage'),
          [
            { text: t('aiAssistant.restore.later'), style: 'cancel' },
            {
              text: t('aiAssistant.restore.retry'),
              onPress: () => void restoreAIEntitlement(),
            },
          ],
        );
        return;
      }

      Alert.alert(t('aiAssistant.restore.successTitle'), t('aiAssistant.restore.successMessage'));
    } catch (restoreError) {
      Alert.alert(
        t('aiAssistant.restore.failedTitle'),
        restoreError instanceof Error
          ? restoreError.message
          : t('aiAssistant.restore.genericFailure'),
      );
    } finally {
      setIsRestoringPurchases(false);
    }
  }, [householdId, isRestoringPurchases, refreshPremium, t, userId]);

  return { creditStatus, hasAI, isRestoringPurchases, refreshCreditStatus, restoreAIEntitlement };
}
