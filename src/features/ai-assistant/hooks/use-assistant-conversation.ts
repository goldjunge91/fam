import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { sendAssistantMessage } from '../data/assistant-api';
import { encodeAssistantAttachments } from '../data/assistant-attachments';
import {
  isRecipeFollowupText,
  isRecipeRequestText,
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
import { upsertAssistantThread } from './use-assistant-threads';

export type FailedAssistantMessage = {
  threadId: string;
  text: string;
  attachments?: AssistantAttachment[];
  focusedInventoryLotIds?: string[];
  inventoryFocus?: 'soon_to_use';
  recipeRequest?: boolean;
  retryable: boolean;
};

type UseAssistantConversationOptions = {
  userId: string | undefined;
  householdId: string | null;
  hasAI: boolean;
  activeThread: AssistantThread | null;
  activeThreadId: string | null;
  threads: AssistantThread[];
  persistThreads: (threads: AssistantThread[]) => Promise<void>;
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

  /** Converts known server errors into localized messages. */
  const localizeError = useCallback(
    (errorValue: unknown, fallback: 'load' | 'send' | 'retry') => {
      if (errorValue instanceof Error) {
        const errorKey =
          'code' in errorValue && typeof errorValue.code === 'string'
            ? errorValue.code
            : errorValue.message;
        switch (errorKey) {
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
    if (failed.recipeRequest && !recipeShoppingMode) {
      requestRecipeShoppingMode(t, (mode) => void retryFailedMessage(mode));
      return;
    }

    setIsSending(true);
    setError(null);
    let receivedReply = false;
    try {
      await persistThreads(upsertAssistantThread(threads, failedThread));
      const reply = await sendAssistantMessage({
        householdId,
        message: failed.text,
        includeHouseholdContext: true,
        ...(recipeShoppingMode ? { recipeShoppingMode } : {}),
        ...(failed.focusedInventoryLotIds !== undefined
          ? { focusedInventoryLotIds: failed.focusedInventoryLotIds }
          : {}),
        ...(failed.inventoryFocus ? { inventoryFocus: failed.inventoryFocus } : {}),
        ...(pageContext ? { pageContext } : {}),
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
        suggestions: reply.result.suggestions,
        recipeReferences: reply.result.recipeReferences,
        proposals: reply.result.proposals,
        toolTrace: reply.result.toolTrace,
      };
      const completedThread: AssistantThread = {
        ...failedThread,
        model: reply.model,
        messages: [
          ...failedThread.messages.slice(0, -1),
          {
            ...lastMessage,
            ...(recipeShoppingMode
              ? {
                  recipeContext: {
                    ...(failed.focusedInventoryLotIds !== undefined
                      ? { focusedInventoryLotIds: failed.focusedInventoryLotIds }
                      : {}),
                    ...(failed.inventoryFocus ? { inventoryFocus: failed.inventoryFocus } : {}),
                  },
                }
              : {}),
          },
          assistantMessage,
        ].slice(-60),
        updatedAt: assistantMessage.createdAt,
      };
      await persistThreads(upsertAssistantThread(threads, completedThread));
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
    const previousRecipeContext = startNewThread
      ? undefined
      : activeThread?.messages.findLast((item) => item.recipeContext !== undefined)?.recipeContext;
    const inheritsRecipeContext = previousRecipeContext !== undefined && isRecipeFollowupText(text);
    const inheritedRecipeContext = inheritsRecipeContext ? previousRecipeContext : undefined;
    const focusedInventoryLotIds =
      options.focusedInventoryLotIds ?? inheritedRecipeContext?.focusedInventoryLotIds;
    const inventoryFocus = focusedInventoryLotIds
      ? undefined
      : (options.inventoryFocus ?? inheritedRecipeContext?.inventoryFocus);
    const recipeRequest =
      recipeShoppingMode !== undefined ||
      isRecipeRequestText(text) ||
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

    setIsSending(true);
    setError(null);
    setFailedMessage(null);
    let requestThreadId: string | null = null;
    let encodedAttachments: AssistantAttachment[] = [];
    let receivedReply = false;
    try {
      encodedAttachments = await encodeAssistantAttachments(attachments);
      const timestamp = new Date().toISOString();
      const currentThread: AssistantThread | null = startNewThread ? null : activeThread;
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
        ...(recipeRequest
          ? {
              recipeContext: {
                ...(focusedInventoryLotIds !== undefined ? { focusedInventoryLotIds } : {}),
                ...(inventoryFocus ? { inventoryFocus } : {}),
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
        ...(pageContext ? { pageContext } : {}),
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
      const pendingThreads = upsertAssistantThread(threads, pendingThread);
      requestThreadId = pendingThread.id;
      selectThread(pendingThread.id);
      await persistThreads(pendingThreads);
      setMessage('');
      setAttachments([]);
      const reply = await sendAssistantMessage({
        householdId,
        message: text,
        includeHouseholdContext: true,
        ...(recipeShoppingMode ? { recipeShoppingMode } : {}),
        ...(focusedInventoryLotIds !== undefined ? { focusedInventoryLotIds } : {}),
        ...(inventoryFocus ? { inventoryFocus } : {}),
        ...(pageContext ? { pageContext } : {}),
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
        suggestions: reply.result.suggestions,
        recipeReferences: reply.result.recipeReferences,
        proposals: reply.result.proposals,
        toolTrace: reply.result.toolTrace,
      };
      const completedThread: AssistantThread = {
        ...pendingThread,
        model: reply.model,
        messages: [...pendingThread.messages, assistantMessage].slice(-60),
        updatedAt: assistantMessage.createdAt,
      };
      await persistThreads(upsertAssistantThread(pendingThreads, completedThread));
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
