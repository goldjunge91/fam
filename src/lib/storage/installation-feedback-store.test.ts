/**
 * fam-gqde Task 16.4: Property 15 — Lokales Feedback bleibt installationsbezogen
 * idempotent. 100 Account- und Logical-Source-Key-Tupel: hoechstens ein
 * Marker je Installation und Key; andere Installationen sind unabhaengig.
 */
import type { CompletionFeedbackKey } from '@/lib/storage/installation-feedback-store';

const ITERATION_COUNT = 100;

type MockStore = Map<string, string>;

function createMmkvMock() {
  const data: MockStore = new Map();
  return {
    data,
    getString: (key: string) => data.get(key),
    set: (key: string, value: string) => void data.set(key, value),
    remove: (key: string) => void data.delete(key),
    getAllKeys: () => [...data.keys()],
  };
}

function installMocks(installationId: string) {
  const secureStoreData: MockStore = new Map();
  const mmkvInstance = createMmkvMock();
  jest.doMock('expo-crypto', () => ({
    randomUUID: () => `secret-${installationId}`,
    digestStringAsync: (_algorithm: unknown, input: string) => Promise.resolve(`digest:${input}`),
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  }));
  jest.doMock('expo-secure-store', () => ({
    getItemAsync: (key: string) => Promise.resolve(secureStoreData.get(key) ?? null),
    setItemAsync: (key: string, value: string) => {
      secureStoreData.set(key, value);
      return Promise.resolve();
    },
  }));
  jest.doMock('react-native-mmkv', () => ({
    createMMKV: () => mmkvInstance,
  }));
  return { secureStoreData, mmkvInstance };
}

function keyFor(iteration: number, accountId = `account-${iteration % 10}`): CompletionFeedbackKey {
  return {
    accountId,
    scopeType: iteration % 2 === 0 ? 'household' : 'account',
    scopeId: `scope-${iteration}`,
    sourceType: iteration % 3 === 0 ? 'private_meal_log_saved' : 'cooking_session_completed',
    sourceCompletionId: `completion-${iteration}`,
  };
}

