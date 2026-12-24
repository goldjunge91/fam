import { Client } from 'npm:@modelcontextprotocol/sdk@1.32.3/client/index.js';
import { StreamableHTTPClientTransport } from 'npm:@modelcontextprotocol/sdk@1.32.3/client/streamableHttp.js';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { requireEnv } from '../_shared/env.ts';
import { json } from '../_shared/http.ts';
import { type PriceRequest, readPrices, requestSchema } from './catalog.ts';

const auth = createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_ANON_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
}).auth;

async function loadPrices(key: string, request: PriceRequest) {
  const transport = new StreamableHTTPClientTransport(new URL('https://mcp.revenuecat.ai/mcp'), {
    requestInit: { headers: { Authorization: 'Bearer ' + key }, redirect: 'error' },
  });
  const client = new Client({ name: 'scrappy-prices', version: '1.0' });
  const signal = AbortSignal.timeout(15000);
  try {
    await client.connect(transport, { signal });
    return await readPrices(request, async (args) => {
      const result = await client.callTool(
        { name: 'get-product-store-state', arguments: args },
        undefined,
        { signal },
      );
      if (result.isError) throw new Error('store_read_failed');
      if (result.structuredContent) return result.structuredContent;
      const part = result.content[0];
      if (part?.type !== 'text') throw new Error('missing_product');
      return JSON.parse(part.text);
    });
  } finally {
    if (transport.sessionId) await transport.terminateSession().catch(() => {});
    await client.close();
  }
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token || !(await auth.getUser(token)).data.user) return json({ error: 'unauthorized' }, 401);
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: 'invalid_request' }, 400);
  const key = Deno.env.get('REVENUECAT_PRICES_V2_KEY');
  if (!key) return json({ error: 'prices_not_configured' }, 503);
  try {
    return json(await loadPrices(key, parsed.data));
  } catch {
    return json({ error: 'prices_unavailable' }, 503);
  }
});
