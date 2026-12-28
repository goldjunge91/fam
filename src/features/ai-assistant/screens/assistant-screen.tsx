import { FlashList, type FlashListRef } from '@shopify/flash-list';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import type { TFunction } from 'i18next';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { BackButton } from '@/components/layout/back-button';
import { HubScreen } from '@/components/layout/hub-screen';
import { controlSizes, rs } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { Badge, Button, Card, IconButton, Press, Surface, TextField, Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { ReportContentSheet, type ReportTarget } from '@/features/feedback/report-content-sheet';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { RecipePreviewCard } from '@/features/recipes/components/recipe-preview-card';
import { formatIsoDate } from '@/lib/format/format-date';
import { formatAmount } from '@/lib/format/package-size';
import { getUnitLabel } from '@/lib/units';
import { AssistantProposalCard } from '../components/assistant-proposal-card';
import { displayRecipeDraft } from '../data/recipe-ingredient-lines';
import { useAssistantAccess } from '../hooks/use-assistant-access';
import { useAssistantConversation } from '../hooks/use-assistant-conversation';
import { useAssistantProposalActions } from '../hooks/use-assistant-proposal-actions';
import { upsertAssistantThread, useAssistantThreads } from '../hooks/use-assistant-threads';
import type {
  AssistantAttachmentInput,
  AssistantMessage,
  AssistantPageContext,
  AssistantRecipeReference,
  AssistantThread,
  AssistantToolName,
  RecipeShoppingMode,
} from '../types';

const STARTER_PROMPTS = ['cook', 'useSoon', 'planWeek'] as const;
type StarterPrompt = (typeof STARTER_PROMPTS)[number];
type KeyboardAvoidanceBehavior = 'height' | 'padding';

/** Selects the keyboard response for the current platform. */
export function getAssistantKeyboardBehavior(
  platform: typeof Platform.OS,
): KeyboardAvoidanceBehavior | undefined {
  if (platform === 'ios') return 'padding';
  if (platform === 'android') return 'height';
  return undefined;
}

type AssistantToolIcon =
  | 'search'
  | 'archive'
  | 'shopping-cart'
  | 'calendar'
  | 'shuffle'
  | 'plus-circle';

const ASSISTANT_TOOL_TRACE = {
  search_recipes: { icon: 'search' },
  get_inventory: { icon: 'archive' },
  get_shopping_list: { icon: 'shopping-cart' },
  propose_meal_plan: { icon: 'calendar' },
  suggest_ingredient_swap: { icon: 'shuffle' },
  propose_shopping_list_item: { icon: 'plus-circle' },
  propose_shopping_list_items: { icon: 'plus-circle' },
  propose_recipe: { icon: 'plus-circle' },
} satisfies Record<AssistantToolName, { icon: AssistantToolIcon }>;

const MESSAGE_LIST_SCROLL_POSITION = {
  autoscrollToBottomThreshold: 0.2,
  startRenderingFromBottom: true,
} as const;

const styles = StyleSheet.create((theme) => ({
  keyboardAvoider: {
    flex: 1,
  },
  root: {
    flex: 1,
    paddingHorizontal: theme.space.lg,
  },
  threadStrip: {
    flexGrow: 0,
    maxHeight: rs(220),
    marginBottom: theme.space.md,
  },
  threadStripContent: {
    gap: theme.space.xs,
    padding: theme.space.sm,
  },
  selectionButton: {
    flex: 1,
    minHeight: controlSizes.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: theme.space.md,
  },
  threadHistoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.xs,
  },
  threadHistory: {
    gap: theme.space.sm,
    marginBottom: theme.space.md,
  },
  threadHistoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.xs,
  },
  creditHeader: {
    alignItems: 'center',
    marginBottom: theme.space.md,
  },
  creditNote: {
    textAlign: 'center',
  },
  conversationDate: {
    alignItems: 'center',
    paddingBottom: theme.space.md,
  },
  messageList: {
    flex: 1,
  },
  messageListContent: {
    gap: theme.space.lg,
    paddingBottom: theme.space.md,
  },
  messageRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space.sm,
  },
  userMessageRow: {
    justifyContent: 'flex-end',
  },
  assistantMessageRow: {
    justifyContent: 'flex-start',
  },
  userMessageStack: {
    maxWidth: '88%',
    alignItems: 'flex-end',
  },
  assistantMessageStack: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: theme.space.xs,
  },
  assistantAvatar: {
    width: rs(40),
    height: rs(40),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.space.xs,
  },
  messageSuggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.sm,
    marginTop: theme.space.sm,
  },
  messageReport: { minHeight: controlSizes.touchTarget, justifyContent: 'center' },
  recipeReferences: {
    width: '100%',
    gap: theme.space.sm,
    marginTop: theme.space.sm,
  },
  assistantWorking: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
    paddingHorizontal: theme.space.xs,
    paddingVertical: theme.space.sm,
  },
  assistantWorkingText: {
    flex: 1,
  },
  toolTraceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.xs,
    marginTop: theme.space.xs,
  },
  messageBubble: {
    maxWidth: '100%',
    borderRadius: theme.radius.lg,
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.md,
    backgroundColor: theme.backgroundElement,
  },
  userMessageBubble: {
    backgroundColor: theme.backgroundSoft,
  },
  composer: {
    paddingTop: theme.space.md,
    marginBottom: theme.space.xxxl,
    gap: theme.space.xs,
  },
  contextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.xs,
    paddingHorizontal: theme.space.xs,
  },
  contextLabel: {
    flex: 1,
  },
  attachmentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.xs,
    paddingHorizontal: theme.space.xs,
  },
  attachmentName: {
    maxWidth: '90%',
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.space.sm,
  },
  composerField: {
    flex: 1,
    minWidth: 0,
  },
  composerInput: {
    flex: 1,
    minHeight: rs(56),
    maxHeight: rs(144),
  },
  assistantError: {
    gap: theme.space.xs,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.md,
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.xxl,
  },
  starterPrompts: {
    alignSelf: 'stretch',
    gap: theme.space.sm,
    marginTop: theme.space.sm,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.md,
  },
}));

