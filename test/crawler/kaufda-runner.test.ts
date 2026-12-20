import { createPublisher, scanAndPublishLocation } from '../../scripts/scrapers/run-kaufda';
import type { ScrapedBrochure, ScrapeOptions } from '../../scripts/scrapers/kaufda';

const location = {
  zipCode: '22043',
  city: 'Hamburg',
  latitude: 53.5683271,
  longitude: 10.100758599999999,
};

function brochure(
  publisherId: string,
  publisherName: string,
  contentId: string,
): ScrapedBrochure {
  return {
    id: `kaufda:22043:kaufda:${publisherId}:${contentId}`,
    content_id: contentId,
    source_zip_code: '22043',
    store_id: `kaufda:${publisherId}`,
    store_name: publisherName,
    sector_ids: publisherId === 'retailer-1' ? ['DE-22'] : ['DE-20'],
    title: `${publisherName} - Aktuelle Angebote`,
    valid_from: '2026-10-26T00:00:00.000Z',
    valid_until: '2026-10-30T23:59:59.000Z',
    source_url: 'https://www.kaufda.de/',
    cover_image_url: 'https://content-media.bonial.biz/page-1.jpg',
    page_count: 1,
    pages: [
      {
        page_number: 1,
        image_url: 'https://content-media.bonial.biz/page-1.jpg',
        hotspots: [],
      },
    ],
    available_zip_codes: ['22043'],
  };
}

const allCategoryBrochures = [
  brochure('retailer-1', 'ALDI Nord', 'content-1'),
  brochure('retailer-2', 'MediaMarkt Saturn', 'content-2'),
];

describe('KaufDA runner publication boundary', () => {
  it('calls the Supabase RPC endpoint with service-role authentication', async () => {
    const requests: Array<{ url: RequestInfo | URL; init?: RequestInit }> = [];
    const fetcher: typeof fetch = async (url, init) => {
      requests.push({ url, init });
      return new Response(null, { status: 204 });
    };
    const publisher = createPublisher('https://project.example', 'service-role-test-key', fetcher);

    await expect(
      publisher.rpc('replace_brochure_zip', {
        p_zip_code: '22043',
        p_records: [],
      }),
    ).resolves.toEqual({ error: null });

    expect(requests).toHaveLength(1);
    expect(requests[0]?.url).toEqual(
      new URL('https://project.example/rest/v1/rpc/replace_brochure_zip'),
    );
    expect(requests[0]?.init).toMatchObject({
      method: 'POST',
      headers: {
        apikey: 'service-role-test-key',
        Authorization: 'Bearer service-role-test-key',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_zip_code: '22043', p_records: [] }),
    });
  });

  it('returns Supabase RPC errors to the caller', async () => {
    const fetcher = jest.fn(async () => new Response('database unavailable', { status: 503 }));
    const publisher = createPublisher('https://project.example', 'service-role-test-key', fetcher);

    await expect(
      publisher.rpc('record_brochure_zip_scan_failure', {
        p_zip_code: '22043',
        p_error: 'upstream request failed',
      }),
    ).resolves.toMatchObject({
      error: new Error(
        'Supabase RPC record_brochure_zip_scan_failure failed with HTTP 503: database unavailable',
      ),
    });
  });

  it('publishes all category results together for one ZIP', async () => {
    const publish = jest.fn(async () => undefined);
    const scrape = jest.fn(async (_options: ScrapeOptions) => allCategoryBrochures);

    await expect(
      scanAndPublishLocation(location, { scrape, publish, dryRun: false }),
    ).resolves.toMatchObject({
      brochureCount: 2,
      pageCount: 2,
      hotspotCount: 0,
      stores: [
        expect.objectContaining({ storeName: 'ALDI Nord', brochureCount: 1 }),
        expect.objectContaining({ storeName: 'MediaMarkt Saturn', brochureCount: 1 }),
      ],
    });

    expect(scrape).toHaveBeenCalledTimes(1);
    expect(scrape).toHaveBeenCalledWith(location);
    expect(publish).toHaveBeenCalledTimes(1);
    expect(publish).toHaveBeenCalledWith(
      '22043',
      expect.arrayContaining([
        expect.objectContaining({
          id: 'kaufda:22043:kaufda:retailer-1:content-1',
          source_content_id: 'content-1',
          source_zip_code: '22043',
          store_id: 'kaufda:retailer-1',
          store_name: 'ALDI Nord',
          sector_ids: ['DE-22'],
          cover_image: 'https://content-media.bonial.biz/page-1.jpg',
        }),
        expect.objectContaining({
          id: 'kaufda:22043:kaufda:retailer-2:content-2',
          store_id: 'kaufda:retailer-2',
          store_name: 'MediaMarkt Saturn',
        }),
      ]),
    );
  });

  it('does not publish a ZIP when any shelf or viewer response is incomplete', async () => {
    const publish = jest.fn(async () => undefined);
    const scrape = jest.fn(async () => {
      throw new Error('MediaMarkt Saturn viewer response incomplete');
    });

    await expect(
      scanAndPublishLocation(location, { scrape, publish, dryRun: false }),
    ).rejects.toThrow('PLZ 22043: MediaMarkt Saturn viewer response incomplete');
    expect(publish).not.toHaveBeenCalled();
  });

  it('does not publish when run in dry-run mode', async () => {
    const publish = jest.fn(async () => undefined);
    const scrape = jest.fn(async () => allCategoryBrochures);

    const result = await scanAndPublishLocation(location, { scrape, publish, dryRun: true });

    expect(result.brochureCount).toBe(2);
    expect(publish).not.toHaveBeenCalled();
  });
});
