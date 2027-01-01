import fs from 'node:fs';
import path from 'node:path';
import { parseConfigFileTextToJson } from 'typescript';

import worker from './worker';

const SAMPLE_HTML = `<!doctype html>
<html>
  <body>
    <p>{{LEGAL_NAME}} | {{LEGAL_STREET}} | {{LEGAL_POSTAL_CITY}} | {{LEGAL_COUNTRY}}</p>
    <a href="mailto:{{LEGAL_EMAIL_ENCODED}}">{{LEGAL_EMAIL}}</a>
    <a href="{{LEGAL_WEBSITE_URL}}">{{LEGAL_WEBSITE_HOST}}</a>
    {{LEGAL_VAT_BLOCK}}
  </body>
</html>`;

function createMockAssets() {
  return {
    fetch: jest.fn(async (request: Request) => {
      const path = new URL(request.url).pathname;
      if (
        path === '/impressum.html' ||
        path === '/datenschutz.html' ||
        path === '/agb.html' ||
        path === '/support.html'
      ) {
        return new Response(SAMPLE_HTML, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      }
      if (path === '/') {
        return new Response('<html>home</html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      }
      return new Response('Not found', { status: 404 });
    }),
  };
}

describe('Cloudflare Worker previews', () => {
  it('enables branch previews with static assets and no production bindings', () => {
    const file = path.join(__dirname, 'wrangler.jsonc');
    const { config, error } = parseConfigFileTextToJson(file, fs.readFileSync(file, 'utf8'));
    expect(error).toBeUndefined();
    expect(config).toMatchObject({ assets: { binding: 'ASSETS' } });
    expect(config.previews).toEqual({});
  });
});

describe('website worker legal variable injection', () => {
  it('fails closed with 503 on legal routes when required legal env variables are missing', async () => {
    const assets = createMockAssets();
    const res = await worker.fetch(new Request('https://scrappy.tozzi-test.de/impressum'), {
      ASSETS: assets,
      LEGAL_NAME: 'Test Person',
    });

    expect(res.status).toBe(503);
    expect(await res.text()).not.toContain('{{LEGAL_NAME}}');
  });

  it('explains manual postal codes and the free tier without advertising', () => {
    const policy = fs.readFileSync(path.join(__dirname, 'datenschutz.html'), 'utf8');
    const terms = fs.readFileSync(path.join(__dirname, 'agb.html'), 'utf8');
    expect(policy).toContain('Postleitzahl selbst eingeben');
    expect(policy).toContain('sendet sie an unseren Server');
    expect(policy).toContain('Werbung deaktiviert');
    expect(terms).toContain('Basisfunktionen ohne Abo');
    expect(terms).not.toContain('Werbefreiheit');
  });

  it('injects escaped legal variables on clean and .html legal paths', async () => {
    const assets = createMockAssets();
    const res = await worker.fetch(new Request('https://scrappy.tozzi-test.de/datenschutz'), {
      ASSETS: assets,
      LEGAL_NAME: 'Ada <Lovelace>',
      LEGAL_STREET: 'Hauptstraße 12',
      LEGAL_POSTAL_CITY: '10115 Berlin',
      LEGAL_COUNTRY: 'Deutschland',
      LEGAL_EMAIL: 'kontakt@example.org',
      LEGAL_WEBSITE_URL: 'https://scrappy.tozzi-test.de/',
    });

    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain('Ada &lt;Lovelace&gt;');
    expect(body).toContain('Hauptstraße 12');
    expect(body).toContain('10115 Berlin');
    expect(body).toContain('Deutschland');
    expect(body).toContain('mailto:kontakt%40example.org');
    expect(body).toContain('https://scrappy.tozzi-test.de');
    expect(body).toContain('scrappy.tozzi-test.de');
    expect(body).not.toContain('{{LEGAL_');
    expect(assets.fetch).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://scrappy.tozzi-test.de/datenschutz.html',
      }),
    );
  });

  it('renders VAT block when LEGAL_VAT_ID is provided and omits it when absent', async () => {
    const withVat = await worker.fetch(
      new Request('https://scrappy.tozzi-test.de/impressum.html'),
      {
        ASSETS: createMockAssets(),
        LEGAL_NAME: 'Ada Lovelace',
        LEGAL_STREET: 'Hauptstraße 12',
        LEGAL_POSTAL_CITY: '10115 Berlin',
        LEGAL_EMAIL: 'kontakt@example.org',
        LEGAL_VAT_ID: 'DE123456789',
      },
    );

    expect(withVat.status).toBe(200);
    expect(await withVat.text()).toContain('DE123456789');

    const withoutVat = await worker.fetch(new Request('https://scrappy.tozzi-test.de/impressum'), {
      ASSETS: createMockAssets(),
      LEGAL_NAME: 'Ada Lovelace',
      LEGAL_STREET: 'Hauptstraße 12',
      LEGAL_POSTAL_CITY: '10115 Berlin',
      LEGAL_EMAIL: 'kontakt@example.org',
    });

    expect(withoutVat.status).toBe(200);
    const bodyWithoutVat = await withoutVat.text();
    expect(bodyWithoutVat).not.toContain('USt-IdNr.');
    expect(bodyWithoutVat).not.toContain('{{LEGAL_VAT_BLOCK}}');
  });

  it('passes non-legal public pages straight through to ASSETS', async () => {
    const assets = createMockAssets();
    const res = await worker.fetch(new Request('https://scrappy.tozzi-test.de/'), {
      ASSETS: assets,
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBeNull();
    expect(await res.text()).toBe('<html>home</html>');
  });

  it('exposes a unique target for the app link to the AI privacy notice', () => {
    const policy = fs.readFileSync(path.join(__dirname, 'datenschutz.html'), 'utf8');
    for (const [, anchor] of policy.matchAll(/href="#([^"]+)"/g)) {
      expect(policy).toContain(`id="${anchor}"`);
    }
    expect(policy).toContain('{{LEGAL_NAME}}');
    expect(policy).toContain('{{LEGAL_EMAIL_ENCODED}}');
    expect(policy).toContain('kein eigenes Konto');
    expect(policy.match(/id="ki"/g)).toHaveLength(1);
    expect(policy).toContain('<h2 id="ki">5. KI-Assistent und Rezeptimport</h2>');
  });

  it('renders the legal templates and excludes address pages from search results', async () => {
    const websiteDir = __dirname;
    const realAssets = {
      fetch: jest.fn(async (request: Request) => {
        const assetPath = new URL(request.url).pathname.replace(/^\/+/, '');
        const html = fs.readFileSync(path.join(websiteDir, assetPath), 'utf8');
        return new Response(html, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      }),
    };

    for (const route of ['/impressum', '/datenschutz', '/agb', '/support']) {
      const res = await worker.fetch(new Request(`https://fam.example.workers.dev${route}`), {
        ASSETS: realAssets,
        LEGAL_NAME: 'Erika Beispiel',
        LEGAL_STREET: 'Beispielweg 7',
        LEGAL_POSTAL_CITY: '80331 München',
        LEGAL_EMAIL: 'hilfe@scrappy.tozzi-test.de',
        LEGAL_WEBSITE_URL: 'https://scrappy.tozzi-test.de',
      });

      expect(res.status).toBe(200);
      expect(res.headers.get('X-Robots-Tag')).toBe(route === '/support' ? null : 'noindex');
      const html = await res.text();
      expect(html).not.toContain('{{LEGAL_');
      expect(html).not.toContain('Max Mustermann');
      expect(html).not.toContain('scrappy-app.de');
      expect(html).toContain('hilfe@scrappy.tozzi-test.de');
    }
  });
});

describe('website worker staff and recipe access', () => {
  const config = {
    ASSETS: createMockAssets(),
    SUPABASE_URL: 'https://project.example.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'publishable-test-key',
    SUPABASE_SECRET_KEY: 'secret-test-key',
  };
  const accessToken = 'access-test-token';
  const request = (path: string) =>
    new Request(`https://scrappy.tozzi-test.de${path}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  const postRequest = (path: string, body: unknown) =>
    new Request(`https://scrappy.tozzi-test.de${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  const userResponse = (
    appMetadata: Record<string, unknown>,
    userMetadata: Record<string, unknown> = {},
  ) =>
    new Response(
      JSON.stringify({
        id: '60cfcff2-cb35-4d15-9fe5-d2ea0f739a9d',
        email: 'staff@example.org',
        app_metadata: appMetadata,
        user_metadata: userMetadata,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  const authSessionResponse = () =>
    new Response(
      JSON.stringify({
        access_token: 'fresh-access-token',
        refresh_token: 'fresh-refresh-token',
        expires_in: 3600,
        user: { id: '60cfcff2-cb35-4d15-9fe5-d2ea0f739a9d', email: 'staff@example.org' },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  const adminUserResponse = (id: string, email: string, appMetadata: Record<string, unknown>) =>
    new Response(JSON.stringify({ id, email, app_metadata: appMetadata }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  afterEach(() => jest.restoreAllMocks());

  it.each(['editor', 'reviewer', 'admin', 'disabled', null] as const)(
    'grants effective recipe-admin access to a platform admin with stored role %s',
    async (storedRole) => {
      const appMetadata = { platform_role: 'supa-admin', recipe_role: storedRole };
      const fetch = jest.spyOn(global, 'fetch').mockImplementation(async (input) => {
        const url = new URL(String(input));
        if (url.pathname === '/auth/v1/user') return userResponse(appMetadata);
        if (url.pathname === '/auth/v1/admin/users') {
          return new Response(
            JSON.stringify({
              users: [
                {
                  id: '60cfcff2-cb35-4d15-9fe5-d2ea0f739a9d',
                  email: 'staff@example.org',
                  app_metadata: appMetadata,
                },
              ],
            }),
            { status: 200 },
          );
        }
        if (url.pathname === '/rest/v1/recipe_editor_drafts') {
          return new Response('[]', { status: 200 });
        }
        throw new Error(`Unexpected request: ${url.pathname}`);
      });

      const session = await worker.fetch(request('/api/admin/auth/session'), config);
      const staffResponse = await worker.fetch(request('/api/admin/recipes/staff'), config);
      const recipeList = await worker.fetch(request('/api/admin/recipes'), config);

      expect(session.status).toBe(200);
      expect(await session.json()).toEqual({
        userId: '60cfcff2-cb35-4d15-9fe5-d2ea0f739a9d',
        platformRole: 'supa-admin',
        recipeRole: 'admin',
      });
      expect(staffResponse.status).toBe(200);
      expect(await staffResponse.json()).toEqual({
        staff: [
          {
            id: '60cfcff2-cb35-4d15-9fe5-d2ea0f739a9d',
            email: 'staff@example.org',
            role: 'admin',
            platformAdmin: true,
          },
        ],
      });
      expect(recipeList.status).toBe(200);
      const recipeListPayload = await recipeList.json();
      expect(recipeListPayload.pilot).toHaveLength(5);
      expect(recipeListPayload.recipes).toEqual([]);
      expect(fetch).toHaveBeenCalledTimes(5);
    },
  );

  it('keeps recipe access separate from platform usage access', async () => {
    const fetch = jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () => userResponse({ recipe_role: 'editor' }));

    const usageResponse = await worker.fetch(request('/api/admin/usage'), config);

    expect(usageResponse.status).toBe(403);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('checks role removal against the current user on every staff request', async () => {
    let appMetadata: Record<string, unknown> = { recipe_role: 'admin' };
    jest.spyOn(global, 'fetch').mockImplementation(async () => userResponse(appMetadata));

    const first = await worker.fetch(request('/api/admin/auth/session'), config);
    appMetadata = { recipe_role: null };
    const afterRemoval = await worker.fetch(request('/api/admin/auth/session'), config);

    expect(first.status).toBe(200);
    expect(afterRemoval.status).toBe(403);
    expect(await afterRemoval.json()).toEqual({ error: 'staff_access_required' });
  });

  it('revokes inherited recipe-admin access when the platform role disappears', async () => {
    let appMetadata: Record<string, unknown> = {
      platform_role: 'supa-admin',
      recipe_role: 'disabled',
    };
    jest.spyOn(global, 'fetch').mockImplementation(async () => userResponse(appMetadata));

    const first = await worker.fetch(request('/api/admin/auth/session'), config);
    appMetadata = { recipe_role: 'disabled' };
    const afterRemoval = await worker.fetch(request('/api/admin/auth/session'), config);

    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({
      userId: '60cfcff2-cb35-4d15-9fe5-d2ea0f739a9d',
      platformRole: 'supa-admin',
      recipeRole: 'admin',
    });
    expect(afterRemoval.status).toBe(403);
    expect(await afterRemoval.json()).toEqual({ error: 'staff_access_required' });
  });

  it('does not trust recipe roles stored in user metadata', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(userResponse({}, { recipe_role: 'admin' }));

    const response = await worker.fetch(request('/api/admin/auth/session'), config);

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'staff_access_required' });
  });

  it('allows recipe staff to sign in and refresh while preserving the role split', async () => {
    const fetch = jest.spyOn(global, 'fetch').mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
        return authSessionResponse();
      }
      if (
        url.pathname === '/auth/v1/token' &&
        url.searchParams.get('grant_type') === 'refresh_token'
      ) {
        return authSessionResponse();
      }
      if (url.pathname === '/auth/v1/user' && init?.method !== 'PUT') {
        return userResponse({ recipe_role: 'reviewer' });
      }
      throw new Error(`Unexpected request: ${url.pathname}`);
    });

    const signIn = await worker.fetch(
      postRequest('/api/admin/auth/login', {
        email: 'staff@example.org',
        password: 'a-private-test-password',
      }),
      config,
    );
    const refresh = await worker.fetch(
      postRequest('/api/admin/auth/refresh', {
        refresh_token: 'old-refresh-token',
      }),
      config,
    );

    expect(signIn.status).toBe(200);
    expect(refresh.status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it('allows a platform admin to sign in and refresh with a disabled stored recipe role', async () => {
    const fetch = jest.spyOn(global, 'fetch').mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname === '/auth/v1/token') return authSessionResponse();
      if (url.pathname === '/auth/v1/user') {
        return userResponse({ platform_role: 'supa-admin', recipe_role: 'disabled' });
      }
      throw new Error(`Unexpected request: ${url.pathname}`);
    });

    const signIn = await worker.fetch(
      postRequest('/api/admin/auth/login', {
        email: 'staff@example.org',
        password: 'a-private-test-password',
      }),
      config,
    );
    const refresh = await worker.fetch(
      postRequest('/api/admin/auth/refresh', {
        refresh_token: 'old-refresh-token',
      }),
      config,
    );

    expect(signIn.status).toBe(200);
    expect(refresh.status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it('limits logout to the website session', async () => {
    const fetch = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response(null, { status: 204 }));
    const response = await worker.fetch(postRequest('/api/admin/auth/logout', {}), config);
    expect(response.status).toBe(204);
    expect(new URL(String(fetch.mock.calls[0][0])).searchParams.get('scope')).toBe('local');
  });

  it.each(['editor', 'reviewer'])('blocks staff administration for %s', async (role) => {
    const fetch = jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () => userResponse({ recipe_role: role }));
    const staff = '/api/admin/recipes/staff';
    const change = new Request(request(staff + '/60cfcff2-cb35-4d15-9fe5-d2ea0f739a9d'), {
      method: 'PUT',
    });
    for (const action of [
      request(staff),
      postRequest(staff + '/invite', {}),
      change,
      request('/api/admin/usage'),
    ]) {
      expect((await worker.fetch(action, config)).status).toBe(403);
    }
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it('rejects login when the account has no staff role', async () => {
    const fetch = jest.spyOn(global, 'fetch').mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname === '/auth/v1/token') return authSessionResponse();
      if (url.pathname === '/auth/v1/user') return userResponse({});
      if (url.pathname === '/auth/v1/logout') return new Response(null, { status: 204 });
      throw new Error(`Unexpected request: ${url.pathname}`);
    });

    const response = await worker.fetch(
      postRequest('/api/admin/auth/login', {
        email: 'staff@example.org',
        password: 'a-private-test-password',
      }),
      config,
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'staff_access_required' });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('accepts an invite for an authorized recipe employee', async () => {
    const fetch = jest.spyOn(global, 'fetch').mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname === '/auth/v1/user' && init?.method !== 'PUT') {
        return userResponse({ recipe_role: 'editor' });
      }
      if (url.pathname === '/auth/v1/user' && init?.method === 'PUT') {
        return new Response('{"id":"60cfcff2-cb35-4d15-9fe5-d2ea0f739a9d"}', { status: 200 });
      }
      throw new Error(`Unexpected request: ${url.pathname}`);
    });

    const response = await worker.fetch(
      postRequest('/api/admin/auth/accept-invite', {
        password: 'a-new-private-test-password',
      }),
      config,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('lists recipe staff only and never returns unrelated accounts', async () => {
    const fetch = jest.spyOn(global, 'fetch').mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname === '/auth/v1/user') return userResponse({ recipe_role: 'admin' });
      if (url.pathname === '/auth/v1/admin/users') {
        return new Response(
          JSON.stringify({
            users: [
              {
                id: '60cfcff2-cb35-4d15-9fe5-d2ea0f739a9d',
                email: 'recipe@example.org',
                app_metadata: { recipe_role: 'editor' },
              },
              {
                id: '7cfa960b-9a18-4e56-9843-e3d9b715aa5d',
                email: 'household@example.org',
                app_metadata: {},
              },
              {
                id: '9e574367-3640-47a9-9279-1da5dbe2c0f1',
                email: 'platform@example.org',
                app_metadata: { platform_role: 'supa-admin', recipe_role: 'disabled' },
              },
            ],
          }),
          { status: 200 },
        );
      }
      throw new Error(`Unexpected request: ${url.pathname}`);
    });

    const response = await worker.fetch(request('/api/admin/recipes/staff'), config);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      staff: [
        {
          id: '9e574367-3640-47a9-9279-1da5dbe2c0f1',
          email: 'platform@example.org',
          role: 'admin',
          platformAdmin: true,
        },
        { id: '60cfcff2-cb35-4d15-9fe5-d2ea0f739a9d', email: 'recipe@example.org', role: 'editor' },
      ],
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('updates an existing recipe employee with a normalized ID and a sparse role payload', async () => {
    const id = 'c5b88df1-339e-4e68-9b28-32be322ab0a6';
    const fetch = jest.spyOn(global, 'fetch').mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname === '/auth/v1/user') return userResponse({ recipe_role: 'admin' });
      if (url.pathname === `/auth/v1/admin/users/${id}` && init?.method === undefined) {
        return adminUserResponse(id, 'editor@example.org', { recipe_role: 'editor' });
      }
      if (url.pathname === `/auth/v1/admin/users/${id}` && init?.method === 'PUT') {
        expect(JSON.parse(String(init.body))).toEqual({
          app_metadata: { recipe_role: 'reviewer' },
        });
        return adminUserResponse(id, 'editor@example.org', { recipe_role: 'reviewer' });
      }
      throw new Error(`Unexpected request: ${url.pathname}`);
    });

    const response = await worker.fetch(
      new Request(`https://scrappy.tozzi-test.de/api/admin/recipes/staff/${id.toUpperCase()}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: 'reviewer' }),
      }),
      config,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id, email: 'editor@example.org', role: 'reviewer' });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it.each(['editor', 'reviewer', null] as const)(
    'rejects platform-admin demotion to %s without changing either role',
    async (role) => {
      const id = '9e574367-3640-47a9-9279-1da5dbe2c0f1';
      const fetch = jest.spyOn(global, 'fetch').mockImplementation(async (input, init) => {
        const url = new URL(String(input));
        if (url.pathname === '/auth/v1/user') return userResponse({ recipe_role: 'admin' });
        if (url.pathname === `/auth/v1/admin/users/${id}` && init?.method === undefined) {
          return adminUserResponse(id, 'platform@example.org', {
            platform_role: 'supa-admin',
            recipe_role: 'disabled',
          });
        }
        throw new Error(`Unexpected request: ${url.pathname}`);
      });

      const response = await worker.fetch(
        new Request(`https://scrappy.tozzi-test.de/api/admin/recipes/staff/${id}`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ role }),
        }),
        config,
      );

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({
        error: 'platform_admin_recipe_role_cannot_be_lowered',
      });
      expect(fetch).toHaveBeenCalledTimes(2);
      expect(fetch.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(false);
    },
  );

  it('keeps platform-admin role assignment as an effective admin without writing metadata', async () => {
    const id = '9e574367-3640-47a9-9279-1da5dbe2c0f1';
    const fetch = jest.spyOn(global, 'fetch').mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname === '/auth/v1/user') return userResponse({ recipe_role: 'admin' });
      if (url.pathname === `/auth/v1/admin/users/${id}` && init?.method === undefined) {
        return adminUserResponse(id, 'platform@example.org', {
          platform_role: 'supa-admin',
          recipe_role: 'disabled',
        });
      }
      throw new Error(`Unexpected request: ${url.pathname}`);
    });

    const response = await worker.fetch(
      new Request(`https://scrappy.tozzi-test.de/api/admin/recipes/staff/${id}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: 'admin' }),
      }),
      config,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      id,
      email: 'platform@example.org',
      role: 'admin',
      platformAdmin: true,
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('retains disabled staff for reactivation without granting recipe access', async () => {
    const id = 'c5b88df1-339e-4e68-9b28-32be322ab0a6';
    const email = 'editor@example.org';
    const path = '/api/admin/recipes/staff';
    const change = (role: string | null) =>
      worker.fetch(
        new Request(`https://scrappy.tozzi-test.de${path}/${id}`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({ role }),
        }),
        config,
      );
    const fetch = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(userResponse({ recipe_role: 'admin' }))
      .mockResolvedValueOnce(adminUserResponse(id, email, { recipe_role: 'editor' }))
      .mockResolvedValueOnce(adminUserResponse(id, email, { recipe_role: 'disabled' }))
      .mockResolvedValueOnce(userResponse({ recipe_role: 'disabled' }))
      .mockResolvedValueOnce(userResponse({ recipe_role: 'admin' }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ users: [{ id, email, app_metadata: { recipe_role: 'disabled' } }] }),
        ),
      )
      .mockResolvedValueOnce(userResponse({ recipe_role: 'admin' }))
      .mockResolvedValueOnce(adminUserResponse(id, email, { recipe_role: 'disabled' }))
      .mockResolvedValueOnce(adminUserResponse(id, email, { recipe_role: 'reviewer' }));
    expect((await change(null)).status).toBe(200);
    expect(JSON.parse(String(fetch.mock.calls[2][1]?.body))).toEqual({
      app_metadata: { recipe_role: 'disabled' },
    });
    expect((await worker.fetch(request('/api/admin/recipes'), config)).status).toBe(403);
    expect(await (await worker.fetch(request(path), config)).json()).toEqual({
      staff: [{ id, email, role: null }],
    });
    expect((await change('reviewer')).status).toBe(200);
  });

  it('blocks changes to accounts outside recipe staff', async () => {
    const id = '7cfa960b-9a18-4e56-9843-e3d9b715aa5d';
    const fetch = jest.spyOn(global, 'fetch').mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname === '/auth/v1/user') return userResponse({ recipe_role: 'admin' });
      if (url.pathname === `/auth/v1/admin/users/${id}` && init?.method === undefined) {
        return adminUserResponse(id, 'household@example.org', {});
      }
      throw new Error(`Unexpected request: ${url.pathname}`);
    });

    const response = await worker.fetch(
      new Request(`https://scrappy.tozzi-test.de/api/admin/recipes/staff/${id}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: 'editor' }),
      }),
      config,
    );

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'recipe_staff_not_found' });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('prevents the last recipe administrator from removing their own role', async () => {
    const id = '60cfcff2-cb35-4d15-9fe5-d2ea0f739a9d';
    const fetch = jest.spyOn(global, 'fetch').mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname === '/auth/v1/user') return userResponse({ recipe_role: 'admin' });
      if (url.pathname === `/auth/v1/admin/users/${id}` && init?.method === undefined) {
        return adminUserResponse(id, 'admin@example.org', { recipe_role: 'admin' });
      }
      if (url.pathname === '/auth/v1/admin/users') {
        return new Response(
          JSON.stringify({
            users: [{ id, email: 'admin@example.org', app_metadata: { recipe_role: 'admin' } }],
          }),
          { status: 200 },
        );
      }
      throw new Error(`Unexpected request: ${url.pathname}`);
    });

    const response = await worker.fetch(
      new Request(`https://scrappy.tozzi-test.de/api/admin/recipes/staff/${id.toUpperCase()}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: null }),
      }),
      config,
    );

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'last_recipe_admin' });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('sends recipe invitations to the fixed admin route and assigns the selected role', async () => {
    const inviteId = 'c5b88df1-339e-4e68-9b28-32be322ab0a6';
    const fetch = jest.spyOn(global, 'fetch').mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname === '/auth/v1/user') return userResponse({ recipe_role: 'admin' });
      if (url.pathname === '/auth/v1/invite') {
        expect(url.searchParams.get('redirect_to')).toBe(
          'https://scrappy.tozzi-test.de/admin/rezepte/',
        );
        expect(JSON.parse(String(init?.body))).toEqual({ email: 'new-editor@example.org' });
        return adminUserResponse(inviteId, 'new-editor@example.org', {});
      }
      if (url.pathname === `/auth/v1/admin/users/${inviteId}` && init?.method === 'PUT') {
        expect(JSON.parse(String(init.body))).toEqual({ app_metadata: { recipe_role: 'editor' } });
        return adminUserResponse(inviteId, 'new-editor@example.org', { recipe_role: 'editor' });
      }
      throw new Error(`Unexpected request: ${url.pathname}`);
    });

    const response = await worker.fetch(
      postRequest('/api/admin/recipes/staff/invite', {
        email: 'new-editor@example.org',
        role: 'editor',
      }),
      config,
    );

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      id: inviteId,
      email: 'new-editor@example.org',
      role: 'editor',
    });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('does not assign a lower recipe role to an invited platform admin', async () => {
    const id = '9e574367-3640-47a9-9279-1da5dbe2c0f1';
    const fetch = jest.spyOn(global, 'fetch').mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname === '/auth/v1/user') return userResponse({ recipe_role: 'admin' });
      if (url.pathname === '/auth/v1/invite') {
        return adminUserResponse(id, 'platform@example.org', {
          platform_role: 'supa-admin',
          recipe_role: 'disabled',
        });
      }
      throw new Error(`Unexpected request: ${url.pathname}`);
    });

    const response = await worker.fetch(
      postRequest('/api/admin/recipes/staff/invite', {
        email: 'platform@example.org',
        role: 'editor',
      }),
      config,
    );

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: 'platform_admin_recipe_role_cannot_be_lowered',
      invitationSent: true,
      userId: id,
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
