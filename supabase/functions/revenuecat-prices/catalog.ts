import { z } from 'npm:zod@4.6.7';

const PROJECT = 'projca17095c';

// RevenueCat lists separate Apple and Test Store products with identical store identifiers.
const PRODUCTS = {
  fam_plus_monthly: 'proda87c37411f',
  fam_plus_yearly: 'prod6980b20f04',
  fam_ai_monthly: 'prod1cfcac7f4a',
  fam_ai_yearly: 'prodd4781f452e',
} as const;

const sku = z.enum(Object.keys(PRODUCTS) as (keyof typeof PRODUCTS)[]);

export const requestSchema = z.object({
  products: z.array(sku).min(1).max(2),
  checkout: z.boolean(),
}).strict();

const appleProduct = z.object({
  project_id: z.literal(PROJECT),
  product_id: z.string(),
  store: z.literal('app_store'),
  store_fetched_at: z.iso.datetime({ offset: true }),
  store_status: z.object({
    status: z.enum(['ok', 'needs_action', 'action_in_progress']),
    read_error_reason: z.null().optional(),
    raw_store_status: z.string(),
  }),
  common: z.object({
    product_type: z.literal('subscription'),
    duration: z.enum(['ONE_MONTH', 'ONE_YEAR']),
    availability: z.object({ territories: z.object({ DE: z.literal(true) }) }),
    pricing: z.object({
      territory_prices: z.object({
        DE: z.object({ currency: z.literal('EUR'), amount_micros: z.int().positive() }),
      }),
    }),
  }),
  store_state: z.object({
    scheduled_territory_prices: z.object({ DE: z.unknown().optional() }).nullish(),
  }),
});

export type PriceRequest = z.infer<typeof requestSchema>;
type ReadProduct = (
  args: { project_id: string; product_id: string; refresh: boolean },
) => Promise<unknown>;

function fresh(timestamp: string) {
  const age = Date.now() - Date.parse(timestamp);
  return age >= -60000 && age < 300000;
}

export async function readPrices(request: PriceRequest, read: ReadProduct) {
  const prices = await Promise.all([...new Set(request.products)].map(async (identifier) => {
    const product_id = PRODUCTS[identifier];
    const get = async (refresh: boolean) => {
      const state = appleProduct.parse(await read({ project_id: PROJECT, product_id, refresh }));
      const duration = identifier.endsWith('_monthly') ? 'ONE_MONTH' : 'ONE_YEAR';
      const status = state.store_status;
      const readyToSubmit = status.status === 'needs_action' &&
        status.raw_store_status === 'READY_TO_SUBMIT';
      const inReview = status.status === 'action_in_progress' &&
        (status.raw_store_status === 'WAITING_FOR_REVIEW' ||
          status.raw_store_status === 'IN_REVIEW');
      if (
        state.product_id !== product_id || state.common.duration !== duration ||
        !(status.status === 'ok' || readyToSubmit || inReview)
      ) {
        throw new Error('unexpected_product');
      }
      return state;
    };
    let state = request.checkout ? null : await get(false).catch(() => null);
    if (
      !state || !fresh(state.store_fetched_at) || state.store_state.scheduled_territory_prices?.DE
    ) {
      state = await get(true);
    }
    if (!fresh(state.store_fetched_at)) throw new Error('stale_product');
    const price = state.common.pricing.territory_prices.DE;
    if (price.amount_micros % 10000 !== 0) throw new Error('invalid_precision');
    return { identifier, currency: price.currency, cents: price.amount_micros / 10000 };
  }));
  return { prices };
}