describe('Property 15: installationsbezogenes Completion Feedback', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  // **Validates: Requirements 16.1–16.4**
  it('erlaubt hoechstens ein Feedback je Installation und Logical Source Key', async () => {
    installMocks('installation-a');
    const store =
      require('@/lib/storage/installation-feedback-store') as typeof import('@/lib/storage/installation-feedback-store');

    for (let iteration = 0; iteration < ITERATION_COUNT; iteration += 1) {
      const key = keyFor(iteration);

      await store.rememberCompletionFeedbackCandidate(key);
      // Retry desselben Push-Confirm: der Kandidat bleibt singular.
      await store.rememberCompletionFeedbackCandidate(key);

      expect(await store.claimCompletionFeedback(key)).toBe(true);
      // Pull, Retry, Realtime und Outbox Replay erzeugen keine Wiederholung.
      expect(await store.claimCompletionFeedback(key)).toBe(false);
      // Auch ein erneuter Push-Confirm (Achievement Re-unlock) oeffnet den
      // Marker nicht erneut.
      await store.rememberCompletionFeedbackCandidate(key);
      expect(await store.claimCompletionFeedback(key)).toBe(false);
      expect(await store.hasCompletionFeedbackMarker(key)).toBe(true);
      expect(await store.listCompletionFeedbackCandidates(key.accountId)).toEqual([]);
    }
  });

  // **Validates: Requirements 16.5–16.7**
  it('haelt Kandidaten pro Account getrennt und loescht Buckets vollstaendig', async () => {
    installMocks('installation-a');
    const store =
      require('@/lib/storage/installation-feedback-store') as typeof import('@/lib/storage/installation-feedback-store');
    const accounts = Array.from({ length: 10 }, (_, index) => `account-${index}`);

    for (let iteration = 0; iteration < ITERATION_COUNT; iteration += 1) {
      const key = keyFor(iteration);
      await store.rememberCompletionFeedbackCandidate(key);
    }
    for (const accountId of accounts) {
      const candidates = await store.listCompletionFeedbackCandidates(accountId);
      expect(candidates).toHaveLength(10);
      for (const digest of candidates) {
        // Fremde Accounts verbrauchen den Kandidaten nicht ueber den Key-Pfad.
        const foreignKey = keyFor(0, `${accountId}-other`);
        expect(await store.claimCompletionFeedback(foreignKey)).toBe(false);
        expect(digest.length).toBeGreaterThan(0);
      }
    }

    await store.removeAccountFeedbackBucket('account-3');
    expect(await store.listCompletionFeedbackCandidates('account-3')).toEqual([]);
    expect(await store.listCompletionFeedbackCandidates('account-4')).toHaveLength(10);
  });

  // **Validates: Grok-Review #8 — Account deletion entfernt Marker und Kandidaten.**
  it('entfernt bei Account deletion Marker und Kandidaten restlos', async () => {
    installMocks('installation-a');
    const store =
      require('@/lib/storage/installation-feedback-store') as typeof import('@/lib/storage/installation-feedback-store');
    const key = keyFor(7, 'account-delete');

    // Ein gefeierter Kandidat (Marker) und ein offener Kandidat.
    await store.rememberCompletionFeedbackCandidate(key);
    expect(await store.claimCompletionFeedback(key)).toBe(true);
    const openKey = keyFor(8, 'account-delete');
    await store.rememberCompletionFeedbackCandidate(openKey);

    await store.removeAccountFeedbackBucket('account-delete');

    // Weder Marker noch Kandidat noch Bucket-Eintrag ueberlebt die Loeschung.
    expect(await store.hasCompletionFeedbackMarker(key)).toBe(false);
    expect(
      await store.claimCompletionFeedbackByDigest(
        'digest:secret-installation-a||account-delete||account||scope-8||cooking_session_completed||completion-8',
        'account-delete',
      ),
    ).toBe(false);
    expect(await store.listCompletionFeedbackCandidates('account-delete')).toEqual([]);
  });

  // **Validates: Grok-Review #8 — ein toter Kandidat faellt beim Claim weg.**
  it('raeumt einen toten Kandidaten beim Claim auf', async () => {
    const { mmkvInstance } = installMocks('installation-a');
    const store =
      require('@/lib/storage/installation-feedback-store') as typeof import('@/lib/storage/installation-feedback-store');
    const key = keyFor(9, 'account-stale');
    const digest =
      'digest:secret-installation-a||account-stale||account||scope-9||private_meal_log_saved||completion-9';
    const bucketKey = `account:digest:secret-installation-a||account||account-stale${digest}`;

    await store.rememberCompletionFeedbackCandidate(key);
    expect(await store.claimCompletionFeedback(key)).toBe(true);
    // Altbestand simulieren: Kandidat und Bucket-Eintrag trotz gesetztem Marker.
    mmkvInstance.data.set(`candidate:${digest}`, '1');
    mmkvInstance.data.set(bucketKey, '1');

    expect(await store.claimCompletionFeedback(key)).toBe(false);
    expect(await store.listCompletionFeedbackCandidates('account-stale')).toEqual([]);
    expect([...mmkvInstance.data.keys()].some((k) => k.startsWith('candidate:'))).toBe(false);
  });

  // **Validates: Requirements 16.5, 16.8**
  it('behandelt andere Installationen als unabhaengige Marker', async () => {
    installMocks('installation-a');
    const storeA =
      require('@/lib/storage/installation-feedback-store') as typeof import('@/lib/storage/installation-feedback-store');
    const key = keyFor(1);
    await storeA.rememberCompletionFeedbackCandidate(key);
    expect(await storeA.claimCompletionFeedback(key)).toBe(true);
    expect(await storeA.claimCompletionFeedback(key)).toBe(false);

    // Zweite Installation: anderes Secret, eigener Store, eigener Marker.
    jest.resetModules();
    installMocks('installation-b');
    const storeB =
      require('@/lib/storage/installation-feedback-store') as typeof import('@/lib/storage/installation-feedback-store');
    await storeB.rememberCompletionFeedbackCandidate(key);
    expect(await storeB.claimCompletionFeedback(key)).toBe(true);
    expect(await storeB.claimCompletionFeedback(key)).toBe(false);
  });

  // **Validates: Requirements 16.2–16.3**
  it('verbraucht Kandidaten per Digest und verlangt einen vorgemerkten Kandidaten', async () => {
    installMocks('installation-a');
    const store =
      require('@/lib/storage/installation-feedback-store') as typeof import('@/lib/storage/installation-feedback-store');

    for (let iteration = 0; iteration < ITERATION_COUNT; iteration += 1) {
      const key = keyFor(iteration, 'account-digest');
      await store.rememberCompletionFeedbackCandidate(key);
    }
    const candidates = await store.listCompletionFeedbackCandidates('account-digest');
    expect(candidates).toHaveLength(ITERATION_COUNT);

    for (const digest of candidates) {
      expect(await store.claimCompletionFeedbackByDigest(digest, 'account-digest')).toBe(true);
      expect(await store.claimCompletionFeedbackByDigest(digest, 'account-digest')).toBe(false);
    }
    // Ohne vorgemerkten Kandidaten gibt es kein Feedback.
    expect(await store.claimCompletionFeedbackByDigest('digest:unbekannt', 'account-digest')).toBe(
      false,
    );
    expect(await store.listCompletionFeedbackCandidates('account-digest')).toEqual([]);
  });
});
