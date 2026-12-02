/**
 * Activity streak — the Duolingo-style "don't break the chain" reward.
 * Counts consecutive days the user completes a tracked cooking flow or shopping run.
 * Stored locally in the device preference store. The dashboard consumes the
 * reactive `useStreak()` view and renders the 🔥 card.
 */
import { useSyncExternalStore } from 'react';

import {
  isLegacyMigrationDecidedLocally,
  LEGACY_STREAK_DECIDED_KEY,
} from '@/features/gamification/domain/legacy';
import { getDeviceStorage } from '../../lib/storage/local-device-storage';

const KEY = 'srf:cook-streak';
let sealVersion = 0;
const sealListeners = new Set<() => void>();

function notifySeal(): void {
  sealVersion += 1;
  for (const listener of sealListeners) listener();
}

type StreakState = { count: number; lastDate: string | null; best: number };

function readRaw(): string | null {
  try {
    return getDeviceStorage().getString(KEY) ?? null;
  } catch {
    return null;
  }
}

function parse(raw: string | null): StreakState {
  if (raw) {
    try {
      const s: unknown = JSON.parse(raw);
      if (typeof s === 'object' && s !== null && 'count' in s && typeof s.count === 'number') {
        const state = s as { count: number; lastDate?: unknown; best?: unknown };
        return {
          count: state.count,
          lastDate: typeof state.lastDate === 'string' ? state.lastDate : null,
          best: typeof state.best === 'number' ? state.best : state.count,
        };
      }
    } catch {
      /* ignore invalid local state */
    }
  }
  return { count: 0, lastDate: null, best: 0 };
}

function todayStr(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dayDiff(fromISO: string, toISO: string): number {
  return Math.round((Date.parse(toISO) - Date.parse(fromISO)) / 86_400_000);
}

function read(): StreakState {
  return parse(readRaw());
}

function write(s: StreakState): void {
  try {
    getDeviceStorage().set(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export type StreakView = { count: number; best: number; activeToday: boolean };

/**
 * Versiegelte Sicht nach der Migration Decision (Task 16.1): der Legacy-Wert
 * wird nicht mehr gelesen; die synchronisierte Projektion zeigt den Streak.
 */
const SEALED_VIEW: StreakView = { count: 0, best: 0, activeToday: false };

function toView(s: StreakState, today: string): StreakView {
  const daysSinceActivity = s.lastDate ? dayDiff(s.lastDate, today) : null;
  const active = daysSinceActivity === 0 || daysSinceActivity === 1;
  return { count: active ? s.count : 0, best: s.best, activeToday: daysSinceActivity === 0 };
}

/** Current streak, treating it as broken unless the last activity was today or yesterday. */
export function getStreak(): StreakView {
  if (isLegacyMigrationDecidedLocally()) return SEALED_VIEW;
  const s = read();
  return toView(s, todayStr());
}

/**
 * Record a day of activity. Increments on a new consecutive day, resets after a
 * gap, no-ops if already counted today. Returns whether the streak grew + if it
 * hit a milestone (for a bigger celebration).
 */
export function recordActivity(): { count: number; increased: boolean; milestone: boolean } {
  // Nach der Migration Decision ist der Legacy-Wert versiegelt (Task 16.1):
  // die Runtime schreibt ihn nicht mehr, die synchronisierte Projektion
  // uebernimmt. Bei unbekanntem Sync-Ergebnis bleibt der Wert erhalten.
  if (isLegacyMigrationDecidedLocally()) {
    return { count: 0, increased: false, milestone: false };
  }
  const s = read();
  const today = todayStr();
  if (s.lastDate === today) return { count: s.count, increased: false, milestone: false };
  const count = s.lastDate && dayDiff(s.lastDate, today) === 1 ? s.count + 1 : 1;
  write({ count, lastDate: today, best: Math.max(s.best, count) });
  return { count, increased: true, milestone: [3, 7, 14, 30, 50, 100, 365].includes(count) };
}

/** Reactive streak for the dashboard card. */
export function useStreak(): StreakView {
  const seal = useSyncExternalStore(
    (onStoreChange) => {
      sealListeners.add(onStoreChange);
      return () => sealListeners.delete(onStoreChange);
    },
    () => sealVersion,
    () => sealVersion,
  );
  const raw = useSyncExternalStore(
    (onStoreChange) => {
      try {
        const listener = getDeviceStorage().addOnValueChangedListener((key) => {
          if (key === KEY || key === LEGACY_STREAK_DECIDED_KEY) {
            if (key === LEGACY_STREAK_DECIDED_KEY) notifySeal();
            onStoreChange();
          }
        });
        return () => listener.remove();
      } catch {
        return () => undefined;
      }
    },
    readRaw,
    readRaw,
  );
  void seal;
  if (isLegacyMigrationDecidedLocally()) return SEALED_VIEW;
  const s = parse(raw);
  return toView(s, todayStr());
}
