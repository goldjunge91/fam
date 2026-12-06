import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  deleteAssistantThread,
  loadAssistantThreads,
  saveAssistantThreads,
} from '../data/assistant-storage';
import { type AssistantThread, createLocalId, DEFAULT_AI_MODEL } from '../types';

/** Places the updated thread first while replacing any earlier copy. */
export function upsertAssistantThread(
  threads: readonly AssistantThread[],
  nextThread: AssistantThread,
): AssistantThread[] {
  return [nextThread, ...threads.filter((thread) => thread.id !== nextThread.id)]
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, 20);
}

/** Owns user-scoped chat loading, selection, creation, deletion, and persistence. */
export function useAssistantThreads(userId: string | undefined, householdId: string | null) {
  const [threads, setThreads] = useState<AssistantThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);

  const activeThread = useMemo(
    () => threads.find((thread) => thread.id === activeThreadId) ?? null,
    [activeThreadId, threads],
  );

  useEffect(() => {
    if (!userId || !householdId) {
      setThreads([]);
      setActiveThreadId(null);
      setIsLoading(false);
      return;
    }

    let current = true;
    setIsLoading(true);
    setLoadError(null);
    setThreads([]);
    setActiveThreadId(null);
    void loadAssistantThreads(userId, householdId)
      .then((storedThreads) => {
        if (!current) return;
        setThreads(storedThreads);
        setActiveThreadId(storedThreads[0]?.id ?? null);
      })
      .catch((error: unknown) => {
        if (current) setLoadError(error);
      })
      .finally(() => {
        if (current) setIsLoading(false);
      });

    return () => {
      current = false;
    };
  }, [householdId, userId]);

  /** Updates visible state before persisting the full thread list. */
  const persistThreads = useCallback(
    async (nextThreads: AssistantThread[]) => {
      if (!userId || !householdId) return;
      setThreads(nextThreads);
      await saveAssistantThreads(userId, householdId, nextThreads);
    },
    [householdId, userId],
  );

  /** Creates an empty chat and makes it the active conversation. */
  const startNewThread = useCallback(
    async (title: string) => {
      const timestamp = new Date().toISOString();
      const nextThread: AssistantThread = {
        id: createLocalId('chat'),
        title,
        model: DEFAULT_AI_MODEL,
        messages: [],
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      setActiveThreadId(nextThread.id);
      await persistThreads(upsertAssistantThread(threads, nextThread));
      return nextThread;
    },
    [persistThreads, threads],
  );

  /** Deletes one chat and selects the next chat when the active one was removed. */
  const deleteThread = useCallback(
    async (threadId: string) => {
      const nextThreads = threads.filter((thread) => thread.id !== threadId);
      if (householdId) await deleteAssistantThread(householdId, threadId);
      await persistThreads(nextThreads);
      if (activeThreadId === threadId) {
        setActiveThreadId(nextThreads[0]?.id ?? null);
        return true;
      }
      return false;
    },
    [activeThreadId, householdId, persistThreads, threads],
  );

  /** Selects a saved chat by its local ID. */
  const selectThread = useCallback((threadId: string) => setActiveThreadId(threadId), []);

  return {
    activeThread,
    activeThreadId,
    deleteThread,
    isLoading,
    loadError,
    persistThreads,
    selectThread,
    startNewThread,
    threads,
  };
}
