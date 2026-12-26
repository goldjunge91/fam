import WebSocket from 'ws';

const origin = 'http://127.0.0.1:8188';
const tabs = await (await fetch(`${origin}/json/list`)).json();
const matches = tabs.filter(
  (p) => p.deviceName === 'iPhone 12 mini' && p.appId === 'com.goldjunge91.fam1',
);
if (matches.length !== 1 || !matches[0].webSocketDebuggerUrl.startsWith('ws://127.0.0.1:8188/'))
  throw Error('Simulator nicht eindeutig');
const mode = process.argv[2];
if (!['probe', 'publish', 'restore'].includes(mode)) throw Error('Modus');
const stamp = process.argv[3] || '';
if (mode === 'publish' && !/^\d{10,14}$/.test(stamp)) throw Error('Zeitstempel');
function send(mode, stamp) {
  const req = globalThis.__r;
  const modules = Array.from(req.getModules().entries());
  const get = (path) => {
    const mod = modules.find(([, m]) => m.verboseName === path);
    return mod ? req(mod[0]) : null;
  };
  const contract = get('src/features/shopping-list/watch/watch-snapshot-contract.ts');
  const connection = get('modules/fam-watch-connectivity/index.ts')?.default;
  if (!contract || !connection)
    return { error: 'Fehlendes Modul', contract: !!contract, connection: !!connection };
  if (mode === 'restore' || mode === 'probe') {
    const storage = get('node_modules/@bacons/apple-targets/build/ExtensionStorage.js');
    if (!storage?.ExtensionStorage) return { error: 'Speicher nicht gefunden' };
    const shared = new storage.ExtensionStorage('group.com.goldjunge91.fam1');
    const current = shared.get(contract.WATCH_SNAPSHOT_KEY);
    if (!current || !Array.isArray(JSON.parse(current).items)) return { error: 'Keine Liste' };
    if (mode === 'probe') return { ready: JSON.parse(current).items.length === 0 };
    connection.publishSnapshot(current);
    return { restored: true };
  }
  const messages = [];
  for (const suffix of ['A', 'B']) {
    const name = `QA ${stamp.slice(-4)} ${suffix}`;
    const items = [
      {
        id: `qa-${stamp}-${suffix}`,
        name,
        quantity: suffix === 'A' ? 1 : 2,
        unit: 'Stück',
        category: 'Obst & Gemüse',
        checked_at: null,
        store_id: null,
      },
    ];
    const snapshot = contract.createWatchShoppingSnapshot(items, null, [], null, 'de');
    if (snapshot.householdId !== null || snapshot.items[0]?.name !== name)
      throw Error('Unerwartete Daten');
    connection.publishSnapshot(JSON.stringify(snapshot));
    messages.push(snapshot.items[0].id);
  }
  return { messages };
}
const ws = new WebSocket(matches[0].webSocketDebuggerUrl, { origin });
const timer = setTimeout(() => process.exit(1), 10000);
ws.onopen = () =>
  ws.send(
    JSON.stringify({
      id: 1,
      method: 'Runtime.evaluate',
      params: {
        expression: `(${send.toString()})(${JSON.stringify(mode)},${JSON.stringify(stamp)})`,
        returnByValue: true,
      },
    }),
  );
ws.onmessage = ({ data }) => {
  const msg = JSON.parse(data);
  if (msg.id !== 1) return;
  clearTimeout(timer);
  const result = msg.result?.result?.value;
  console.log(JSON.stringify(result ?? { error: 'Auswertung fehlgeschlagen' }));
  ws.close();
  if (!result || result.error) process.exitCode = 1;
};
