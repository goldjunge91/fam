import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ensureAiConsent } from '@/features/ai-consent/ai-consent';
import { getCurrentAppLanguage } from '@/i18n';
import { violatesSharedText } from '@/lib/shared-text-guard';
import { sendAssistantMessage } from '../data/assistant-api';
import { encodeAssistantAttachments } from '../data/assistant-attachments';
import {
  isGenericRecipeInventoryQuestion,
  isRecipeFollowupText,
  isRecipeInventoryCheckText,
  isRecipeRequestText,
  isShoppingListActionText,
  type RecipeShoppingMode,
  requestRecipeShoppingMode,
} from '../recipe-shopping-mode';
import type {
  AssistantAttachment,
  AssistantAttachmentInput,
  AssistantMessage,
  AssistantPageContext,
  AssistantThread,
} from '../types';
import { createLocalId, DEFAULT_AI_MODEL } from '../types';
import type { useAssistantAccess } from './use-assistant-access';
import { type PersistAssistantThreadsInput, upsertAssistantThread } from './use-assistant-threads';

export type FailedAssistantMessage = {
  threadId: string;
  text: string;
  attachments?: AssistantAttachment[];
  focusedInventoryLotIds?: string[];
  inventoryFocus?: 'soon_to_use';
  recipeRequest?: boolean;
  retryable: boolean;
};

function conversationRecipeContext(thread: AssistantThread | null) {
  let pageContext: AssistantPageContext | undefined;
  let recipeContext: NonNullable<AssistantMessage['recipeContext']> | undefined;
  let lastUserRemovedContext = false;

  for (const item of thread?.messages ?? []) {
    if (item.role === 'user') {
      lastUserRemovedContext = item.pageContext === null && item.recipeContext === null;
      if (lastUserRemovedContext) {
        pageContext = undefined;
        recipeContext = undefined;
      } else if (item.pageContext !== undefined || item.recipeContext !== undefined) {
        pageContext = item.pageContext ?? undefined;
        recipeContext = item.recipeContext ?? undefined;
      }
      continue;
    }

    if (lastUserRemovedContext) continue;
    const recipe =
      item.recipeReferences?.find(
        (reference) => reference.source === 'household' && !reference.alternative,
      ) ?? item.recipeReferences?.find((reference) => reference.source === 'household');
    if (recipe) {
      if (pageContext?.kind === 'recipe' && pageContext.recipeId !== recipe.recipeId) {
        recipeContext = undefined;
      }
      pageContext = { kind: 'recipe', recipeId: recipe.recipeId };
    }
  }

  return { pageContext, recipeContext };
}

type UseAssistantConversationOptions = {
  userId: string | undefined;
  householdId: string | null;
  hasAI: boolean;
  activeThread: AssistantThread | null;
  activeThreadId: string | null;
  threads: AssistantThread[];
  persistThreads: (input: PersistAssistantThreadsInput) => Promise<void>;
  selectThread: (threadId: string) => void;
  pageContext: AssistantPageContext | null;
  refreshCreditStatus: ReturnType<typeof useAssistantAccess>['refreshCreditStatus'];
};

