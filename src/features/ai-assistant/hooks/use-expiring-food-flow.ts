import { useCallback, useEffect, useMemo, useState } from 'react';
import { getExpiryInfo } from '@/features/inventory/expiry';
import type { LocalInventoryItem } from '@/features/inventory/use-inventory-items';

const EXPIRING_FLOW_DELAY_MS = 300;
const EXPIRING_COOKING_PROMPT = 'cook';

export const STARTER_PROMPTS = ['cook', 'useSoon', 'planWeek'] as const;
export type StarterPrompt = (typeof STARTER_PROMPTS)[number];
export type ExpiringFlowStage = 'checking' | 'selecting' | 'idle';

/** Owns expiring-item selection and the temporary cooking prompt flow. */
export function useExpiringFoodFlow(inventoryItems: readonly LocalInventoryItem[]) {
  const [selectedLotIds, setSelectedLotIds] = useState<string[]>([]);
  const [stage, setStage] = useState<ExpiringFlowStage>('idle');
  const [prompt, setPrompt] = useState<StarterPrompt | null>(null);

  const expiringItems = useMemo(() => {
    const today = new Date();
    return inventoryItems.filter((item) => {
      const bucket = getExpiryInfo(item.expiry_date, today).bucket;
      return bucket === 'expired' || bucket === 'critical' || bucket === 'soon';
    });
  }, [inventoryItems]);
  const expiringItemIds = useMemo(() => expiringItems.map((item) => item.id), [expiringItems]);

  useEffect(() => {
    setSelectedLotIds(expiringItemIds.length > 1 ? expiringItemIds : []);
  }, [expiringItemIds]);

  useEffect(() => {
    if (stage !== 'checking') return;
    const timeoutId = setTimeout(() => setStage('selecting'), EXPIRING_FLOW_DELAY_MS);
    return () => clearTimeout(timeoutId);
  }, [stage]);

  /** Resets the temporary flow while keeping the current inventory selection. */
  const reset = useCallback(() => {
    setStage('idle');
    setPrompt(null);
  }, []);

  /** Starts the picker only for the cooking prompt with multiple eligible items. */
  const startFromPrompt = useCallback(
    (nextPrompt: StarterPrompt, hasAttachments: boolean) => {
      const shouldStart =
        nextPrompt === EXPIRING_COOKING_PROMPT && expiringItems.length > 1 && !hasAttachments;
      if (!shouldStart) {
        reset();
        return false;
      }

      setSelectedLotIds(expiringItemIds);
      setPrompt(EXPIRING_COOKING_PROMPT);
      setStage('checking');
      return true;
    },
    [expiringItemIds, expiringItems.length, reset],
  );

  /** Toggles one inventory lot in the current selection. */
  const toggleLot = useCallback((lotId: string) => {
    setSelectedLotIds((current) =>
      current.includes(lotId) ? current.filter((id) => id !== lotId) : [...current, lotId],
    );
  }, []);

  /** Selects all items currently eligible for the expiring-food flow. */
  const selectAll = useCallback(() => setSelectedLotIds(expiringItemIds), [expiringItemIds]);

  /** Clears the current expiring-item selection. */
  const clearSelection = useCallback(() => setSelectedLotIds([]), []);

  /** Keeps manual text edits from attaching the starter prompt to a later request. */
  const clearPrompt = useCallback(() => setPrompt(null), []);

  /** Returns focused lot IDs only for an active cooking prompt without attachments. */
  const getFocusedLotIds = useCallback(
    (hasAttachments: boolean) =>
      stage === 'selecting' &&
      prompt === EXPIRING_COOKING_PROMPT &&
      !hasAttachments &&
      expiringItems.length > 1
        ? selectedLotIds
        : undefined,
    [expiringItems.length, prompt, selectedLotIds, stage],
  );

  return {
    clearPrompt,
    clearSelection,
    expiringItems,
    getFocusedLotIds,
    isChecking: stage === 'checking',
    prompt,
    reset,
    selectAll,
    selectedLotIds,
    stage,
    startFromPrompt,
    toggleLot,
  };
}
