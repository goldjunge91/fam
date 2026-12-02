/**
 * Installationsweiter Feedback-Marker-Store (Design 18, Task 16.2).
 * Ein zufaelliges `installation_secret` liegt in SecureStore; ein separater
 * verschluesselter MMKV-Store gehoert der Installation, nicht dem Account.
 * Er ueberlebt Sign-out, wird nie synchronisiert und speichert nur Digests
 * — keine rohen Account-, Household- oder Source-IDs.
 *
 * Die nativen Module werden wie ueberall im Projekt lazy geladen: der
 * statische Import-Graph des Sync-Pfads bleibt frei von RN-Modulen.
 */

function loadCrypto(): typeof import('expo-crypto') {
  try {
    return require('expo-crypto') as typeof import('expo-crypto');
  } catch (error) {
    throw new Error('expo-crypto fehlt im installierten Development Build.', { cause: error });
  }
}

function loadSecureStore(): typeof import('expo-secure-store') {
  try {
    return require('expo-secure-store') as typeof import('expo-secure-store');
  } catch (error) {
    throw new Error('expo-secure-store fehlt im installierten Development Build.', {
      cause: error,
    });
  }
}

const SECRET_KEY = 'fam.installation-secret.v1';
const STORE_ID = 'fam-installation-feedback-v1';
const MARKER_PREFIX = 'marker:';
const CANDIDATE_PREFIX = 'candidate:';
const ACCOUNT_BUCKET_PREFIX = 'account:';
const ACCOUNT_MARKER_BUCKET_PREFIX = 'account-marker:';

let installationSecret: string | null = null;

/** Liest oder erzeugt das geheime Installationssalz in SecureStore. */
async function getInstallationSecret(): Promise<string> {
  if (installationSecret !== null) return installationSecret;
  const existing = await loadSecureStore().getItemAsync(SECRET_KEY);
  if (existing !== null && existing.length > 0) {
    installationSecret = existing;
    return existing;
  }
  const created = loadCrypto().randomUUID();
  await loadSecureStore().setItemAsync(SECRET_KEY, created);
  installationSecret = created;
  return created;
}

type InstallationMmkv = {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  remove(key: string): void;
  getAllKeys(): string[];
};

let feedbackStore: InstallationMmkv | null = null;

function loadMMKV() {
  try {
    return require('react-native-mmkv') as typeof import('react-native-mmkv');
  } catch (error) {
    throw new Error(
      'Das native Modul react-native-mmkv fehlt im installierten Development Build. Erstelle den Dev Client neu.',
      { cause: error },
    );
  }
}

async function getFeedbackStore(): Promise<InstallationMmkv> {
  if (feedbackStore !== null) return feedbackStore;
  const secret = await getInstallationSecret();
  feedbackStore = loadMMKV().createMMKV({
    id: STORE_ID,
    encryptionKey: secret,
  }) as unknown as InstallationMmkv;
  return feedbackStore;
}

export type CompletionFeedbackKey = {
  readonly accountId: string;
  readonly scopeType: 'household' | 'account';
  readonly scopeId: string;
  readonly sourceType: string;
  readonly sourceCompletionId: string;
};

/**
 * Keyed SHA-256-Digest ueber Secret und alle Schluesselteile (Design 18.1).
 * Der Digest vermeidet rohe IDs im Installationsspeicher.
 */
async function feedbackDigest(key: CompletionFeedbackKey): Promise<string> {
  const secret = await getInstallationSecret();
  const input = [
    secret,
    key.accountId,
    key.scopeType,
    key.scopeId,
    key.sourceType,
    key.sourceCompletionId,
  ].join('||');
  return loadCrypto().digestStringAsync(loadCrypto().CryptoDigestAlgorithm.SHA256, input);
}

async function accountBucketDigest(accountId: string): Promise<string> {
  const secret = await getInstallationSecret();
  return loadCrypto().digestStringAsync(
    loadCrypto().CryptoDigestAlgorithm.SHA256,
    `${secret}||account||${accountId}`,
  );
}

/**
 * Merkt eine bestaetigte Completion als Feedback-Kandidaten vor (Design 14
 * Schritt 6 und 18.2). Pull, Restore, Retry, Realtime und Outbox Replay
 * erzeugen keinen Kandidaten — nur der Push-Confirm einer neuen Completion.
 */
export async function rememberCompletionFeedbackCandidate(
  key: CompletionFeedbackKey,
): Promise<void> {
  const store = await getFeedbackStore();
  const digest = await feedbackDigest(key);
  // Ein bereits gesetzter Marker bleibt maßgeblich: ein erneuter Kandidat
  // (Retry, Achievement Re-unlock) wuerde die Liste verfaelschen.
  if (store.getString(`${MARKER_PREFIX}${digest}`) === '1') return;
  const accountDigest = await accountBucketDigest(key.accountId);
  store.set(`${ACCOUNT_BUCKET_PREFIX}${accountDigest}${digest}`, '1');
  store.set(`${CANDIDATE_PREFIX}${digest}`, '1');
}