type AssistantRouteParams = {
  initialMessage?: string | string[];
  newThread?: string | string[];
  focusedInventoryLotIds?: string | string[];
  recipeShoppingMode?: string | string[];
  pageContextKind?: string | string[];
  pageContextRecipeId?: string | string[];
  pageContextWeekStart?: string | string[];
};

/** Returns the first non-empty search parameter value. */
function firstSearchParam(value: string | string[] | undefined): string | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  return typeof candidate === 'string' && candidate.trim().length > 0 ? candidate.trim() : null;
}

/** Parses focused inventory lots and enforces the Gateway's request limit. */
function parseFocusedInventoryLotIds(value: string | string[] | undefined): string[] | undefined {
  const rawIds = Array.isArray(value) ? value : value?.split(',');
  if (!rawIds) return undefined;
  const ids = [...new Set(rawIds.map((id) => id.trim()).filter(Boolean))];
  return ids.length > 0 && ids.length <= 50 ? ids : undefined;
}

/** Parses supported recipe and meal-plan context from route parameters. */
function parseAssistantPageContext(params: AssistantRouteParams): AssistantPageContext | null {
  const kind = firstSearchParam(params.pageContextKind);
  if (kind === 'recipe') {
    const recipeId = firstSearchParam(params.pageContextRecipeId);
    return recipeId ? { kind, recipeId } : null;
  }
  if (kind === 'meal_plan') {
    const weekStartDate = firstSearchParam(params.pageContextWeekStart);
    return weekStartDate ? { kind, weekStartDate } : null;
  }
  return null;
}

/** Reads assistant context passed by the current Expo Router route. */
function useAssistantRouteParamsFromRouter(): AssistantRouteParams {
  return useLocalSearchParams<AssistantRouteParams>();
}

/** Provides empty route parameters when the router hook is unavailable in tests. */
function getEmptyAssistantRouteParams(): AssistantRouteParams {
  return {};
}

const useAssistantRouteParams =
  typeof useLocalSearchParams === 'function'
    ? useAssistantRouteParamsFromRouter
    : getEmptyAssistantRouteParams;

/** Accepts image formats that the assistant attachment encoder supports. */
function isAssistantImageMimeType(
  value: string | null | undefined,
): value is Extract<AssistantAttachmentInput['mimeType'], `image/${string}`> {
  return value === 'image/jpeg' || value === 'image/png' || value === 'image/webp';
}

/** Returns the translated label for one starter prompt. */
function getStarterPromptLabel(t: TFunction, prompt: StarterPrompt): string {
  switch (prompt) {
    case 'cook':
      return t('aiAssistant.starter.cook');
    case 'useSoon':
      return t('aiAssistant.starter.useSoon');
    case 'planWeek':
      return t('aiAssistant.starter.planWeek');
  }
}

/** Returns the translated label for one tool used in an assistant reply. */
function getAssistantToolTraceLabel(t: TFunction, tool: AssistantToolName): string {
  switch (tool) {
    case 'search_recipes':
      return t('aiAssistant.toolTrace.searchRecipes');
    case 'get_inventory':
      return t('aiAssistant.toolTrace.inventory');
    case 'get_shopping_list':
      return t('aiAssistant.toolTrace.shoppingList');
    case 'propose_meal_plan':
      return t('aiAssistant.toolTrace.mealPlan');
    case 'suggest_ingredient_swap':
      return t('aiAssistant.toolTrace.ingredientSwap');
    case 'propose_shopping_list_item':
    case 'propose_shopping_list_items':
      return t('aiAssistant.toolTrace.shoppingItem');
    case 'propose_recipe':
      return t('aiAssistant.toolTrace.recipeDraft');
  }
}

