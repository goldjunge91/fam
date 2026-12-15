import { act, renderHook, waitFor } from '@testing-library/react-native';
import {
  deleteAssistantThread,
  loadAssistantThreads,
  saveAssistantThreads,
} from '../data/assistant-storage';
import type { AssistantThread } from '../types';
import { useAssistantThreads } from './use-assistant-threads';

jest.mock('../data/assistant-storage', () => ({
  deleteAssistantThread: jest.fn(),
  loadAssistantThreads: jest.fn(),
  saveAssistantThreads: jest.fn().mockResolvedValue(undefined),
}));

const mockLoadAssistantThreads = jest.mocked(loadAssistantThreads);
const mockDeleteAssistantThread = jest.mocked(deleteAssistantThread);
const mockSaveAssistantThreads = jest.mocked(saveAssistantThreads);

function makeThread(id: string): AssistantThread {
  const timestamp = '2026-12-14T10:00:00.000Z';
  return {
    id,
    title: id,
    model: 'test-model',
    messages: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

describe('useAssistantThreads household scope', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not save a late reply from the previous household into the current thread list', async () => {
    mockLoadAssistantThreads
      .mockResolvedValueOnce([makeThread('thread-a')])
      .mockResolvedValueOnce([makeThread('thread-b')]);
    const { result, rerender } = await renderHook<
      ReturnType<typeof useAssistantThreads>,
      { userId: string; householdId: string }
    >(({ userId, householdId }) => useAssistantThreads(userId, householdId), {
      initialProps: { userId: 'user-a', householdId: 'household-a' },
    });

    await waitFor(() => expect(result.current.threads[0]?.id).toBe('thread-a'));
    const persistHouseholdA = result.current.persistThreads;

    await rerender({ userId: 'user-b', householdId: 'household-b' });
    await waitFor(() => expect(result.current.threads[0]?.id).toBe('thread-b'));

    await act(async () => {
      await persistHouseholdA((currentThreads) => [...currentThreads, makeThread('late-reply-a')]);
    });

    expect(mockSaveAssistantThreads).not.toHaveBeenCalled();
    expect(result.current.threads.map((thread) => thread.id)).toEqual(['thread-b']);
  });

  it('keeps another chat reply when a pending deletion finishes', async () => {
    const firstThread = makeThread('thread-a');
    const secondThread = makeThread('thread-b');
    mockLoadAssistantThreads.mockResolvedValueOnce([firstThread, secondThread]);
    let finishDelete: (() => void) | undefined;
    mockDeleteAssistantThread.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finishDelete = resolve;
        }),
    );
    const { result } = await renderHook(() => useAssistantThreads('user-a', 'household-a'));
    await waitFor(() => expect(result.current.threads).toHaveLength(2));

    let pendingDelete!: Promise<boolean>;
    await act(async () => {
      pendingDelete = result.current.deleteThread(firstThread.id);
      await Promise.resolve();
    });
    const reply = {
      id: 'reply-b',
      role: 'assistant' as const,
      text: 'Neue Antwort',
      createdAt: '2026-12-14T11:00:00.000Z',
    };
    await act(async () => {
      await result.current.persistThreads((threads) =>
        threads.map((thread) =>
          thread.id === secondThread.id ? { ...thread, messages: [reply] } : thread,
        ),
      );
    });

    await act(async () => {
      finishDelete?.();
      await pendingDelete;
    });

    const savedThreads = mockSaveAssistantThreads.mock.calls.at(-1)?.[2];
    expect(savedThreads).toEqual([
      expect.objectContaining({
        id: secondThread.id,
        messages: [reply],
      }),
    ]);
    expect(result.current.activeThreadId).toBe(secondThread.id);
  });
});
