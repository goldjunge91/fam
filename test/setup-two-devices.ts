import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/lib/database.types';
import { applyLocalSchema, createTestDatabase, type TestDatabase } from './node-sqlite-adapter';

/**
 * Zwei Geräte teilen einen Haushalt. Jedes nutzt eine eigene SQLite-Datenbank
 * und eine eigene Sitzung an der lokalen Supabase-Instanz.
 */

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SECRET_KEY ?? '';

/**
 * Service-Role-Client fuer Teardown — loescht Testdaten per SQL, ohne den
 * Household-Admin-Constraint auszuloesen. Lazy initialisiert, damit der
 * Import allein noch keinen Client baut.
 */
let _admin: SupabaseClient<Database> | null = null;
function adminClient(): SupabaseClient<Database> {
  if (_admin) return _admin;
  if (!SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_SECRET_KEY fehlt — Teardown unmoeglich.');
  }
  _admin = createClient<Database>(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _admin;
}

function inMemoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: async (key: string) => data.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: async (key: string) => {
      data.delete(key);
    },
  };
}

export function makeClient(): SupabaseClient<Database> {
  return createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { storage: inMemoryStorage(), autoRefreshToken: false, persistSession: true },
  });
}

function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

export type Device = { db: TestDatabase; client: SupabaseClient<Database> };

type RealtimeConnection = {
  close: (code?: number, reason?: string, wasClean?: boolean) => void;
};

type RealtimeSocket = {
  clearHeartbeats: () => void;
  closeWasClean: boolean;
  conn: RealtimeConnection | null | undefined;
  disconnecting: boolean;
  reconnectTimer: { reset: () => void };
};

type RealtimeInternals = {
  _pendingDisconnectTimer: ReturnType<typeof setTimeout> | null;
  socketAdapter: {
    getSocket: () => RealtimeSocket;
  };
};

/**
 * Beendet den Realtime-Transport fuer Test-Teardown ohne auf den asynchronen
 * Socket-Close-Callback von `RealtimeClient.disconnect()` zu warten. Dieser
 * Callback kann mit node:ws offen bleiben, obwohl der Socket bereits schliesst.
 */
function closeRealtimeClient(client: SupabaseClient<Database>): void {
  for (const channel of client.realtime.getChannels()) channel.teardown();

  const realtime = client.realtime as unknown as RealtimeInternals;
  if (realtime._pendingDisconnectTimer !== null) {
    clearTimeout(realtime._pendingDisconnectTimer);
    realtime._pendingDisconnectTimer = null;
  }

  const socket = realtime.socketAdapter.getSocket();
  socket.closeWasClean = true;
  socket.disconnecting = true;
  socket.reconnectTimer.reset();
  socket.clearHeartbeats();

  const connection = socket.conn;
  socket.conn = null;
  connection?.close();
}

export type TwoDeviceSetup = {
  deviceA: Device;
  deviceB: Device;
  householdId: string;
  /** Raeumt alle Server-Daten auf (Haushalt, Members, User). Immer aufrufen — in afterEach oder finally. */
  teardown: () => Promise<void>;
};

export async function setupTwoDevices(
  prefix = 'device',
  secondAccount: 'same' | 'member' = 'same',
): Promise<TwoDeviceSetup> {
  const email = uniqueEmail(prefix);
  const password = 'langgenug1';

  // Admin-Erstellung mit email_confirm:true statt des oeffentlichen
  // signUp()-Wegs: seit enable_confirmations=true (lokal jetzt passend zum
  // Remote-Projekt, siehe config.toml) liefert signUp() keine Session mehr,
  // solange die Adresse nicht per Klick auf den Bestaetigungslink bestaetigt
  // wurde. Diese Suite prueft Sync-Konvergenz, nicht den
  // Bestaetigungs-Flow — der hat eigene Tests (EmailVerificationPanel).
  async function createAccount(address: string) {
    const { error } = await adminClient().auth.admin.createUser({
      email: address,
      password,
      email_confirm: true,
    });
    if (error) throw error;
  }
  await createAccount(email);
  const secondEmail = secondAccount === 'member' ? uniqueEmail(prefix) : email;
  if (secondAccount === 'member') await createAccount(secondEmail);
  const clientA = makeClient();
  const { data: loginA, error: signInAError } = await clientA.auth.signInWithPassword({ email, password });
  if (signInAError) throw signInAError;
  const userId = loginA.user.id;
  const clientB = makeClient();
  const { data: loginB, error: signInBError } = await clientB.auth.signInWithPassword({
    email: secondEmail,
    password,
  });
  if (signInBError) throw signInBError;
  const secondId = loginB.user.id;

  // GoTrue stellt beide Tokens aus, bevor PostgREST sie verwendet. Leichte
  // Clock-Drifts zwischen den lokalen Containern koennen ein ganz frisches
  // Token sonst bereits beim folgenden RPC als "issued at future" ablehnen.
  await new Promise((resolve) => setTimeout(resolve, 3000));

  const { data: householdId, error: hhError } = await clientA.rpc('create_household', {
    household_name: `Test ${email}`,
  });
  if (hhError) throw hhError;
  if (!householdId) throw new Error('create_household lieferte keine id');
  if (secondAccount === 'member') {
    await adminClient()
      .from('household_members')
      .insert({ household_id: householdId, user_id: secondId, role: 'member' })
      .throwOnError();
  }

  const dbA = createTestDatabase();
  const dbB = createTestDatabase();
  await applyLocalSchema(dbA);
  await applyLocalSchema(dbB);

  const teardown = async () => {
    try {
      // Reihenfolge: Kind-Tabellen → Elterntabellen → auth.users.
      // Direkt per service-role RPC, nicht ueber admin.auth.admin.deleteUser —
      // das scheitert am Household-Admin-Constraint und hinterlaesst Leichen.
      const admin = adminClient();
      await admin.from('symptom_logs').delete().eq('user_id', userId);
      await admin.from('medication_logs').delete().eq('user_id', userId);
      await admin.from('shopping_list_items').delete().eq('household_id', householdId);
      await admin.from('fridge_items').delete().eq('household_id', householdId);
      await admin.from('storage_locations').delete().eq('household_id', householdId);
      await admin.from('household_members').delete().eq('household_id', householdId);
      await admin.from('households').delete().eq('id', householdId);
      // Jetzt ist der User kein Admin mehr → deleteUser greift.
      await admin.auth.admin.deleteUser(userId);
      if (secondAccount === 'member') await admin.auth.admin.deleteUser(secondId);
    } finally {
      // `removeAllChannels()` wartet auf einen Socket-Close-Callback, der mit
      // node:ws offen bleiben kann. Fuer Tests werden die privaten Timer und
      // der Transport deshalb direkt und synchron beendet.
      closeRealtimeClient(clientA);
      closeRealtimeClient(clientB);
      dbA.close();
      dbB.close();
    }
  };

  return {
    deviceA: { db: dbA, client: clientA },
    deviceB: { db: dbB, client: clientB },
    householdId,
    teardown,
  };
}

/** Wirft, wenn die Testsuite versehentlich gegen ein entferntes Projekt liefe. */
export function assertLocalSupabase(): void {
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(SUPABASE_URL)) {
    throw new Error(`Nur gegen localhost erlaubt. Erhalten: ${SUPABASE_URL || '(leer)'}`);
  }
  if (!SUPABASE_PUBLISHABLE_KEY) {
    throw new Error('Kein EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Laeuft `supabase start`?');
  }
}
