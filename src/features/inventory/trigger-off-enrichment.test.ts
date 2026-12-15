import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';
import { triggerOffEnrichment } from './trigger-off-enrichment';

const mockInvoke = jest.fn().mockResolvedValue({ data: null, error: null });
const mockGetSupabase = jest.fn(
  () => ({ functions: { invoke: mockInvoke } }) as unknown as TypedSupabaseClient,
);

describe('triggerOffEnrichment', () => {
  beforeEach(() => {
    mockInvoke.mockClear();
    mockGetSupabase.mockClear();
  });

  it('ruft enrich-off-product ausschließlich mit der EAN auf', () => {
    triggerOffEnrichment('4008400401027', mockGetSupabase);

    expect(mockInvoke).toHaveBeenCalledWith('enrich-off-product', {
      body: { ean: '4008400401027' },
    });
  });

  it('wirft nie, selbst wenn der Aufruf fehlschlägt (fire-and-forget)', async () => {
    mockInvoke.mockRejectedValueOnce(new Error('offline'));

    expect(() => triggerOffEnrichment('4008400401027', mockGetSupabase)).not.toThrow();
    // Der Catch-Handler wird synchron an die abgelehnte Promise angehaengt.
    await Promise.resolve();
  });

  it('wirft nie, wenn getSupabase() selbst synchron wirft (z.B. fehlende Env-Variable)', () => {
    mockGetSupabase.mockImplementationOnce(() => {
      throw new Error('MissingEnvError: EXPO_PUBLIC_SUPABASE_URL fehlt');
    });

    expect(() => triggerOffEnrichment('4008400401027', mockGetSupabase)).not.toThrow();
  });
});
