import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  deleteAssistantThread,
  loadAssistantThreads,
  saveAssistantThreads,
} from '../data/assistant-storage';
import { type AssistantThread, createLocalId, DEFAULT_AI_MODEL } from '../types';

export type PersistAssistantThreadsInput =
  | AssistantThread[]
  | ((current: readonly AssistantThread[]) => AssistantThread[]);

type ScopedThreads = {
  scope: string | null;
  threads: AssistantThread[];
};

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
  const scope = userId && householdId ? `${userId}\0${householdId}` : null;
  const threadsRef = useRef<ScopedThreads>({ scope, threads: [] });
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);

  useLayoutEffect(() => {
    if (threadsRef.current.scope !== scope) threadsRef.current = { scope, threads: [] };
  }, [scope]);

  const activeThread = useMemo(
    () => threads.find((thread) => thread.id === activeThreadId) ?? null,
    [activeThreadId, threads],
  );

  useEffect(() => {
    if (!userId || !householdId) {
      threadsRef.current = { scope, threads: [] };
      setThreads([]);
      setActiveThreadId(null);
      setIsLoading(false);
      return;
    }

    let current = true;
    setIsLoading(true);
    setLoadError(null);
    threadsRef.current = { scope, threads: [] };
    setThreads([]);
    setActiveThreadId(null);
    void loadAssistantThreads(userId, householdId)
      .then((storedThreads) => {
        if (!current || threadsRef.current.scope !== scope) return;
        threadsRef.current = { scope, threads: storedThreads };
        setThreads(storedThreads);
        setActiveThreadId(storedThreads[0]?.id ?? null);
      })
      .catch((error: unknown) => {
        if (current && threadsRef.current.scope === scope) setLoadError(error);
      })
      .finally(() => {
        if (current && threadsRef.current.scope === scope) setIsLoading(false);
      });

    return () => {
      current = false;
    };
  }, [householdId, scope, userId]);

  /** Updates visible state before persisting the full thread list. */
  const persistThreads = useCallback(
    async (input: PersistAssistantThreadsInput) => {
      if (!userId || !householdId || threadsRef.current.scope !== scope) return;
      const currentThreads = threadsRef.current.threads;
      const nextThreads = typeof input === 'function' ? input(currentThreads) : input;
      threadsRef.current = { scope, threads: nextThreads };
      setThreads(nextThreads);
      await saveAssistantThreads(userId, householdId, nextThreads);
    },
    [householdId, scope, userId],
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
      if (threadsRef.current.scope !== scope) return nextThread;
      setActiveThreadId(nextThread.id);
      await persistThreads((currentThreads) => upsertAssistantThread(currentThreads, nextThread));
      return nextThread;
    },
    [persistThreads, scope],
  );

  /** Deletes one chat and selects the next chat when the active one was removed. */
  const deleteThread = useCallback(
    async (threadId: string) => {
      if (!householdId || threadsRef.current.scope !== scope) return false;
      await deleteAssistantThread(householdId, threadId);
      let activeThreadWasRemoved = false;
      await persistThreads((currentThreads) => {
        activeThreadWasRemoved =
          activeThreadId === threadId && currentThreads.some((thread) => thread.id === threadId);
        return currentThreads.filter((thread) => thread.id !== threadId);
      });
      if (activeThreadWasRemoved && threadsRef.current.scope === scope) {
        setActiveThreadId(threadsRef.current.threads[0]?.id ?? null);
        return true;
      }
      return false;
    },
    [activeThreadId, householdId, persistThreads, scope],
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
