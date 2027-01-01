import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

function browser(fetch: typeof global.fetch) {
  const values = new Map<string, string>();
  const window = {} as {
    ScrappyAdminAuth: {
      startSession(session: {
        access_token: string;
        refresh_token: string;
        expires_in: number;
      }): void;
      authenticatedGet(url: string): Promise<unknown>;
      clearSession(): void;
      readSession(): unknown;
    };
  };
  runInNewContext(readFileSync(join(__dirname, 'admin-auth.js'), 'utf8'), {
    window,
    fetch,
    sessionStorage: {
      getItem: (key: string) => values.get(key),
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
  });
  return window.ScrappyAdminAuth;
}
const expiring = { access_token: 'before', refresh_token: 'first', expires_in: 10 };
const renewed = { ...expiring, access_token: 'after', refresh_token: 'second', expires_in: 3600 };
const json = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });

it('shares a single renewal across parallel image and product requests', async () => {
  let refreshes = 0;
  const auth = browser(async (url, options) => {
    if (url === '/api/admin/auth/refresh') {
      refreshes++;
      return json(renewed);
    }
    expect(options?.headers).toMatchObject({ Authorization: 'Bearer after' });
    return json({ ok: true });
  });
  auth.startSession(expiring);
  await Promise.all([auth.authenticatedGet('/images'), auth.authenticatedGet('/products')]);
  expect(refreshes).toBe(1);
});

it('does not restore a signed-out session after a delayed refresh', async () => {
  let resolve!: (value: Response) => void;
  const response = new Promise<Response>((finish) => {
    resolve = finish;
  });
  const auth = browser(() => response);
  auth.startSession(expiring);
  const pending = auth.authenticatedGet('/recipes');
  auth.clearSession();
  resolve(json(renewed));
  await expect(pending).rejects.toMatchObject({ code: 'session_changed' });
  expect(auth.readSession()).toBeNull();
});