/**
 * Feedback-Gate (Design 18.2): der Marker entsteht vor sichtbarem Feedback;
 * Feedback laeuft nur nach erfolgreichem Marker-Commit. `true` heisst: der
 * Kandidat war vorgemerkt und der Marker wurde neu gesetzt — hoechstens
 * einmal je Installation und Logical Source Key.
 */
export async function claimCompletionFeedback(key: CompletionFeedbackKey): Promise<boolean> {
  const store = await getFeedbackStore();
  const digest = await feedbackDigest(key);
  if (store.getString(`${CANDIDATE_PREFIX}${digest}`) !== '1') return false;
  const accountDigest = await accountBucketDigest(key.accountId);
  if (store.getString(`${MARKER_PREFIX}${digest}`) === '1') {
    // Bereits gefeiert: der tote Kandidat faellt trotzdem weg (Grok-Review #8).
    store.remove(`${CANDIDATE_PREFIX}${digest}`);
    store.remove(`${ACCOUNT_BUCKET_PREFIX}${accountDigest}${digest}`);
    return false;
  }
  // Marker-Commit vor dem Verbrauch des Kandidaten: ein Abbruch danach
  // wiederholt das Feedback nicht.
  store.set(`${MARKER_PREFIX}${digest}`, '1');
  store.remove(`${CANDIDATE_PREFIX}${digest}`);
  // Der Kandidaten-Bucket-Eintrag faellt weg (Liste nur offene Digests); der
  // Marker-Bucket-Eintrag bleibt als Account-Index fuer die Loeschung (#8).
  store.remove(`${ACCOUNT_BUCKET_PREFIX}${accountDigest}${digest}`);
  store.set(`${ACCOUNT_MARKER_BUCKET_PREFIX}${accountDigest}${digest}`, '1');
  return true;
}

export async function hasCompletionFeedbackMarker(key: CompletionFeedbackKey): Promise<boolean> {
  const store = await getFeedbackStore();
  const digest = await feedbackDigest(key);
  return store.getString(`${MARKER_PREFIX}${digest}`) === '1';
}

/** Listet die Digests aller vorgemerkten Feedback-Kandidaten des Accounts. */
export async function listCompletionFeedbackCandidates(accountId: string): Promise<string[]> {
  const store = await getFeedbackStore();
  const accountDigest = await accountBucketDigest(accountId);
  const prefix = `${ACCOUNT_BUCKET_PREFIX}${accountDigest}`;
  const candidates: string[] = [];
  for (const key of store.getAllKeys()) {
    if (key.startsWith(prefix)) {
      candidates.push(key.slice(prefix.length));
    }
  }
  return candidates;
}

/** Verbraucht einen vorgemerkten Kandidaten anhand seines Digests (Marker-Commit zuerst).
 * Der Account geht mit, damit der Marker-Bucket-Eintrag indiziert werden kann. */
export async function claimCompletionFeedbackByDigest(
  digest: string,
  accountId: string,
): Promise<boolean> {
  const store = await getFeedbackStore();
  const accountDigest = await accountBucketDigest(accountId);
  if (store.getString(`${CANDIDATE_PREFIX}${digest}`) !== '1') return false;
  if (store.getString(`${MARKER_PREFIX}${digest}`) === '1') {
    // Bereits gefeiert: der tote Kandidat faellt trotzdem weg (Grok-Review #8).
    store.remove(`${CANDIDATE_PREFIX}${digest}`);
    store.remove(`${ACCOUNT_BUCKET_PREFIX}${accountDigest}${digest}`);
    return false;
  }
  store.set(`${MARKER_PREFIX}${digest}`, '1');
  store.remove(`${CANDIDATE_PREFIX}${digest}`);
  store.remove(`${ACCOUNT_BUCKET_PREFIX}${accountDigest}${digest}`);
  store.set(`${ACCOUNT_MARKER_BUCKET_PREFIX}${accountDigest}${digest}`, '1');
  return true;
}

/** Account deletion entfernt den gesamten Feedback-Bestand des Accounts
 * (Grok-Review #8): Kandidaten- und Marker-Bucket samt Kandidaten und Marker.
 * Sign-out behaelt die Installationseigenschaft bewusst (kein Aufruf dort). */
/** Account deletion entfernt den gesamten Feedback-Bestand des Accounts
 * (Grok-Review #8): Kandidaten- und Marker-Bucket samt Kandidaten und Marker.
 * Sign-out behaelt die Installationseigenschaft bewusst (kein Aufruf dort). */
export async function removeAccountFeedbackBucket(accountId: string): Promise<void> {
  const store = await getFeedbackStore();
  const accountDigest = await accountBucketDigest(accountId);
  const digests = new Set<string>();
  for (const prefix of [
    `${ACCOUNT_BUCKET_PREFIX}${accountDigest}`,
    `${ACCOUNT_MARKER_BUCKET_PREFIX}${accountDigest}`,
  ]) {
    for (const key of store.getAllKeys()) {
      if (key.startsWith(prefix)) {
        digests.add(key.slice(prefix.length));
        store.remove(key);
      }
    }
  }
  for (const digest of digests) {
    store.remove(`${CANDIDATE_PREFIX}${digest}`);
    store.remove(`${MARKER_PREFIX}${digest}`);
  }
}
