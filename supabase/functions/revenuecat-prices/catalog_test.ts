import { assertEquals, assertRejects } from 'jsr:@std/assert@1';
import { type PriceRequest, readPrices, requestSchema } from './catalog.ts';

const request: PriceRequest = { products: ['fam_plus_monthly'], checkout: false };

function state() {
  return {
    project_id: 'projca17095c',
    product_id: 'proda87c37411f',
    store: 'app_store',
    store_fetched_at: new Date().toISOString(),
    store_status: {
      status: 'needs_action',
      raw_store_status: 'READY_TO_SUBMIT',
      read_error_reason: null,
    },
    common: {
      product_type: 'subscription',
      duration: 'ONE_MONTH',
      availability: { territories: { DE: true } },
      pricing: { territory_prices: { DE: { amount_micros: 4990000, currency: 'EUR' } } },
    },
    store_state: { review_information: { notes: 'private' } },
  };
}

Deno.test('accepts only known app products and fixed request fields', () => {
  for (
    const body of [
      { products: [], checkout: true },
      { products: ['unknown'], checkout: false },
      { ...request, project_id: 'other' },
      { ...request, products: ['fam_ai_monthly', 'fam_plus_yearly', 'fam_plus_monthly'] },
      { ...request, checkout: 'true' },
    ]
  ) assertEquals(requestSchema.safeParse(body).success, false);
  assertEquals(requestSchema.parse(request), request);
});

Deno.test('uses Apple product IDs and returns only current amounts in cents', async () => {
  const expected = {
    fam_plus_monthly: ['proda87c37411f', 'ONE_MONTH', 499],
    fam_plus_yearly: ['prod6980b20f04', 'ONE_YEAR', 4499],
    fam_ai_monthly: ['prod1cfcac7f4a', 'ONE_MONTH', 899],
    fam_ai_yearly: ['prodd4781f452e', 'ONE_YEAR', 7499],
  } as const;
  for (const [identifier, [id, duration, cents]] of Object.entries(expected)) {
    const body = requestSchema.parse({ products: [identifier], checkout: true });
    const result = await readPrices(body, (args) => {
      assertEquals(args, { project_id: 'projca17095c', product_id: id, refresh: true });
      const live = state();
      live.product_id = id;
      live.common.duration = duration;
      live.common.pricing.territory_prices.DE.amount_micros = cents * 10000;
      return Promise.resolve(live);
    });
    assertEquals(result, { prices: [{ identifier: body.products[0], currency: 'EUR', cents }] });
  }
});

Deno.test('keeps German prices available for display and checkout during Apple review', async () => {
  for (const raw_store_status of ['WAITING_FOR_REVIEW', 'IN_REVIEW']) {
    for (const checkout of [false, true]) {
      const live = state();
      live.store_status.raw_store_status = raw_store_status;
      live.store_status.status = 'action_in_progress';
      const result = await readPrices({ ...request, checkout }, ({ refresh }) => {
        assertEquals(refresh, checkout);
        return Promise.resolve(live);
      });
      assertEquals(result.prices, [{
        identifier: 'fam_plus_monthly',
        currency: 'EUR',
        cents: 499,
      }]);
    }
  }
});

Deno.test('review status never substitutes for a successful store read', async () => {
  const live = state();
  for (
    const status of [
      { status: 'action_in_progress', raw_store_status: 'REJECTED' },
      {
        status: 'action_in_progress',
        raw_store_status: 'WAITING_FOR_REVIEW',
        read_error_reason: 'timeout',
      },
      { status: 'error', raw_store_status: 'WAITING_FOR_REVIEW' },
    ]
  ) {
    await assertRejects(() =>
      readPrices(request, () => Promise.resolve({ ...live, store_status: status }))
    );
  }
});

Deno.test('refreshes old or scheduled prices and never uses pending amounts', async () => {
  for (
    const old of [
      { ...state(), store_fetched_at: '2020-01-01T00:00:00Z' },
      {
        ...state(),
        store_state: { scheduled_territory_prices: { DE: { amount_micros: 9990000 } } },
      },
    ]
  ) {
    const calls: boolean[] = [];
    const result = await readPrices(request, ({ refresh }) => {
      calls.push(refresh);
      const live = state();
      live.common.pricing.territory_prices.DE.amount_micros = 5990000;
      return Promise.resolve(refresh ? live : old);
    });
    assertEquals(calls, [false, true]);
    assertEquals(result.prices[0].cents, 599);
  }
});

Deno.test('does not refresh recent data for display, always refreshes for checkout', async () => {
  const calls: boolean[] = [];
  for (const checkout of [false, true]) {
    await readPrices({ ...request, checkout }, ({ refresh }) => {
      calls.push(refresh);
      return Promise.resolve(state());
    });
  }
  assertEquals(calls, [false, true]);
});

Deno.test('blocks unrelated, stale, unavailable and mispriced products', async () => {
  const s = state();
  for (
    const data of [
      { ...s, store: 'test_store' },
      { ...s, product_id: 'prod8d122d6184' },
      { ...s, project_id: 'other' },
      { ...s, store_fetched_at: '2020-01-01T00:00:00Z' },
      { ...s, store_status: { ...s.store_status, raw_store_status: 'REMOVED_FROM_SALE' } },
      { ...s, common: { ...s.common, duration: 'ONE_YEAR' } },
      { ...s, common: { ...s.common, availability: { territories: { DE: false } } } },
      ...[{ currency: 'USD', amount_micros: 4990000 }, { currency: 'EUR', amount_micros: 1 }, {
        currency: 'EUR',
        amount_micros: 0,
      }].map((DE) => ({ ...s, common: { ...s.common, pricing: { territory_prices: { DE } } } })),
    ]
  ) await assertRejects(() => readPrices(request, () => Promise.resolve(data)));
});