/** Owns message input, attachment state, sending, retry, and send errors. */
export function useAssistantConversation({
  userId,
  householdId,
  hasAI,
  activeThread,
  activeThreadId,
  threads,
  persistThreads,
  selectThread,
  pageContext,
  refreshCreditStatus,
}: UseAssistantConversationOptions) {
  const { t } = useTranslation();
  const [attachments, setAttachments] = useState<AssistantAttachmentInput[]>([]);
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [failedMessage, setFailedMessage] = useState<FailedAssistantMessage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latestConversationState = useRef({ activeThread, threads, pageContext });
  latestConversationState.current = { activeThread, threads, pageContext };

  /** Converts known server errors into localized messages. */
  const localizeError = useCallback(
    (errorValue: unknown, fallback: 'load' | 'send' | 'retry') => {
      if (errorValue instanceof Error) {
        const errorKey =
          'code' in errorValue && typeof errorValue.code === 'string'
            ? errorValue.code
            : errorValue.message;
        switch (errorKey) {
          case 'shared_text_rejected':
            return t('common.sharedTextRejected');
          case 'assistant_threads_sync_failed':
            return t('aiAssistant.errors.chatSyncFailed');
          case 'ai_subscription_required':
          case 'Für den Assistant brauchst du das AI-Abo dieses Haushalts.':
            return t('aiAssistant.errors.aiSubscriptionRequired');
          case 'ai_credit_limit_exceeded':
          case 'Das monatliche AI-Credit-Limit ist erreicht.':
            return t('aiAssistant.errors.creditLimitExceeded');
          case 'food_rule_snapshot_incomplete':
          case 'food_rule_snapshot_unavailable':
          case 'Die Lebensmittelregeln aller Mitessenden konnten nicht vollständig geprüft werden. Deshalb erstellt der Assistant gerade keinen Essensvorschlag.':
            return t('aiAssistant.errors.foodRuleSnapshotUnavailable');
          case 'food_rule_snapshot_changed':
          case 'Mitessende oder Lebensmittelregeln haben sich während der Anfrage geändert. Bitte sende sie erneut.':
            return t('aiAssistant.errors.foodRuleSnapshotChanged');
          case 'model_not_allowed':
          case 'Dieses AI-Modell ist derzeit nicht verfügbar.':
            return t('aiAssistant.errors.modelNotAllowed');
          case 'model_override_unavailable':
          case 'Die Modellauswahl ist für den gehosteten Assistant nicht freigegeben. Deaktiviere den Modell-Override in den Entwicklerwerkzeugen.':
            return t('aiAssistant.errors.modelOverrideUnavailable');
          case 'provider_invalid_json':
          case 'provider_invalid_response':
          case 'provider_empty_response':
          case 'Die KI konnte gerade keine passende Antwort erstellen.':
            return t('aiAssistant.errors.providerInvalidJson');
          case 'invalid_assistant_reply':
          case 'Die KI hat gerade eine ungültige Antwort geliefert. Bitte versuche es erneut.':
            return t('aiAssistant.errors.invalidReply');
          case 'invalid_recipe_proposal':
            return t('aiAssistant.errors.invalidRecipeProposal');
          case 'provider_not_configured':
          case 'Der ausgewählte KI-Anbieter ist serverseitig nicht konfiguriert. Bitte wähle ein anderes Modell.':
            return t('aiAssistant.errors.providerNotConfigured');
          case 'provider_unavailable':
          case 'Die KI ist gerade nicht erreichbar. Bitte versuche es später erneut.':
            return t('aiAssistant.errors.providerUnavailable');
          case 'provider_rate_limited':
          case 'Die KI ist gerade stark ausgelastet. Bitte versuche es später erneut.':
            return t('aiAssistant.errors.providerRateLimited');
          case 'provider_request_failed':
          case 'Die Anfrage konnte gerade nicht verarbeitet werden. Bitte versuche es später erneut.':
            return t('aiAssistant.errors.providerRequestFailed');
          case 'assistant_unavailable':
          case 'Der Assistant ist gerade nicht erreichbar. Bitte prüfe deine Verbindung und versuche es erneut.':
            return t('aiAssistant.errors.assistantUnavailable');
          case 'Die Antwort des Assistant hatte ein ungültiges Format.':
            return t('aiAssistant.errors.invalidAssistantResponse');
          case 'recipe_shopping_choice_required':
            return t('aiAssistant.errors.recipeShoppingChoiceRequired');
          case 'inventory_recipe_unavailable':
            return t('aiAssistant.errors.inventoryRecipeUnavailable');
          case 'recipe_ingredients_unavailable':
            return t('aiAssistant.errors.recipeIngredientsUnavailable');
          case 'recipe_lookup_incomplete':
            return t('aiAssistant.errors.recipeLookupIncomplete');
          case 'Füge höchstens fünf Anhänge hinzu.':
            return t('aiAssistant.attachments.limit');
          case 'Der ausgewählte Anhang ist nicht mehr verfügbar.':
            return t('aiAssistant.attachments.fileUnavailable');
          case 'Anhänge dürfen zusammen höchstens 8 MB groß sein.':
            return t('aiAssistant.attachments.sizeLimit');
          default:
            return errorValue.message;
        }
      }

      if (fallback === 'load') return t('aiAssistant.screen.loadFallback');
      if (fallback === 'retry') return t('aiAssistant.screen.retryFallback');
      return t('aiAssistant.screen.sendFallback');
    },
    [t],
  );

  /** Reports whether a failed request can be retried without editing it. */
  function isRetryable(errorValue: unknown) {
    return (
      errorValue instanceof Error && 'retryable' in errorValue && errorValue.retryable === true
    );
  }

  /** Retries the last failed request while preserving its original context. */
  async function retryFailedMessage(recipeShoppingMode?: RecipeShoppingMode) {
    const failed = failedMessage;
    if (!failed || !userId || !householdId || isSending) return;
    const failedThread = threads.find((thread) => thread.id === failed.threadId);
    const lastMessage = failedThread?.messages.at(-1);
    if (!failedThread || lastMessage?.role !== 'user' || lastMessage.text !== failed.text) {
      setFailedMessage(null);
      setError(t('aiAssistant.screen.retryMissing'));
      setMessage(failed.text);
      return;
    }
    const retryShoppingMode = recipeShoppingMode ?? lastMessage.recipeShoppingMode;
    if (failed.recipeRequest && !retryShoppingMode) {
      requestRecipeShoppingMode(t, (mode) => void retryFailedMessage(mode));
      return;
    }

    const retryLanguage = getCurrentAppLanguage();
    setIsSending(true);
    setError(null);
    let receivedReply = false;
    const retryPageContext =
      lastMessage.pageContext === null ? undefined : (lastMessage.pageContext ?? pageContext);
    const retryRecipeContext = lastMessage.recipeContext;
    try {
      if (!(await ensureAiConsent(userId))) return;
      await persistThreads(upsertAssistantThread(threads, failedThread));
      const reply = await sendAssistantMessage({
        householdId,
        message: failed.text,
        language: retryLanguage,
        includeHouseholdContext: true,
        ...(retryShoppingMode ? { recipeShoppingMode: retryShoppingMode } : {}),
        ...(retryRecipeContext?.focusedInventoryLotIds !== undefined
          ? { focusedInventoryLotIds: retryRecipeContext.focusedInventoryLotIds }
          : {}),
        ...(retryRecipeContext?.inventoryFocus
          ? { inventoryFocus: retryRecipeContext.inventoryFocus }
          : {}),
        ...(retryPageContext ? { pageContext: retryPageContext } : {}),
        ...(failed.attachments?.length ? { attachments: failed.attachments } : {}),
        history: failedThread.messages
          .slice(0, -1)
          .map(({ role, text: content }) => ({ role, text: content })),
      });
      receivedReply = true;
      const assistantMessage: AssistantMessage = {
        id: createLocalId('message'),
        role: 'assistant',
        text: reply.result.text,
        createdAt: new Date().toISOString(),
        ...(reply.result.language ? { replyLanguage: reply.result.language } : {}),
        ...(reply.result.recipeShoppingMode
          ? { recipeShoppingMode: reply.result.recipeShoppingMode }
          : {}),
        suggestions: reply.result.suggestions,
        recipeReferences: reply.result.recipeReferences,
        ...(reply.result.recipeAlternative
          ? { recipeAlternative: reply.result.recipeAlternative }
          : {}),
        proposals: reply.result.proposals,
        toolTrace: reply.result.toolTrace,
      };
      await persistThreads((currentThreads) => {
        const currentThread = currentThreads.find((thread) => thread.id === failedThread.id);
        if (!currentThread) return [...currentThreads];
        const currentLastMessage = currentThread.messages.at(-1);
        const currentUserMessage =
          currentLastMessage?.role === 'user' && currentLastMessage.id === lastMessage.id
            ? currentLastMessage
            : lastMessage;
        const completedUserMessage: AssistantMessage = {
          ...currentUserMessage,
          ...(retryShoppingMode
            ? {
                recipeShoppingMode: retryShoppingMode,
                recipeContext: currentUserMessage.recipeContext,
              }
            : {}),
        };
        const completedThread: AssistantThread = {
          ...currentThread,
          model: reply.model,
          messages: [
            ...currentThread.messages.slice(0, -1),
            completedUserMessage,
            assistantMessage,
          ].slice(-60),
          updatedAt: assistantMessage.createdAt,
        };
        return upsertAssistantThread(currentThreads, completedThread);
      });
      setFailedMessage(null);
      setMessage('');
      try {
        await refreshCreditStatus();
      } catch {
        // Keep the last known credit status after a saved reply.
      }
    } catch (retryError: unknown) {
      const retryable = isRetryable(retryError);
      setError(localizeError(retryError, 'retry'));
      if (receivedReply) {
        setFailedMessage(null);
        setMessage('');
      } else {
        setFailedMessage({ ...failed, retryable });
        if (!retryable) setMessage(failed.text);
      }
    } finally {
      setIsSending(false);
    }
  }

  /** Sends the current message and saves both user and assistant replies. */
  async function sendMessage(
    textOverride?: string,
    options: {
      startNewThread?: boolean;
      focusedInventoryLotIds?: string[];
      inventoryFocus?: 'soon_to_use';
      recipeShoppingMode?: RecipeShoppingMode;
    } = {},
  ) {
    const { startNewThread = false, recipeShoppingMode } = options;
    const text = (textOverride ?? message).trim();
    if (violatesSharedText(text)) {
      setError(t('common.sharedTextRejected'));
      setMessage(text);
      setFailedMessage(null);
      return;
    }
    const previousRecipeContext = startNewThread
      ? undefined
      : conversationRecipeContext(activeThread);
    const historyPageContext = previousRecipeContext?.pageContext;
    const recipeFollowupContext = previousRecipeContext?.recipeContext;
    const hasSavedRecipeContext =
      pageContext?.kind === 'recipe' || historyPageContext?.kind === 'recipe';
    const isRecipeInventoryCheck =
      isRecipeInventoryCheckText(text) &&
      (!isGenericRecipeInventoryQuestion(text) || hasSavedRecipeContext);
    const pageContextForRequest =
      pageContext ??
      ((isRecipeInventoryCheck || isShoppingListActionText(text)) &&
      historyPageContext?.kind === 'recipe'
        ? historyPageContext
        : undefined);
    const previousRecipeContextMatchesPage =
      !pageContext ||
      (pageContext.kind === 'recipe' &&
        (historyPageContext?.kind !== 'recipe' ||
          pageContext.recipeId === historyPageContext.recipeId));
    const checksSelectedRecipe =
      pageContextForRequest?.kind === 'recipe' &&
      isRecipeInventoryCheck &&
      previousRecipeContextMatchesPage;
    const inheritsRecipeContext =
      (recipeFollowupContext !== undefined &&
        previousRecipeContextMatchesPage &&
        isRecipeFollowupText(text)) ||
      checksSelectedRecipe;
    const inheritedRecipeContext = inheritsRecipeContext ? recipeFollowupContext : undefined;
    const focusedInventoryLotIds =
      options.focusedInventoryLotIds ?? inheritedRecipeContext?.focusedInventoryLotIds;
    const inventoryFocus = focusedInventoryLotIds
      ? undefined
      : (options.inventoryFocus ?? inheritedRecipeContext?.inventoryFocus);
    const recipeRequest =
      recipeShoppingMode !== undefined ||
      isRecipeRequestText(text) ||
      isRecipeInventoryCheck ||
      inheritsRecipeContext ||
      focusedInventoryLotIds !== undefined ||
      inventoryFocus !== undefined;
    if (!userId || !householdId || !hasAI || (!text && attachments.length === 0) || isSending) {
      return;
    }
    if (
      !startNewThread &&
      failedMessage?.threadId === activeThreadId &&
      failedMessage.text === text
    ) {
      await retryFailedMessage(recipeShoppingMode);
      return;
    }
    if (recipeRequest && !recipeShoppingMode) {
      requestRecipeShoppingMode(
        t,
        (mode) => void sendMessage(text, { ...options, recipeShoppingMode: mode }),
      );
      return;
    }

    const requestLanguage = getCurrentAppLanguage();
    setIsSending(true);
    setError(null);
    setFailedMessage(null);
    let requestThreadId: string | null = null;
    let encodedAttachments: AssistantAttachment[] = [];
    let receivedReply = false;
    try {
      if (!(await ensureAiConsent(userId))) {
        if (textOverride) setMessage(text);
        return;
      }
      encodedAttachments = await encodeAssistantAttachments(attachments);
      const latestState = latestConversationState.current;
      const currentThread = startNewThread
        ? null
        : (latestState.threads.find((thread) => thread.id === activeThread?.id) ?? null);
      if (!startNewThread && activeThread && !currentThread) return;
      const currentRecipeContext = startNewThread
        ? undefined
        : conversationRecipeContext(currentThread);
      const currentHistoryPageContext = currentRecipeContext?.pageContext;
      const currentHasSavedRecipeContext =
        latestState.pageContext?.kind === 'recipe' || currentHistoryPageContext?.kind === 'recipe';
      const currentIsRecipeInventoryCheck =
        isRecipeInventoryCheckText(text) &&
        (!isGenericRecipeInventoryQuestion(text) || currentHasSavedRecipeContext);
      const currentPageContextForRequest =
        latestState.pageContext ??
        ((currentIsRecipeInventoryCheck || isShoppingListActionText(text)) &&
        currentHistoryPageContext?.kind === 'recipe'
          ? currentHistoryPageContext
          : undefined);
      const currentRecipeContextMatchesPage =
        !latestState.pageContext ||
        (latestState.pageContext.kind === 'recipe' &&
          (currentHistoryPageContext?.kind !== 'recipe' ||
            latestState.pageContext.recipeId === currentHistoryPageContext.recipeId));
      const currentChecksSelectedRecipe =
        currentPageContextForRequest?.kind === 'recipe' &&
        currentIsRecipeInventoryCheck &&
        currentRecipeContextMatchesPage;
      const currentInheritsRecipeContext =
        (currentRecipeContext?.recipeContext !== undefined &&
          currentRecipeContextMatchesPage &&
          isRecipeFollowupText(text)) ||
        currentChecksSelectedRecipe;
      const currentInheritedRecipeContext = currentInheritsRecipeContext
        ? currentRecipeContext?.recipeContext
        : undefined;
      const currentFocusedInventoryLotIds =
        options.focusedInventoryLotIds ?? currentInheritedRecipeContext?.focusedInventoryLotIds;
      const currentInventoryFocus = currentFocusedInventoryLotIds
        ? undefined
        : (options.inventoryFocus ?? currentInheritedRecipeContext?.inventoryFocus);
      const currentRecipeRequest =
        recipeShoppingMode !== undefined ||
        isRecipeRequestText(text) ||
        currentIsRecipeInventoryCheck ||
        currentInheritsRecipeContext ||
        currentFocusedInventoryLotIds !== undefined ||
        currentInventoryFocus !== undefined;
      if (currentRecipeRequest && !recipeShoppingMode) {
        requestRecipeShoppingMode(
          t,
          (mode) => void sendMessage(text, { ...options, recipeShoppingMode: mode }),
        );
        return;
      }
      const timestamp = new Date().toISOString();
      const nextThread: AssistantThread = currentThread ?? {
        id: createLocalId('chat'),
        title: text ? text.slice(0, 54) : t('aiAssistant.history.attachment'),
        model: DEFAULT_AI_MODEL,
        messages: [],
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      const userMessage: AssistantMessage = {
        id: createLocalId('message'),
        role: 'user',
        text,
        createdAt: timestamp,
        ...(currentRecipeRequest
          ? {
              recipeContext: {
                ...(currentFocusedInventoryLotIds !== undefined
                  ? { focusedInventoryLotIds: currentFocusedInventoryLotIds }
                  : {}),
                ...(currentInventoryFocus ? { inventoryFocus: currentInventoryFocus } : {}),
              },
            }
          : {}),
        ...(encodedAttachments.length > 0
          ? {
              attachments: encodedAttachments.map(({ filename, mimeType }) => ({
                filename,
                mimeType,
              })),
            }
          : {}),
        ...(currentPageContextForRequest ? { pageContext: currentPageContextForRequest } : {}),
        ...(recipeShoppingMode ? { recipeShoppingMode } : {}),
      };
      const pendingThread: AssistantThread = {
        ...nextThread,
        title:
          nextThread.messages.length === 0
            ? text
              ? text.slice(0, 54)
              : t('aiAssistant.history.attachment')
            : nextThread.title,
        model: DEFAULT_AI_MODEL,
        messages: [...nextThread.messages, userMessage].slice(-60),
        updatedAt: timestamp,
      };
      const pendingThreads = upsertAssistantThread(latestState.threads, pendingThread);
      requestThreadId = pendingThread.id;
      selectThread(pendingThread.id);
      await persistThreads(pendingThreads);
      setMessage('');
      setAttachments([]);
      const reply = await sendAssistantMessage({
        householdId,
        message: text,
        language: requestLanguage,
        includeHouseholdContext: true,
        ...(recipeShoppingMode ? { recipeShoppingMode } : {}),
        ...(currentFocusedInventoryLotIds !== undefined
          ? { focusedInventoryLotIds: currentFocusedInventoryLotIds }
          : {}),
        ...(currentInventoryFocus ? { inventoryFocus: currentInventoryFocus } : {}),
        ...(currentPageContextForRequest ? { pageContext: currentPageContextForRequest } : {}),
        ...(encodedAttachments.length > 0 ? { attachments: encodedAttachments } : {}),
        history: (currentThread?.messages ?? []).map(({ role, text: content }) => ({
          role,
          text: content,
        })),
      });
      receivedReply = true;
      const assistantMessage: AssistantMessage = {
        id: createLocalId('message'),
        role: 'assistant',
        text: reply.result.text,
        createdAt: new Date().toISOString(),
        ...(reply.result.language ? { replyLanguage: reply.result.language } : {}),
        ...(reply.result.recipeShoppingMode
          ? { recipeShoppingMode: reply.result.recipeShoppingMode }
          : {}),
        suggestions: reply.result.suggestions,
        recipeReferences: reply.result.recipeReferences,
        ...(reply.result.recipeAlternative
          ? { recipeAlternative: reply.result.recipeAlternative }
          : {}),
        proposals: reply.result.proposals,
        toolTrace: reply.result.toolTrace,
      };
      await persistThreads((currentThreads) => {
        const currentThread = currentThreads.find((thread) => thread.id === pendingThread.id);
        if (!currentThread) return [...currentThreads];
        const completedThread: AssistantThread = {
          ...currentThread,
          model: reply.model,
          messages: [...currentThread.messages, assistantMessage].slice(-60),
          updatedAt: assistantMessage.createdAt,
        };
        return upsertAssistantThread(currentThreads, completedThread);
      });
      try {
        await refreshCreditStatus();
      } catch {
        // Keep the last known credit status after a saved reply.
      }
    } catch (sendError: unknown) {
      setError(localizeError(sendError, 'send'));
      if (receivedReply) {
        setFailedMessage(null);
        setMessage('');
        return;
      }
      if (requestThreadId) {
        const retryable = isRetryable(sendError);
        setFailedMessage({
          threadId: requestThreadId,
          text,
          ...(encodedAttachments.length > 0 ? { attachments: encodedAttachments } : {}),
          ...(focusedInventoryLotIds !== undefined ? { focusedInventoryLotIds } : {}),
          ...(inventoryFocus ? { inventoryFocus } : {}),
          recipeRequest:
            recipeRequest ||
            (sendError instanceof Error && 'requiresRecipeShoppingChoice' in sendError),
          retryable,
        });
        if (!retryable) setMessage(text);
      }
    } finally {
      setIsSending(false);
    }
  }

  return {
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
  };
}