/** Localizes the stock or shopping status attached to a saved recipe. */
function recipeInventoryLine(
  t: TFunction,
  language: string,
  item: NonNullable<AssistantRecipeReference['inventory']>[number],
  shoppingMode: RecipeShoppingMode | undefined,
): string {
  const amount = (quantity: number, unit: string) => formatAmount(quantity, unit, t, language);
  if (item.recipeQuantity === null || !item.recipeUnit) {
    return t('aiAssistant.recipeInventory.missingAmount', { name: item.name });
  }
  const ingredient = { name: item.name, amount: amount(item.recipeQuantity, item.recipeUnit) };
  if (
    item.status === 'unknown' &&
    item.incompatibleUnits?.length &&
    item.availableQuantity !== null &&
    item.availableQuantity > 0 &&
    item.unit
  ) {
    const stock = t('aiAssistant.recipeInventory.partial', {
      ...ingredient,
      available: amount(item.availableQuantity, item.unit),
    });
    const mismatch = t('aiAssistant.recipeDraft.stockUnitMismatch', {
      inventoryUnits: item.incompatibleUnits.map((unit) => getUnitLabel(unit, t)).join(', '),
      recipeUnit: getUnitLabel(item.recipeUnit, t),
    });
    return `${stock} · ${mismatch}`;
  }
  if (item.status === 'unknown' && item.incompatibleUnits?.length) {
    return `${ingredient.amount} ${item.name} · ${t('aiAssistant.recipeDraft.stockUnitMismatch', {
      inventoryUnits: item.incompatibleUnits.map((unit) => getUnitLabel(unit, t)).join(', '),
      recipeUnit: getUnitLabel(item.recipeUnit, t),
    })}`;
  }
  if (item.status === 'unlinked') {
    if (shoppingMode === 'shopping_allowed' && item.missingQuantity !== null && item.unit) {
      return t('aiAssistant.recipeInventory.toBuy', {
        name: item.name,
        amount: amount(item.missingQuantity, item.unit),
      });
    }
    return t('aiAssistant.recipeInventory.check', ingredient);
  }
  if (item.availableQuantity !== null && item.unit) {
    const available = amount(item.availableQuantity, item.unit);
    if (item.status === 'sufficient') {
      return t(
        item.isLowerBound
          ? 'aiAssistant.recipeInventory.inStockAtLeast'
          : 'aiAssistant.recipeInventory.inStock',
        { ...ingredient, available },
      );
    }
    if (item.status === 'insufficient' && item.missingQuantity !== null) {
      return t('aiAssistant.recipeInventory.shortfall', {
        ...ingredient,
        available,
        missing: amount(item.missingQuantity, item.unit),
      });
    }
    if (item.status === 'unknown' && item.availableQuantity > 0) {
      return t('aiAssistant.recipeInventory.partial', { ...ingredient, available });
    }
  }
  return t('aiAssistant.recipeInventory.check', ingredient);
}

/** Returns a short label for the context attached to the next message. */
function pageContextLabel(t: TFunction, context: AssistantPageContext): string {
  return context.kind === 'recipe'
    ? t('aiAssistant.context.recipe')
    : t('aiAssistant.context.week', { weekStartDate: context.weekStartDate });
}

