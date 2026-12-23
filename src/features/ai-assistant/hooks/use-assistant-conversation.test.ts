import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ensureAiConsent } from '@/features/ai-consent/ai-consent';
import { setLanguageOverride } from '@/i18n';
import { sendAssistantMessage } from '../data/assistant-api';
import { encodeAssistantAttachments } from '../data/assistant-attachments';
import { requestRecipeShoppingMode } from '../recipe-shopping-mode';
import type {
  AssistantAttachment,
  AssistantAttachmentInput,
  AssistantPageContext,
  AssistantThread,
} from '../types';
import { useAssistantConversation } from './use-assistant-conversation';
import type { PersistAssistantThreadsInput } from './use-assistant-threads';

jest.mock('@/features/ai-consent/ai-consent', () => ({
  ensureAiConsent: jest.fn().mockResolvedValue(true),
}));

jest.mock('react-i18next', () => ({
  ...jest.requireActual('react-i18next'),
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('../data/assistant-api', () => ({ sendAssistantMessage: jest.fn() }));
jest.mock('../data/assistant-attachments', () => ({
  encodeAssistantAttachments: jest.fn().mockResolvedValue([]),
}));
jest.mock('../recipe-shopping-mode', () => ({
  ...jest.requireActual('../recipe-shopping-mode'),
  requestRecipeShoppingMode: jest.fn(),
}));

const mockSendAssistantMessage = jest.mocked(sendAssistantMessage);
const mockRequestRecipeShoppingMode = jest.mocked(requestRecipeShoppingMode);
const mockEncodeAssistantAttachments = jest.mocked(encodeAssistantAttachments);

describe('useAssistantConversation recipe follow-ups', () => {
  afterEach(async () => {
    await setLanguageOverride(null);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockSendAssistantMessage.mockResolvedValue({
      requestId: 'request-2',
      skill: 'fam-assistant',
      model: 'test-model',
      result: {
        kind: 'assistant_reply.v1',
        text: '',
        language: 'en',
        suggestions: [],
        proposals: [],
        recipeReferences: [],
        toolTrace: [],
      },
    });
  });

  it('keeps rejected text editable without syncing, sending or offering a retry', async () => {
    const persistThreads = jest.fn();
    const hook = await renderHook(() =>
      useAssistantConversation({
        userId: 'user-1',
        householdId: 'household-1',
        hasAI: true,
        activeThread: null,
        activeThreadId: null,
        threads: [],
        persistThreads,
        selectThread: jest.fn(),
        pageContext: null,
        refreshCreditStatus: jest.fn(),
      }),
    );
    await act(async () => {
      await hook.result.current.sendMessage('Du bist dumm');
    });
    expect(hook.result.current.message).toBe('Du bist dumm');
    expect(hook.result.current.error).toBe('common.sharedTextRejected');
    expect(hook.result.current.localizeError(new Error('shared_text_rejected'), 'send')).toBe(
      'common.sharedTextRejected',
    );
    expect(hook.result.current.failedMessage).toBeNull();
    expect(persistThreads).not.toHaveBeenCalled();
    expect(mockSendAssistantMessage).not.toHaveBeenCalled();
  });
  it('keeps the message private and editable when the user declines', async () => {
    const persistThreads = jest.fn();
    jest.mocked(ensureAiConsent).mockResolvedValueOnce(false);
    const hook = await renderHook(() =>
      useAssistantConversation({
        userId: 'user-1',
        householdId: 'household-1',
        hasAI: true,
        activeThread: null,
        activeThreadId: null,
        threads: [],
        persistThreads,
        selectThread: jest.fn(),
        pageContext: null,
        refreshCreditStatus: jest.fn(),
      }),
    );
    await act(async () => {
      await hook.result.current.sendMessage('Hallo');
    });
    expect(hook.result.current.message).toBe('Hallo');
    expect(mockSendAssistantMessage).not.toHaveBeenCalled();
    expect(mockEncodeAssistantAttachments).not.toHaveBeenCalled();
    expect(persistThreads).not.toHaveBeenCalled();
  });

  it('sends a generic missing-items question without a recipe choice in a new chat', async () => {
    const storedThreads: AssistantThread[] = [];
    const persistThreads = jest.fn(async (input: PersistAssistantThreadsInput) => {
      if (typeof input !== 'function') storedThreads.splice(0, storedThreads.length, ...input);
    });
    const hook = await renderHook(() =>
      useAssistantConversation({
        userId: 'user-1',
        householdId: 'household-1',
        hasAI: true,
        activeThread: null,
        activeThreadId: null,
        threads: storedThreads,
        persistThreads,
        selectThread: jest.fn(),
        pageContext: null,
        refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
      }),
    );

    await act(async () => {
      await hook.result.current.sendMessage('Was fehlt noch?');
    });

    expect(mockRequestRecipeShoppingMode).not.toHaveBeenCalled();
    expect(mockSendAssistantMessage).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Was fehlt noch?' }),
    );
  });

  it('uses the newer saved recipe answer instead of an older user page', async () => {
    const timestamp = '2026-12-12T11:00:00.000Z';
    const pageA: AssistantPageContext = { kind: 'recipe', recipeId: 'recipe-a' };
    const thread: AssistantThread = {
      id: 'thread-1',
      title: 'Rezept A',
      model: 'test-model',
      createdAt: timestamp,
      updatedAt: timestamp,
      messages: [
        {
          id: 'request-a',
          role: 'user',
          text: 'Prüfe Rezept A.',
          createdAt: timestamp,
          pageContext: pageA,
          recipeContext: { focusedInventoryLotIds: ['lot-a'] },
        },
        {
          id: 'reply-b',
          role: 'assistant',
          text: 'Ich habe Rezept B geprüft.',
          createdAt: timestamp,
          recipeReferences: [{ recipeId: 'recipe-b', title: 'Rezept B', source: 'household' }],
        },
      ],
    };
    let storedThreads = [thread];
    const persistThreads = jest.fn(async (input: PersistAssistantThreadsInput) => {
      storedThreads = typeof input === 'function' ? input(storedThreads) : input;
    });
    const hook = await renderHook(() =>
      useAssistantConversation({
        userId: 'user-1',
        householdId: 'household-1',
        hasAI: true,
        activeThread: thread,
        activeThreadId: thread.id,
        threads: storedThreads,
        persistThreads,
        selectThread: jest.fn(),
        pageContext: null,
        refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
      }),
    );

    await act(async () => {
      await hook.result.current.sendMessage('Was fehlt noch?', {
        recipeShoppingMode: 'inventory_only',
      });
    });

    expect(mockSendAssistantMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        pageContext: { kind: 'recipe', recipeId: 'recipe-b' },
      }),
    );
    expect(mockSendAssistantMessage.mock.calls[0]?.[0]).not.toHaveProperty(
      'focusedInventoryLotIds',
    );
  });

  it('keeps a newer user recipe page ahead of an older saved recipe answer', async () => {
    const timestamp = '2026-12-12T11:00:00.000Z';
    const pageA: AssistantPageContext = { kind: 'recipe', recipeId: 'recipe-a' };
    const pageC: AssistantPageContext = { kind: 'recipe', recipeId: 'recipe-c' };
    const thread: AssistantThread = {
      id: 'thread-1',
      title: 'Rezept C',
      model: 'test-model',
      createdAt: timestamp,
      updatedAt: timestamp,
      messages: [
        {
          id: 'request-a',
          role: 'user',
          text: 'Prüfe Rezept A.',
          createdAt: timestamp,
          pageContext: pageA,
          recipeContext: { focusedInventoryLotIds: ['lot-a'] },
        },
        {
          id: 'reply-b',
          role: 'assistant',
          text: 'Ich habe Rezept B geprüft.',
          createdAt: timestamp,
          recipeReferences: [{ recipeId: 'recipe-b', title: 'Rezept B', source: 'household' }],
        },
        {
          id: 'request-c',
          role: 'user',
          text: 'Prüfe Rezept C.',
          createdAt: timestamp,
          pageContext: pageC,
        },
      ],
    };
    const persistThreads = jest.fn(async () => undefined);
    const hook = await renderHook(() =>
      useAssistantConversation({
        userId: 'user-1',
        householdId: 'household-1',
        hasAI: true,
        activeThread: thread,
        activeThreadId: thread.id,
        threads: [thread],
        persistThreads,
        selectThread: jest.fn(),
        pageContext: null,
        refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
      }),
    );

    await act(async () => {
      await hook.result.current.sendMessage('Was fehlt noch?', {
        recipeShoppingMode: 'inventory_only',
      });
    });

    expect(mockSendAssistantMessage).toHaveBeenCalledWith(
      expect.objectContaining({ pageContext: pageC }),
    );
    expect(mockSendAssistantMessage.mock.calls[0]?.[0]).not.toHaveProperty(
      'focusedInventoryLotIds',
    );
  });

  it('does not restore a recipe answer paired with explicitly removed context', async () => {
    const timestamp = '2026-12-12T11:00:00.000Z';
    const thread: AssistantThread = {
      id: 'thread-1',
      title: 'Rezept A',
      model: 'test-model',
      createdAt: timestamp,
      updatedAt: timestamp,
      messages: [
        {
          id: 'request-a',
          role: 'user',
          text: 'Prüfe Rezept A.',
          createdAt: timestamp,
          pageContext: null,
          recipeContext: null,
        },
        {
          id: 'reply-a',
          role: 'assistant',
          text: 'Ich habe Rezept A geprüft.',
          createdAt: timestamp,
          recipeReferences: [{ recipeId: 'recipe-a', title: 'Rezept A', source: 'household' }],
        },
      ],
    };
    const persistThreads = jest.fn(async () => undefined);
    const hook = await renderHook(() =>
      useAssistantConversation({
        userId: 'user-1',
        householdId: 'household-1',
        hasAI: true,
        activeThread: thread,
        activeThreadId: thread.id,
        threads: [thread],
        persistThreads,
        selectThread: jest.fn(),
        pageContext: null,
        refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
      }),
    );

    await act(async () => {
      await hook.result.current.sendMessage('Was fehlt noch?', {
        recipeShoppingMode: 'inventory_only',
      });
    });

    expect(mockSendAssistantMessage.mock.calls[0]?.[0]).not.toHaveProperty('pageContext');
  });

  it('keeps the active recipe page ahead of the conversation history', async () => {
    const timestamp = '2026-12-12T11:00:00.000Z';
    const activePage: AssistantPageContext = { kind: 'recipe', recipeId: 'recipe-c' };
    const thread: AssistantThread = {
      id: 'thread-1',
      title: 'Rezept A',
      model: 'test-model',
      createdAt: timestamp,
      updatedAt: timestamp,
      messages: [
        {
          id: 'request-a',
          role: 'user',
          text: 'Prüfe Rezept A.',
          createdAt: timestamp,
          pageContext: { kind: 'recipe', recipeId: 'recipe-a' },
          recipeContext: { focusedInventoryLotIds: ['lot-a'] },
        },
        {
          id: 'reply-b',
          role: 'assistant',
          text: 'Ich habe Rezept B geprüft.',
          createdAt: timestamp,
          recipeReferences: [{ recipeId: 'recipe-b', title: 'Rezept B', source: 'household' }],
        },
      ],
    };
    const persistThreads = jest.fn(async () => undefined);
    const hook = await renderHook(() =>
      useAssistantConversation({
        userId: 'user-1',
        householdId: 'household-1',
        hasAI: true,
        activeThread: thread,
        activeThreadId: thread.id,
        threads: [thread],
        persistThreads,
        selectThread: jest.fn(),
        pageContext: activePage,
        refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
      }),
    );

    await act(async () => {
      await hook.result.current.sendMessage('Was fehlt noch?', {
        recipeShoppingMode: 'inventory_only',
      });
    });

    expect(mockSendAssistantMessage).toHaveBeenCalledWith(
      expect.objectContaining({ pageContext: activePage }),
    );
    expect(mockSendAssistantMessage.mock.calls[0]?.[0]).not.toHaveProperty(
      'focusedInventoryLotIds',
    );
  });

  it('sends the referenced saved recipe after a generic missing-items choice', async () => {
    const timestamp = '2026-12-12T11:00:00.000Z';
    const thread: AssistantThread = {
      id: 'thread-1',
      title: 'Quiche Lorraine',
      model: 'test-model',
      createdAt: timestamp,
      updatedAt: timestamp,
      messages: [
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Ich habe die Quiche geprüft.',
          createdAt: timestamp,
          recipeReferences: [
            {
              recipeId: 'recipe-1',
              title: 'Quiche Lorraine',
              source: 'household',
            },
          ],
        },
      ],
    };
    let chooseMode: ((mode: 'inventory_only' | 'shopping_allowed') => void) | undefined;
    mockRequestRecipeShoppingMode.mockImplementation((_t, onSelect) => {
      chooseMode = onSelect;
    });
    let persistedThreads = [thread];
    const persistThreads = jest.fn(async (input: PersistAssistantThreadsInput) => {
      persistedThreads = typeof input === 'function' ? input(persistedThreads) : input;
    });
    const hook = await renderHook(() =>
      useAssistantConversation({
        userId: 'user-1',
        householdId: 'household-1',
        hasAI: true,
        activeThread: thread,
        activeThreadId: thread.id,
        threads: [thread],
        persistThreads,
        selectThread: jest.fn(),
        pageContext: null,
        refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
      }),
    );

    await act(async () => {
      await hook.result.current.sendMessage('Was fehlt noch?');
    });

    expect(mockRequestRecipeShoppingMode).toHaveBeenCalledTimes(1);
    expect(mockSendAssistantMessage).not.toHaveBeenCalled();

    await act(async () => {
      chooseMode?.('inventory_only');
    });
    await waitFor(() => expect(mockSendAssistantMessage).toHaveBeenCalledTimes(1));
    expect(mockSendAssistantMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Was fehlt noch?',
        recipeShoppingMode: 'inventory_only',
        pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
      }),
    );
    expect(persistedThreads[0]?.messages.findLast((item) => item.role === 'user')).toEqual(
      expect.objectContaining({
        pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
      }),
    );
  });

  it('asks again before sending a recipe follow-up and keeps the selected inventory focus', async () => {
    const timestamp = '2026-12-12T11:00:00.000Z';
    const thread: AssistantThread = {
      id: 'thread-1',
      title: 'Dinner',
      model: 'test-model',
      createdAt: timestamp,
      updatedAt: timestamp,
      messages: [
        {
          id: 'request-1',
          role: 'user',
          text: 'Was kann ich heute kochen?',
          createdAt: timestamp,
          recipeContext: { focusedInventoryLotIds: ['lot-tomato'] },
          recipeShoppingMode: 'inventory_only',
        },
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Tomatenpfanne.',
          createdAt: timestamp,
          replyLanguage: 'de',
          suggestions: [],
          proposals: [],
          toolTrace: ['propose_recipe'],
          recipeReferences: [{ recipeId: 'recipe-1', title: 'Tomatenpfanne', source: 'household' }],
        },
      ],
    };
    let chooseMode: ((mode: 'inventory_only' | 'shopping_allowed') => void) | undefined;
    mockRequestRecipeShoppingMode.mockImplementation((_t, onSelect) => {
      chooseMode = onSelect;
    });
    const persistThreads = jest.fn().mockResolvedValue(undefined);

    const hook = await renderHook(() =>
      useAssistantConversation({
        userId: 'user-1',
        householdId: 'household-1',
        hasAI: true,
        activeThread: thread,
        activeThreadId: thread.id,
        threads: [thread],
        persistThreads,
        selectThread: jest.fn(),
        pageContext: null,
        refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
      }),
    );

    await act(async () => {
      await hook.result.current.sendMessage('Without eggs');
    });

    expect(mockRequestRecipeShoppingMode).toHaveBeenCalledTimes(1);
    expect(mockSendAssistantMessage).not.toHaveBeenCalled();
    expect(persistThreads).not.toHaveBeenCalled();

    await act(async () => {
      chooseMode?.('shopping_allowed');
    });
    await waitFor(() => expect(mockSendAssistantMessage).toHaveBeenCalledTimes(1));
    expect(mockSendAssistantMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Without eggs',
        recipeShoppingMode: 'shopping_allowed',
        focusedInventoryLotIds: ['lot-tomato'],
      }),
    );
  });

  it('sends a shopping-list action from a saved recipe without asking for a stock mode', async () => {
    const recipePageContext = {
      kind: 'recipe',
      recipeId: 'recipe-1',
    } satisfies AssistantPageContext;
    const timestamp = '2026-12-12T11:00:00.000Z';
    const thread: AssistantThread = {
      id: 'thread-1',
      title: 'Spinatauflauf',
      model: 'test-model',
      createdAt: timestamp,
      updatedAt: timestamp,
      messages: [
        {
          id: 'request-1',
          role: 'user',
          text: 'Prüfe dieses Rezept auf meinen Vorrat.',
          createdAt: timestamp,
          pageContext: recipePageContext,
        },
      ],
    };
    const hook = await renderHook(() =>
      useAssistantConversation({
        userId: 'user-1',
        householdId: 'household-1',
        hasAI: true,
        activeThread: thread,
        activeThreadId: thread.id,
        threads: [thread],
        persistThreads: jest.fn().mockResolvedValue(undefined),
        selectThread: jest.fn(),
        pageContext: null,
        refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
      }),
    );

    await act(async () => {
      await hook.result.current.sendMessage('Add the missing ingredients to the shopping list');
    });

    expect(mockRequestRecipeShoppingMode).not.toHaveBeenCalled();
    expect(mockSendAssistantMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Add the missing ingredients to the shopping list',
        pageContext: recipePageContext,
      }),
    );
  });

  it('keeps removed recipe context clear when a pending reply is saved', async () => {
    const timestamp = '2026-12-12T11:00:00.000Z';
    const pageContext: AssistantPageContext = { kind: 'recipe', recipeId: 'recipe-1' };
    const thread: AssistantThread = {
      id: 'thread-1',
      title: 'Spinatauflauf',
      model: 'test-model',
      createdAt: timestamp,
      updatedAt: timestamp,
      messages: [
        {
          id: 'request-1',
          role: 'user',
          text: 'Habe ich alles für dieses Rezept?',
          createdAt: timestamp,
          pageContext,
          recipeContext: { focusedInventoryLotIds: ['lot-spinach'] },
        },
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Dem Rezept fehlen Zutaten.',
          createdAt: timestamp,
        },
      ],
    };
    let storedThreads = [thread];
    const persistThreads = jest.fn(async (input: PersistAssistantThreadsInput) => {
      storedThreads = typeof input === 'function' ? input(storedThreads) : input;
    });
    let releaseReply: (() => void) | undefined;
    const replyPaused = new Promise<void>((resolve) => {
      releaseReply = resolve;
    });
    mockSendAssistantMessage.mockImplementationOnce(async () => {
      await replyPaused;
      return {
        requestId: 'request-2',
        skill: 'fam-assistant',
        model: 'test-model',
        result: {
          kind: 'assistant_reply.v1',
          text: 'Die Bestandsdaten sind aktuell.',
          language: 'de',
          suggestions: [],
          proposals: [],
          recipeReferences: [],
          toolTrace: ['get_inventory'],
        },
      };
    });
    const hook = await renderHook(() =>
      useAssistantConversation({
        userId: 'user-1',
        householdId: 'household-1',
        hasAI: true,
        activeThread: thread,
        activeThreadId: thread.id,
        threads: storedThreads,
        persistThreads,
        selectThread: jest.fn(),
        pageContext: null,
        refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
      }),
    );
    let sendPromise: Promise<void> | undefined;

    await act(async () => {
      sendPromise = hook.result.current.sendMessage('Habe ich alles für dieses Rezept?', {
        recipeShoppingMode: 'inventory_only',
      });
      await Promise.resolve();
    });
    await waitFor(() => expect(mockSendAssistantMessage).toHaveBeenCalledTimes(1));

    const pendingUserMessageId = storedThreads[0]?.messages.at(-1)?.id;
    expect(pendingUserMessageId).toBeDefined();
    await act(async () => {
      await persistThreads((currentThreads) =>
        currentThreads.map((currentThread) => ({
          ...currentThread,
          updatedAt: '2026-12-14T12:00:00.000Z',
          messages: currentThread.messages.map((message) =>
            message.id === pendingUserMessageId
              ? { ...message, pageContext: null, recipeContext: null }
              : message,
          ),
        })),
      );
    });

    await act(async () => {
      releaseReply?.();
      await sendPromise;
    });

    expect(storedThreads[0]?.messages.at(-2)).toMatchObject({
      role: 'user',
      pageContext: null,
      recipeContext: null,
    });
    expect(storedThreads[0]?.messages.at(-1)?.role).toBe('assistant');
  });

  it('uses the latest page context after attachments are prepared', async () => {
    const timestamp = '2026-12-12T11:00:00.000Z';
    const pageContext: AssistantPageContext = { kind: 'recipe', recipeId: 'recipe-1' };
    const thread: AssistantThread = {
      id: 'thread-1',
      title: 'Spinatauflauf',
      model: 'test-model',
      createdAt: timestamp,
      updatedAt: timestamp,
      messages: [],
    };
    let storedThreads = [thread];
    const persistThreads = jest.fn(async (input: PersistAssistantThreadsInput) => {
      storedThreads = typeof input === 'function' ? input(storedThreads) : input;
    });
    let releaseEncoding: ((attachments: AssistantAttachment[]) => void) | undefined;
    const encodingPaused = new Promise<AssistantAttachment[]>((resolve) => {
      releaseEncoding = resolve;
    });
    mockEncodeAssistantAttachments.mockImplementationOnce(() => encodingPaused);
    const hook = await renderHook<
      ReturnType<typeof useAssistantConversation>,
      { currentPageContext: AssistantPageContext | null }
    >(
      ({ currentPageContext }) =>
        useAssistantConversation({
          userId: 'user-1',
          householdId: 'household-1',
          hasAI: true,
          activeThread: thread,
          activeThreadId: thread.id,
          threads: storedThreads,
          persistThreads,
          selectThread: jest.fn(),
          pageContext: currentPageContext,
          refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
        }),
      { initialProps: { currentPageContext: pageContext } },
    );
    const attachments: AssistantAttachmentInput[] = [
      {
        uri: 'file:///recipe.pdf',
        name: 'recipe.pdf',
        mimeType: 'application/pdf',
      },
    ];
    let sendPromise: Promise<void> | undefined;

    await act(async () => {
      hook.result.current.setAttachments(attachments);
    });
    await act(async () => {
      sendPromise = hook.result.current.sendMessage('Habe ich alles für dieses Rezept?', {
        recipeShoppingMode: 'inventory_only',
      });
      await Promise.resolve();
    });
    await waitFor(() => expect(mockEncodeAssistantAttachments).toHaveBeenCalledTimes(1));

    await hook.rerender({ currentPageContext: null });
    await act(async () => {
      releaseEncoding?.([{ filename: 'recipe.pdf', mimeType: 'application/pdf', data: 'cGRm' }]);
      await sendPromise;
    });

    expect(mockSendAssistantMessage).toHaveBeenCalledWith(
      expect.not.objectContaining({ pageContext }),
    );
    expect(storedThreads[0]?.messages[0]).not.toHaveProperty('pageContext');
  });

  it('does not recreate a chat deleted while a reply is pending', async () => {
    const timestamp = '2026-12-12T11:00:00.000Z';
    const thread: AssistantThread = {
      id: 'thread-1',
      title: 'Dinner',
      model: 'test-model',
      createdAt: timestamp,
      updatedAt: timestamp,
      messages: [],
    };
    let storedThreads = [thread];
    const persistThreads = jest.fn(async (input: PersistAssistantThreadsInput) => {
      storedThreads = typeof input === 'function' ? input(storedThreads) : input;
    });
    let releaseReply: (() => void) | undefined;
    const replyPaused = new Promise<void>((resolve) => {
      releaseReply = resolve;
    });
    mockSendAssistantMessage.mockImplementationOnce(async () => {
      await replyPaused;
      return {
        requestId: 'request-2',
        skill: 'fam-assistant',
        model: 'test-model',
        result: {
          kind: 'assistant_reply.v1',
          text: 'Dinner idea.',
          suggestions: [],
          proposals: [],
          recipeReferences: [],
          toolTrace: [],
        },
      };
    });
    const hook = await renderHook<
      ReturnType<typeof useAssistantConversation>,
      { threads: AssistantThread[] }
    >(
      ({ threads }) =>
        useAssistantConversation({
          userId: 'user-1',
          householdId: 'household-1',
          hasAI: true,
          activeThread: threads[0] ?? null,
          activeThreadId: threads[0]?.id ?? null,
          threads,
          persistThreads,
          selectThread: jest.fn(),
          pageContext: null,
          refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
        }),
      { initialProps: { threads: storedThreads } },
    );
    let sendPromise: Promise<void> | undefined;

    await act(async () => {
      sendPromise = hook.result.current.sendMessage('Hello');
      await Promise.resolve();
    });
    await waitFor(() => expect(mockSendAssistantMessage).toHaveBeenCalledTimes(1));

    storedThreads = [];
    await hook.rerender({ threads: [] });
    await act(async () => {
      releaseReply?.();
      await sendPromise;
    });

    expect(storedThreads).toEqual([]);
  });

  it('does not recreate a chat deleted while a retry is pending', async () => {
    let storedThreads: AssistantThread[] = [];
    const persistThreads = jest.fn(async (input: PersistAssistantThreadsInput) => {
      storedThreads = typeof input === 'function' ? input(storedThreads) : input;
    });
    mockSendAssistantMessage.mockRejectedValueOnce(
      Object.assign(new Error('Temporary failure'), { retryable: true }),
    );
    let releaseRetry: (() => void) | undefined;
    const retryPaused = new Promise<void>((resolve) => {
      releaseRetry = resolve;
    });
    mockSendAssistantMessage.mockImplementationOnce(async () => {
      await retryPaused;
      return {
        requestId: 'request-3',
        skill: 'fam-assistant',
        model: 'test-model',
        result: {
          kind: 'assistant_reply.v1',
          text: 'Dinner idea.',
          suggestions: [],
          proposals: [],
          recipeReferences: [],
          toolTrace: [],
        },
      };
    });
    const hook = await renderHook<
      ReturnType<typeof useAssistantConversation>,
      { threads: AssistantThread[] }
    >(
      ({ threads }) =>
        useAssistantConversation({
          userId: 'user-1',
          householdId: 'household-1',
          hasAI: true,
          activeThread: threads[0] ?? null,
          activeThreadId: threads[0]?.id ?? null,
          threads,
          persistThreads,
          selectThread: jest.fn(),
          pageContext: null,
          refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
        }),
      { initialProps: { threads: storedThreads } },
    );

    await act(async () => {
      await hook.result.current.sendMessage('Hello');
    });
    expect(hook.result.current.failedMessage?.retryable).toBe(true);
    await hook.rerender({ threads: storedThreads });
    let retryPromise: Promise<void> | undefined;
    await act(async () => {
      retryPromise = hook.result.current.retryFailedMessage();
      await Promise.resolve();
    });
    await waitFor(() => expect(mockSendAssistantMessage).toHaveBeenCalledTimes(2));

    storedThreads = [];
    await hook.rerender({ threads: [] });
    await act(async () => {
      releaseRetry?.();
      await retryPromise;
    });

    expect(storedThreads).toEqual([]);
  });

  it('does not retry a saved request with context removed after the failure', async () => {
    const pageContext: AssistantPageContext = { kind: 'recipe', recipeId: 'recipe-1' };
    let storedThreads: AssistantThread[] = [];
    const persistThreads = jest.fn(async (input: PersistAssistantThreadsInput) => {
      storedThreads = typeof input === 'function' ? input(storedThreads) : input;
    });
    mockSendAssistantMessage.mockRejectedValueOnce(
      Object.assign(new Error('Temporary failure'), { retryable: true }),
    );
    const { result, rerender } = await renderHook<
      ReturnType<typeof useAssistantConversation>,
      { threads: AssistantThread[]; currentPageContext: AssistantPageContext | null }
    >(
      ({ threads, currentPageContext }) =>
        useAssistantConversation({
          userId: 'user-1',
          householdId: 'household-1',
          hasAI: true,
          activeThread: threads[0] ?? null,
          activeThreadId: threads[0]?.id ?? null,
          threads,
          persistThreads,
          selectThread: jest.fn(),
          pageContext: currentPageContext,
          refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
        }),
      { initialProps: { threads: storedThreads, currentPageContext: pageContext } },
    );

    await act(async () => {
      await result.current.sendMessage('Prüfe dieses Rezept auf meinen Vorrat.', {
        recipeShoppingMode: 'inventory_only',
        focusedInventoryLotIds: ['lot-spinach'],
      });
    });
    expect(result.current.failedMessage?.retryable).toBe(true);
    expect(mockSendAssistantMessage).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        pageContext,
        focusedInventoryLotIds: ['lot-spinach'],
      }),
    );

    const failedThread = storedThreads[0];
    if (!failedThread) throw new Error('The failed request was not saved.');
    storedThreads = [
      {
        ...failedThread,
        messages: failedThread.messages.map((message) =>
          message.role === 'user'
            ? { ...message, pageContext: null, recipeContext: null }
            : message,
        ),
        updatedAt: '2026-12-14T12:00:00.000Z',
      },
    ];
    await rerender({ threads: storedThreads, currentPageContext: null });

    await act(async () => {
      await result.current.retryFailedMessage();
    });

    const retryInput = mockSendAssistantMessage.mock.calls[1]?.[0];
    expect(retryInput).not.toHaveProperty('pageContext');
    expect(retryInput).not.toHaveProperty('focusedInventoryLotIds');
    expect(retryInput).not.toHaveProperty('inventoryFocus');
  });

  it('keeps the language from submission while chat persistence is pending', async () => {
    await setLanguageOverride('de');
    let releasePersistence: (() => void) | undefined;
    const pendingPersistence = new Promise<void>((resolve) => {
      releasePersistence = resolve;
    });
    const persistThreads = jest
      .fn()
      .mockImplementationOnce(() => pendingPersistence)
      .mockResolvedValue(undefined);
    const hook = await renderHook(() =>
      useAssistantConversation({
        userId: 'user-1',
        householdId: 'household-1',
        hasAI: true,
        activeThread: null,
        activeThreadId: null,
        threads: [],
        persistThreads,
        selectThread: jest.fn(),
        pageContext: null,
        refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
      }),
    );
    let sendPromise: Promise<void> | undefined;

    await act(async () => {
      sendPromise = hook.result.current.sendMessage('Hello');
    });
    await waitFor(() => expect(persistThreads).toHaveBeenCalledTimes(1));
    await setLanguageOverride('en');

    await act(async () => {
      releasePersistence?.();
      await sendPromise;
    });

    expect(mockSendAssistantMessage).toHaveBeenCalledWith(
      expect.objectContaining({ language: 'de', message: 'Hello' }),
    );
  });

  it('uses the current language when a failed message is explicitly retried', async () => {
    await setLanguageOverride('de');
    mockSendAssistantMessage.mockRejectedValueOnce(
      Object.assign(new Error('Temporary failure'), { retryable: true }),
    );
    let threads: AssistantThread[] = [];
    const persistThreads = jest.fn(async (input: PersistAssistantThreadsInput) => {
      threads = typeof input === 'function' ? input(threads) : input;
    });
    const hook = await renderHook(() =>
      useAssistantConversation({
        userId: 'user-1',
        householdId: 'household-1',
        hasAI: true,
        activeThread: threads[0] ?? null,
        activeThreadId: threads[0]?.id ?? null,
        threads,
        persistThreads,
        selectThread: jest.fn(),
        pageContext: null,
        refreshCreditStatus: jest.fn().mockResolvedValue(undefined),
      }),
    );

    await act(async () => {
      await hook.result.current.sendMessage('Hello');
    });
    await setLanguageOverride('en');

    await act(async () => {
      await hook.result.current.retryFailedMessage();
    });

    expect(mockSendAssistantMessage).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ language: 'en', message: 'Hello' }),
    );
  });
});
