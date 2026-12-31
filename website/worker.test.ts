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
    const withVat = await worker.fetch(new Request('https://scrappy.tozzi-test.de/impressum.html'), {
      ASSETS: createMockAssets(),
      LEGAL_NAME: 'Ada Lovelace',
      LEGAL_STREET: 'Hauptstraße 12',
      LEGAL_POSTAL_CITY: '10115 Berlin',
      LEGAL_EMAIL: 'kontakt@example.org',
      LEGAL_VAT_ID: 'DE123456789',
    });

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