/** Composes chat state, assistant actions, and the conversation interface. */
export function AssistantScreen() {
  const { i18n, t } = useTranslation();
  const { colors } = useTheme();
  const {
    initialMessage: initialMessageParam,
    newThread: newThreadParam,
    focusedInventoryLotIds: focusedInventoryLotIdsParam,
    recipeShoppingMode: recipeShoppingModeParam,
    pageContextKind,
    pageContextRecipeId,
    pageContextWeekStart,
  } = useAssistantRouteParams();
  const initialMessage = firstSearchParam(initialMessageParam);
  const shoppingModeParam = firstSearchParam(recipeShoppingModeParam);
  const recipeShoppingMode =
    shoppingModeParam === 'inventory_only' || shoppingModeParam === 'shopping_allowed'
      ? shoppingModeParam
      : undefined;
  const focusedInventoryLotIds = useMemo(
    () => parseFocusedInventoryLotIds(focusedInventoryLotIdsParam),
    [focusedInventoryLotIdsParam],
  );
  const shouldStartNewThread = firstSearchParam(newThreadParam) === '1';
  const handledHandoverRef = useRef<string | null>(null);
  const initialPageContext = useMemo(
    () => parseAssistantPageContext({ pageContextKind, pageContextRecipeId, pageContextWeekStart }),
    [pageContextKind, pageContextRecipeId, pageContextWeekStart],
  );
  const { session } = useSession();
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const userId = session?.user.id;
  const { activeHouseholdId } = useActiveHousehold();
  const assistantThreads = useAssistantThreads(userId, activeHouseholdId);
  const messageListRef = useRef<FlashListRef<AssistantMessage>>(null);
  const {
    activeThread,
    activeThreadId,
    deleteThread,
    isLoading,
    loadError,
    persistThreads,
    selectThread,
    threads,
  } = assistantThreads;
  const latestMessage = activeThread?.messages.at(-1) ?? null;
  const previousLatestMessageRef = useRef<{
    threadId: string | null;
    messageId: string | null;
  }>({ threadId: null, messageId: null });
  useEffect(() => {
    const previous = previousLatestMessageRef.current;
    const newMessageInActiveThread =
      previous.threadId === activeThreadId && previous.messageId !== (latestMessage?.id ?? null);
    previousLatestMessageRef.current = {
      threadId: activeThreadId,
      messageId: latestMessage?.id ?? null,
    };
    if (newMessageInActiveThread && latestMessage?.role === 'user') {
      messageListRef.current?.scrollToEnd({ animated: false });
    }
  }, [activeThreadId, latestMessage?.id, latestMessage?.role]);
  const assistantAccess = useAssistantAccess(userId, activeHouseholdId);
  const { hasAI, creditStatus, isRestoringPurchases } = assistantAccess;
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [pageContext, setPageContext] = useState<AssistantPageContext | null>(initialPageContext);
  const conversation = useAssistantConversation({
    userId,
    householdId: activeHouseholdId,
    hasAI,
    activeThread,
    activeThreadId,
    threads,
    persistThreads,
    selectThread,
    pageContext,
    refreshCreditStatus: assistantAccess.refreshCreditStatus,
  });
  const {
    attachments,
    error,
    failedMessage,
    isSending,
    localizeError,
    message,
    retryFailedMessage,
    sendMessage,
    setAttachments,
    setError,
    setFailedMessage,
    setMessage,
  } = conversation;
  const proposalActions = useAssistantProposalActions({
    userId,
    householdId: activeHouseholdId,
    activeThread,
    threads,
    persistThreads,
  });
  const { applyingProposalId } = proposalActions;
  const activeThreadIdForUpdate = activeThread?.id;
  const removePageContext = useCallback(async () => {
    setPageContext(null);
    if (!activeThreadIdForUpdate) return;
    await persistThreads((currentThreads) => {
      const currentThread = currentThreads.find((thread) => thread.id === activeThreadIdForUpdate);
      if (!currentThread) return [...currentThreads];
      const latestContextMessage = currentThread.messages.findLast(
        (item) =>
          item.role === 'user' &&
          (item.pageContext !== undefined || item.recipeContext !== undefined),
      );
      if (!latestContextMessage) return [...currentThreads];
      const updatedThread: AssistantThread = {
        ...currentThread,
        messages: currentThread.messages.map((item) =>
          item.id === latestContextMessage.id
            ? { ...item, pageContext: null, recipeContext: null }
            : item,
        ),
        updatedAt: new Date().toISOString(),
      };
      return upsertAssistantThread(currentThreads, updatedThread);
    });
  }, [activeThreadIdForUpdate, persistThreads]);

  useEffect(() => {
    if (loadError !== null) setError(localizeError(loadError, 'load'));
  }, [loadError, localizeError, setError]);

  useEffect(() => {
    if (
      !initialMessage ||
      !shouldStartNewThread ||
      isLoading ||
      !userId ||
      !activeHouseholdId ||
      !hasAI
    ) {
      return;
    }

    const handoverKey = `${initialMessage}:${focusedInventoryLotIds?.join(',') ?? ''}:${recipeShoppingMode ?? ''}:${shouldStartNewThread}`;
    if (handledHandoverRef.current === handoverKey) return;
    handledHandoverRef.current = handoverKey;
    void sendMessage(initialMessage, {
      startNewThread: true,
      focusedInventoryLotIds,
      recipeShoppingMode,
    });
  }, [
    activeHouseholdId,
    focusedInventoryLotIds,
    hasAI,
    initialMessage,
    recipeShoppingMode,
    isLoading,
    sendMessage,
    shouldStartNewThread,
    userId,
  ]);

  /** Starts a clean conversation and clears transient assistant state. */
  async function handleStartNewThread() {
    setFailedMessage(null);
    try {
      await assistantThreads.startNewThread(t('aiAssistant.history.new'));
    } catch {
      setError(t('aiAssistant.errors.chatSyncFailed'));
      return;
    }
    setError(null);
  }

  /** Requests photo access and adds supported images to the composer. */
  async function pickAssistantImages() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(t('aiAssistant.attachments.permission'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: Math.max(1, 5 - attachments.length),
      quality: 0.8,
    });
    if (result.canceled) return;
    const selected: AssistantAttachmentInput[] = result.assets.flatMap((asset, index) => {
      const mimeType = asset.mimeType;
      if (!isAssistantImageMimeType(mimeType)) return [];
      return [
        {
          uri: asset.uri,
          name: asset.fileName ?? `${t('aiAssistant.screen.attachmentImage')} ${String(index + 1)}`,
          mimeType,
        },
      ];
    });
    if (selected.length === 0) {
      setError(t('aiAssistant.attachments.invalidType'));
      return;
    }
    setAttachments((current) => [...current, ...selected].slice(0, 5));
    setError(null);
  }

  /** Opens the document picker and adds its PDF to the composer. */
  async function pickAssistantPdf() {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
      multiple: false,
      base64: false,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset) return;
    const pdfAttachment: AssistantAttachmentInput = {
      uri: asset.uri,
      name: asset.name,
      mimeType: 'application/pdf',
    };
    setAttachments((current) => [...current, pdfAttachment].slice(0, 5));
    setError(null);
  }

  /** Offers the supported attachment types and starts the chosen picker. */
  function openAttachmentPicker() {
    if (attachments.length >= 5) {
      setError(t('aiAssistant.attachments.limit'));
      return;
    }
    Alert.alert(
      t('aiAssistant.attachments.pickerTitle'),
      t('aiAssistant.attachments.pickerMessage'),
      [
        { text: t('aiAssistant.attachments.cancel'), style: 'cancel' },
        {
          text: t('aiAssistant.attachments.chooseImage'),
          onPress: () => void pickAssistantImages(),
        },
        { text: t('aiAssistant.attachments.choosePdf'), onPress: () => void pickAssistantPdf() },
      ],
    );
  }
  /** Opens a recipe reference in the matching catalog or household route. */
  function openRecipeReference(recipe: AssistantRecipeReference) {
    if (recipe.source === 'catalog' && recipe.slug) {
      router.push({ pathname: '/recipe/catalog/[slug]', params: { slug: recipe.slug } });
      return;
    }
    router.push({ pathname: '/recipe/[id]', params: { id: recipe.recipeId } });
  }

  /** Deletes one chat and clears transient state when it was active. */
  async function handleDeleteThread(threadId: string) {
    let removedActiveThread: boolean;
    try {
      removedActiveThread = await deleteThread(threadId);
    } catch {
      setError(t('aiAssistant.errors.chatSyncFailed'));
      return;
    }
    if (removedActiveThread) {
      setFailedMessage(null);
      setError(null);
    }
  }

  /** Requests confirmation before deleting a saved chat. */
  function confirmDeleteThread(thread: AssistantThread) {
    Alert.alert(t('aiAssistant.history.deleteTitle'), t('aiAssistant.history.deleteMessage'), [
      { text: t('aiAssistant.history.cancel'), style: 'cancel' },
      {
        text: t('aiAssistant.history.delete'),
        style: 'destructive',
        onPress: () => void handleDeleteThread(thread.id),
      },
    ]);
  }

  /** Use the same pantry scope as the typed cooking question. */
  function handleStarterPrompt(prompt: StarterPrompt) {
    const promptText = getStarterPromptLabel(t, prompt);
    if (prompt === 'cook') {
      void sendMessage(promptText);
      return;
    }
    setMessage(promptText);
    setError(null);
    setFailedMessage(null);
  }

  const hasReadyContext = Boolean(userId && activeHouseholdId);

  return (
    <KeyboardAvoidingView
      testID="assistant-keyboard-avoidance"
      style={styles.keyboardAvoider}
      behavior={getAssistantKeyboardBehavior(Platform.OS)}>
      <HubScreen
        header={{
          title: t('common.app.name'),
          leading: (
            <BackButton label={t('aiAssistant.screen.back')} href="/(app)" variant="header" />
          ),
          trailing: hasAI ? (
            <View style={styles.headerActions}>
              <IconButton
                icon="edit-3"
                accessibilityLabel={t('aiAssistant.screen.newChat')}
                onPress={() => {
                  setIsHistoryOpen(false);
                  void handleStartNewThread();
                }}
                color={colors.accent}
                bg={colors.backgroundSoft}
                size={40}
                iconSize={18}
              />
              {threads.length > 0 ? (
                <IconButton
                  icon="menu"
                  accessibilityLabel={
                    isHistoryOpen
                      ? t('aiAssistant.screen.historyClose')
                      : t('aiAssistant.screen.historyOpen')
                  }
                  onPress={() => setIsHistoryOpen((open) => !open)}
                  color={colors.accent}
                  bg={colors.backgroundSoft}
                  size={40}
                  iconSize={18}
                />
              ) : null}
            </View>
          ) : null,
        }}>
        <View style={styles.root}>
          {isLoading ? (
            <View style={styles.centered}>
              <ActivityIndicator color={colors.accent} />
            </View>
          ) : !userId ? (
            <View style={styles.centered}>
              <Txt variant="body">{t('aiAssistant.screen.signIn')}</Txt>
            </View>
          ) : !hasAI ? (
            <View style={styles.centered}>
              <AccessibleHeading label={t('aiAssistant.paywall.title')} />
              <Txt variant="body" center>
                {t('aiAssistant.paywall.description')}
              </Txt>
              <Button
                title={t('aiAssistant.paywall.view')}
                onPress={() => router.push('/settings/plus-and-ai?tier=ai')}
                full
              />
              <Button
                title={
                  isRestoringPurchases
                    ? t('aiAssistant.paywall.restoring')
                    : t('aiAssistant.paywall.restore')
                }
                disabled={isRestoringPurchases}
                onPress={() => void assistantAccess.restoreAIEntitlement()}
                loading={isRestoringPurchases}
                variant="secondary"
                full
              />
            </View>
          ) : !hasReadyContext ? (
            <View style={styles.centered}>
              <Txt variant="body" center>
                {t('aiAssistant.screen.noHousehold')}
              </Txt>
            </View>
          ) : (
            <>
              {isHistoryOpen && threads.length > 0 ? (
                <Card style={styles.threadHistory}>
                  <View style={styles.threadHistoryHeader}>
                    <Txt variant="label" weight="700">
                      {t('aiAssistant.history.title')}
                    </Txt>
                  </View>
                  <ScrollView
                    style={styles.threadStrip}
                    contentContainerStyle={styles.threadStripContent}
                    showsVerticalScrollIndicator={false}>
                    {threads.map((thread) => (
                      <View key={thread.id} style={styles.threadHistoryRow}>
                        <Press
                          accessibilityRole="button"
                          accessibilityState={{ selected: thread.id === activeThreadId }}
                          selected={thread.id === activeThreadId}
                          onPress={() => {
                            selectThread(thread.id);
                            setFailedMessage(null);
                            setError(null);
                            setIsHistoryOpen(false);
                          }}
                          onLongPress={() => confirmDeleteThread(thread)}
                          style={styles.selectionButton}>
                          <Txt variant="navigation" numberOfLines={1}>
                            {thread.title || t('aiAssistant.history.conversation')}
                          </Txt>
                        </Press>
                        <IconButton
                          icon="trash-2"
                          accessibilityLabel={t('aiAssistant.history.deleteAccessibility', {
                            title: thread.title || t('aiAssistant.history.conversation'),
                          })}
                          onPress={() => confirmDeleteThread(thread)}
                          color={colors.danger}
                          bg={colors.backgroundSoft}
                          size={40}
                          iconSize={18}
                        />
                      </View>
                    ))}
                  </ScrollView>
                </Card>
              ) : null}
              {creditStatus ? (
                <View style={styles.creditHeader}>
                  <Txt variant="caption" tone="secondary" style={styles.creditNote}>
                    {t('aiAssistant.credit.remaining', { count: creditStatus.creditsRemaining })}
                  </Txt>
                </View>
              ) : null}
              <FlashList
                testID="assistant-message-list"
                ref={messageListRef}
                key={activeThreadId ?? 'empty'}
                data={activeThread?.messages ?? []}
                keyExtractor={(item) => item.id}
                maintainVisibleContentPosition={MESSAGE_LIST_SCROLL_POSITION}
                ListHeaderComponent={
                  activeThread ? (
                    <View style={styles.conversationDate}>
                      <Txt variant="caption" tone="secondary">
                        {t('aiAssistant.history.startedOn', {
                          date: formatIsoDate(activeThread.createdAt.slice(0, 10), i18n.language),
                        })}
                      </Txt>
                    </View>
                  ) : null
                }
                renderItem={({ item }) => (
                  <View
                    style={[
                      styles.messageRow,
                      item.role === 'user' ? styles.userMessageRow : styles.assistantMessageRow,
                    ]}>
                    {item.role === 'assistant' ? (
                      <Surface tone="soft" style={styles.assistantAvatar}>
                        <Txt variant="glyph" tone="accent" weight="700">
                          ✦
                        </Txt>
                      </Surface>
                    ) : null}
                    <View
                      style={
                        item.role === 'user'
                          ? styles.userMessageStack
                          : styles.assistantMessageStack
                      }>
                      {item.role === 'user' && item.attachments?.length ? (
                        <View style={styles.attachmentRow}>
                          {item.attachments.map((attachment) => (
                            <Txt
                              key={`${item.id}-${attachment.filename}`}
                              variant="caption"
                              tone="secondary"
                              numberOfLines={1}
                              style={styles.attachmentName}>
                              {attachment.mimeType === 'application/pdf'
                                ? t('aiAssistant.screen.attachmentPdf')
                                : t('aiAssistant.screen.attachmentImage')}{' '}
                              · {attachment.filename}
                            </Txt>
                          ))}
                        </View>
                      ) : null}
                      <View
                        style={[
                          styles.messageBubble,
                          item.role === 'user' ? styles.userMessageBubble : undefined,
                        ]}>
                        <Txt variant="body" tone="primary">
                          {item.role === 'assistant'
                            ? displayRecipeDraft(
                                item.text,
                                i18n.getFixedT(item.replyLanguage ?? i18n.language),
                              )
                            : item.text}
                        </Txt>
                      </View>
                      {activeThreadId && activeHouseholdId ? (
                        <Press
                          accessibilityRole="button"
                          accessibilityLabel={t('feedback.report.messageEntry', {
                            preview:
                              item.text.slice(0, 40) || t('feedback.report.attachmentMessage'),
                          })}
                          onPress={() =>
                            setReportTarget({
                              kind: 'chat_message',
                              targetId: activeThreadId,
                              householdId: activeHouseholdId,
                              subtargetId: item.id,
                              preview: item.text || t('feedback.report.attachmentMessage'),
                            })
                          }
                          style={styles.messageReport}>
                          <Txt variant="caption" tone="accent">
                            {t('feedback.report.entry')}
                          </Txt>
                        </Press>
                      ) : null}
                      {item.role === 'assistant' && item.toolTrace?.length ? (
                        <View style={styles.toolTraceRow}>
                          {item.toolTrace.map((tool) => (
                            <Badge
                              key={`${item.id}-${tool}`}
                              label={getAssistantToolTraceLabel(
                                i18n.getFixedT(item.replyLanguage ?? i18n.language),
                                tool,
                              )}
                              icon={ASSISTANT_TOOL_TRACE[tool].icon}
                              tone="grocery"
                              solid
                            />
                          ))}
                        </View>
                      ) : null}
                      {item.role === 'assistant' && item.recipeReferences?.length ? (
                        <View style={styles.recipeReferences}>
                          {item.recipeReferences.map((recipe) => (
                            <View key={`${item.id}-${recipe.source}-${recipe.recipeId}`}>
                              {recipe.alternative ? (
                                <Txt variant="caption" tone="secondary">
                                  {i18n.getFixedT(item.replyLanguage ?? i18n.language)(
                                    'aiAssistant.recipeInventory.alternative',
                                  )}
                                </Txt>
                              ) : null}
                              <RecipePreviewCard
                                title={recipe.title}
                                coverImagePath={recipe.coverImagePath}
                                coverSource={recipe.source}
                                language={item.replyLanguage}
                                onPress={() => openRecipeReference(recipe)}
                              />
                              {recipe.inventory?.map((ingredient) => (
                                <Txt key={ingredient.id} variant="caption" tone="secondary">
                                  {recipeInventoryLine(
                                    i18n.getFixedT(item.replyLanguage ?? i18n.language),
                                    item.replyLanguage ?? i18n.language,
                                    ingredient,
                                    item.recipeShoppingMode,
                                  )}
                                  {ingredient.pastBestBeforeDate
                                    ? ` · ${i18n.getFixedT(item.replyLanguage ?? i18n.language)(
                                        'aiAssistant.recipeInventory.pastBestBefore',
                                        { date: ingredient.pastBestBeforeDate },
                                      )}`
                                    : ''}
                                </Txt>
                              ))}
                              {recipe.inventoryComplete === false ? (
                                <Txt variant="caption" tone="secondary">
                                  {i18n.getFixedT(item.replyLanguage ?? i18n.language)(
                                    'aiAssistant.recipeInventory.incomplete',
                                  )}
                                </Txt>
                              ) : null}
                            </View>
                          ))}
                        </View>
                      ) : null}
                      {item.role === 'assistant'
                        ? item.proposals?.map((proposal, index) => (
                            <AssistantProposalCard
                              key={`${item.id}-${String(index)}`}
                              proposal={proposal}
                              message={item}
                              proposalIndex={index}
                              applyingProposalId={applyingProposalId}
                              onApplyMealPlan={proposalActions.applyMealPlanProposal}
                              onApplyShoppingItem={proposalActions.applyShoppingItemProposal}
                              onApplyShoppingList={proposalActions.applyShoppingListProposal}
                              onApplyIngredientSwap={proposalActions.applyIngredientSwapProposal}
                            />
                          ))
                        : null}
                      {item.role === 'assistant' && item.recipeAlternative ? (
                        <AssistantProposalCard
                          proposal={item.recipeAlternative}
                          message={item}
                          proposalIndex={item.proposals?.length ?? 0}
                          applyingProposalId={applyingProposalId}
                          onApplyMealPlan={proposalActions.applyMealPlanProposal}
                          onApplyShoppingItem={proposalActions.applyShoppingItemProposal}
                          onApplyShoppingList={proposalActions.applyShoppingListProposal}
                          onApplyIngredientSwap={proposalActions.applyIngredientSwapProposal}
                        />
                      ) : null}
                      {item.role === 'assistant' && item.suggestions?.length ? (
                        <View style={styles.messageSuggestions}>
                          {item.suggestions.map((suggestion) => (
                            <Button
                              key={suggestion}
                              title={suggestion}
                              disabled={isSending}
                              onPress={() => void sendMessage(suggestion)}
                              variant="secondary"
                              size="sm"
                              flat
                            />
                          ))}
                        </View>
                      ) : null}
                    </View>
                  </View>
                )}
                ListEmptyComponent={
                  <View style={styles.emptyState}>
                    <AccessibleHeading label={t('aiAssistant.screen.emptyTitle')} />
                    <View style={styles.starterPrompts}>
                      <Button
                        title={t('aiAssistant.screen.cookFromStock')}
                        onPress={() => router.push('/chef-koch')}
                        variant="secondary"
                        full
                        flat
                      />
                      {STARTER_PROMPTS.map((prompt) => (
                        <Button
                          key={prompt}
                          title={getStarterPromptLabel(t, prompt)}
                          onPress={() => handleStarterPrompt(prompt)}
                          variant="secondary"
                          full
                          flat
                        />
                      ))}
                    </View>
                  </View>
                }
                contentContainerStyle={styles.messageListContent}
                style={styles.messageList}
                keyboardShouldPersistTaps="handled"
              />
              {isSending ? (
                <View
                  accessible
                  accessibilityRole="progressbar"
                  accessibilityLabel={t('aiAssistant.screen.workingAccessibility')}
                  accessibilityState={{ busy: true }}
                  style={styles.assistantWorking}>
                  <ActivityIndicator color={colors.accent} />
                  <Txt variant="navigation" tone="secondary" style={styles.assistantWorkingText}>
                    {t('aiAssistant.screen.working')}
                  </Txt>
                </View>
              ) : null}
              {error ? (
                <View style={styles.assistantError}>
                  <Txt variant="navigation" tone="danger">
                    {error}
                  </Txt>
                  {failedMessage?.threadId === activeThreadId && failedMessage.retryable ? (
                    <Button
                      accessibilityLabel={t('aiAssistant.screen.retry')}
                      disabled={isSending}
                      loading={isSending}
                      onPress={() => void retryFailedMessage()}
                      title={t('aiAssistant.screen.retry')}
                      variant="secondary"
                      size="sm"
                      full
                      flat
                    />
                  ) : null}
                </View>
              ) : null}
              {creditStatus?.warningReached ? (
                <Txt variant="navigation" tone="secondary">
                  {t('aiAssistant.credit.warning')}
                </Txt>
              ) : null}
              {creditStatus?.blocked ? (
                <Txt variant="navigation" tone="danger">
                  {t('aiAssistant.credit.blocked')}
                </Txt>
              ) : null}
              <View style={styles.composer}>
                {pageContext ? (
                  <View style={styles.contextRow}>
                    <Txt variant="caption" tone="secondary" style={styles.contextLabel}>
                      {pageContextLabel(t, pageContext)}
                    </Txt>
                    <IconButton
                      icon="x"
                      accessibilityLabel={t('aiAssistant.screen.removeContext')}
                      onPress={() => void removePageContext()}
                      disabled={isSending}
                      size={32}
                      iconSize={16}
                    />
                  </View>
                ) : null}
                {attachments.length > 0 ? (
                  <View style={styles.attachmentRow}>
                    {attachments.map((attachment, index) => (
                      <View key={`${attachment.uri}-${String(index)}`} style={styles.contextRow}>
                        <Txt
                          variant="caption"
                          tone="secondary"
                          numberOfLines={1}
                          style={styles.attachmentName}>
                          {attachment.name}
                        </Txt>
                        <IconButton
                          icon="x"
                          accessibilityLabel={t('aiAssistant.screen.removeAttachment', {
                            name: attachment.name,
                          })}
                          onPress={() =>
                            setAttachments((current) =>
                              current.filter((_, itemIndex) => itemIndex !== index),
                            )
                          }
                          size={32}
                          iconSize={16}
                        />
                      </View>
                    ))}
                  </View>
                ) : null}
                {activeHouseholdId && (
                  <Txt variant="body" tone="secondary">
                    {t('aiAssistant.screen.chatPrivacy')}
                  </Txt>
                )}
                <View style={styles.composerRow}>
                  <IconButton
                    icon="paperclip"
                    accessibilityLabel={t('aiAssistant.attachments.pickerTitle')}
                    onPress={openAttachmentPicker}
                    disabled={attachments.length >= 5 || isSending}
                  />
                  <View style={styles.composerField}>
                    <TextField
                      value={message}
                      onChangeText={(nextMessage) => {
                        setMessage(nextMessage);
                      }}
                      editable={!isSending && !creditStatus?.blocked}
                      size="large"
                      multiline
                      placeholder={t('aiAssistant.screen.placeholder')}
                      accessibilityLabel={t('aiAssistant.screen.messageInput')}
                      style={styles.composerInput}
                      onSubmitEditing={() => void sendMessage()}
                    />
                  </View>
                  <IconButton
                    icon="send"
                    accessibilityLabel={t('aiAssistant.screen.sendMessage')}
                    disabled={
                      (!message.trim() && attachments.length === 0) ||
                      isSending ||
                      creditStatus?.blocked
                    }
                    onPress={() => void sendMessage()}
                    color={colors.onAccent}
                    bg={colors.accent}
                    size={56}
                    iconSize={22}
                  />
                </View>
              </View>
            </>
          )}
        </View>
      </HubScreen>
      <ReportContentSheet target={reportTarget} onClose={() => setReportTarget(null)} />
    </KeyboardAvoidingView>
  );
}
