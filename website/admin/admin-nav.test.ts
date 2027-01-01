/** @jest-environment jsdom */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { URLSearchParams } from 'node:url';
import { runInNewContext } from 'node:vm';

const superAdmin = { userId: 'platform', recipeRole: 'admin', platformRole: 'supa-admin' };
const editor = { userId: 'editor', recipeRole: 'editor', platformRole: null };

async function openPage(
  path: string,
  session: { userId: string; recipeRole: string; platformRole: string | null },
) {
  const page = join(__dirname, path);
  document.body.innerHTML = readFileSync(join(page, 'index.html'), 'utf8');
  const staff = [
    { id: 'platform', role: 'admin', platformAdmin: true, email: 'leitung@example.invalid' },
    { id: 'editor', role: 'editor', email: 'redaktion@example.invalid' },
  ];

  const location = {
    pathname: path ? '/admin/' + path + '/' : '/admin/',
    replace: jest.fn(),
    assign: jest.fn(),
    search: '',
  };
  const get = jest.fn(async (route: string) => {
    if (route.endsWith('/session')) return session;
    if (route.endsWith('/staff')) return { staff };
    if (route.startsWith('/api/admin/usage?')) return { month: '2027-01', users: [], totals: {} };
    throw new Error('Andere Seite angefragt');
  });
  const auth = {
    readSession: () => ({}),
    getGeneration: () => 1,
    consumeInviteRedirect: () => ({ recognized: false }),
    authenticatedGet: get,
  };
  const open = jest.fn();
  const scope = {
    document,
    URLSearchParams,
    window: {
      location,
      ScrappyAdminAuth: auth,
      ScrappyRecipeEditor: { open },
      addEventListener: jest.fn(),
      history: { replaceState: jest.fn() },
    },
  };
  runInNewContext(readFileSync(join(__dirname, 'admin-nav.js'), 'utf8'), scope);
  const script =
    path === 'rezepte' ? 'recipes.js' : path === 'mitarbeiter' ? 'staff.js' : 'admin.js';
  runInNewContext(readFileSync(join(page, script), 'utf8'), scope);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const links = [...document.querySelectorAll<HTMLAnchorElement>('nav a:not([hidden])')].map(
    (a) => a.pathname,
  );
  return { get, open, location, links };
}

it.each(['', 'rezepte', 'mitarbeiter'])(
  'zeigt drei verschiedene Ziele und markiert die aktuelle Seite %s',
  async (path) => {
    const { links, location } = await openPage(path, superAdmin);
    expect(links).toEqual(['/admin/rezepte/', '/admin/mitarbeiter/', '/admin/']);
    expect(document.querySelectorAll('nav a[aria-current]')).toHaveLength(1);
    expect(document.querySelector('nav a[aria-current]')?.getAttribute('href')).toBe(
      location.pathname,
    );
    expect(
      document.querySelectorAll('#staff-panel, #recipe-list-panel, #usage-panel'),
    ).toHaveLength(1);
  },
);

it('lädt in der Redaktion ausschließlich den Editor und zeigt nur erlaubte Ziele', async () => {
  for (const session of [superAdmin, editor, { ...editor, recipeRole: 'admin' }]) {
    const { open, get, links } = await openPage('rezepte', session);
    expect(open).toHaveBeenCalledWith(session);
    expect(get).toHaveBeenCalledTimes(1);
    expect(links.includes('/admin/')).toBe(session === superAdmin);
    expect(links.includes('/admin/mitarbeiter/')).toBe(session.recipeRole === 'admin');
  }
});

it('leitet Redakteure vor dem Laden der Mitarbeiterliste um', async () => {
  const { location, get } = await openPage('mitarbeiter', editor);
  expect(location.replace).toHaveBeenCalledWith('/admin/rezepte/');
  expect(get).toHaveBeenCalledTimes(1);
  expect(document.getElementById('staff-panel')?.hidden).toBe(true);
});

it('zeigt Super-Admins mit festen Rechten und reguläre Mitarbeiter mit Rollenauswahl', async () => {
  const { open } = await openPage('mitarbeiter', superAdmin);
  expect(open).not.toHaveBeenCalled();
  expect(document.querySelectorAll('.staff-row')).toHaveLength(2);
  const [admin, editor] = document.querySelectorAll('.staff-row');
  expect(admin.textContent).toContain('Super-Admin');
  expect(admin.querySelector('select, button')).toBeNull();
  expect(editor.querySelector('select')?.value).toBe('editor');
  expect(editor.querySelector('button')?.disabled).toBe(false);
});
