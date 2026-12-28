// Ausschließlich Nutzerzugriffe. Kein Kauf, kein Restore und keine Änderung von Rechten.
import { readFileSync, statSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { parse } from 'dotenv';

const stage = { name: 'Konfiguration' };
const requireTrue = (ok) => {
  if (!ok) throw new Error(stage.name);
};
const clients = [];
const rows = async (request) => {
  const { data, error } = await request;
  requireTrue(!error && data != null);
  return data;
};

async function run() {
  const env = parse(readFileSync('.env.prod'));
  const url = env.EXPO_PUBLIC_SUPABASE_URL;
  const key = env.EXPO_PUBLIC_SUPABASE_KEY;
  const rc = env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
  requireTrue(
    url === 'https://ivvebtqasotqpikuydov.supabase.co' &&
      key.startsWith('sb_publishable_') &&
      rc.startsWith('appl_'),
  );
  const file = '.tmp/household-qa/accounts.json';
  requireTrue((statSync(file).mode & 0o077) === 0);
  const credentials = JSON.parse(readFileSync(file, 'utf8'));
  const accounts = {};
  for (const role of ['buyer', 'member']) {
    stage.name = `Testanmeldung ${role}`;
    const { email, password } = credentials[role];
    requireTrue(email && password);
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: {
        fetch: (input, init) =>
          fetch(input, { ...init, signal: AbortSignal.timeout(20000), redirect: 'error' }),
      },
    });
    const { user } = await rows(client.auth.signInWithPassword({ email, password }));
    clients.push(client);
    requireTrue(user.email === email);
    accounts[role] = { client, id: user.id };
  }
  stage.name = 'Rollen und gemeinsamer Haushalt';
  const { buyer, member } = accounts;
  requireTrue(buyer.id !== member.id);
  const result = {};
  if (process.argv[2] === 'recover') {
    const { recover } = await import('./recipe-access.mjs');
    await recover(accounts);
  }
  for (const [role, { client }] of Object.entries(accounts)) {
    const home = await rows(
      client
        .from('households')
        .select('id,plus_active,plus_expires_at,ai_active,ai_expires_at,ai_subscriber_id')
        .setHeader('Cache-Control', 'no-store')
        .single(),
    );
    const members = await rows(
      client.from('household_members').select('user_id,role').eq('household_id', home.id),
    );
    requireTrue(
      members.length === 2 &&
        members.some((m) => m.role === 'admin' && m.user_id === buyer.id) &&
        members.some((m) => m.role === 'member' && m.user_id === member.id),
    );
    result[role] = home;
  }
  requireTrue(result.buyer.id === result.member.id);
  stage.name = 'RevenueCat Sandbox';
  const subscriptions = {};
  for (const [role, { id }] of Object.entries(accounts)) {
    const response = await fetch(
      `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(id)}`,
      {
        headers: { Authorization: `Bearer ${rc}` },
        signal: AbortSignal.timeout(20000),
        redirect: 'error',
      },
    );
    requireTrue(response.ok);
    subscriptions[role] = (await response.json()).subscriber.subscriptions;
  }
  const status = { utc: new Date().toISOString(), rolesVerified: true };
  const tiers = process.argv[2] === 'checkout' ? [process.argv[3]] : ['plus', 'ai'];
  for (const tier of tiers) {
    requireTrue(tier === 'plus' || tier === 'ai');
    stage.name = `Rechte ${tier}`;
    const product = `fam_${tier}_yearly`;
    const sub = subscriptions.buyer[product];
    requireTrue(sub?.store === 'app_store' && sub.is_sandbox === true);
    const active = (s) => !s.refunded_at && Date.parse(s.expires_date) > Date.now();
    const hasPlan = (role) =>
      ['monthly', 'yearly'].some((period) => {
        const s = subscriptions[role][`fam_${tier}_${period}`];
        return s && active(s);
      });
    requireTrue(!hasPlan('member'));
    const expected = hasPlan('buyer');
    stage.name = `Rechte ${tier} · Apple aktiv ${expected} · Server Käufer ${result.buyer[`${tier}_active`]} · Mitglied ${result.member[`${tier}_active`]} · Ablauf Apple ${new Date(sub.expires_date).toISOString()} · Server ${new Date(result.buyer[`${tier}_expires_at`]).toISOString()}`;
    for (const home of Object.values(result)) {
      const expires = home[`${tier}_expires_at`];
      requireTrue(
        home[`${tier}_active`] === expected &&
          (!expected || expires === null || Date.parse(expires) > Date.now()),
      );
      if (tier === 'ai' && expected) requireTrue(home.ai_subscriber_id === buyer.id);
    }
    status[tier] = {
      annualSandbox: true,
      latestPurchase: new Date(sub.purchase_date).toISOString(),
      annualActive: active(sub),
      activeUntil:
        ['monthly', 'yearly']
          .map((period) => subscriptions.buyer[`fam_${tier}_${period}`])
          .filter((plan) => plan && active(plan))
          .map((plan) => new Date(plan.expires_date).toISOString())
          .sort()
          .at(-1) ?? null,
      householdUntil: result.buyer[`${tier}_expires_at`],
      buyerActive: expected,
      memberActive: expected,
      memberOwnPlan: false,
    };
  }
  if (['access', 'sim-access'].includes(process.argv[2])) {
    stage.name = 'Testmitglied und Bildzugriff';
    const { verifyImages } = await import('./recipe-access.mjs');
    status.images = await verifyImages(accounts, result.buyer.id, process.argv[2] === 'sim-access');
  }
  return status;
}

try {
  const status = await run();
  console.log(JSON.stringify(status));
} catch {
  console.log(`Prüfschritt fehlgeschlagen · ${stage.name}`);
  process.exitCode = 1;
} finally {
  for (const client of clients)
    await client.auth.signOut({ scope: 'local' }).catch(() => {
      process.exitCode = 1;
    });
}
