import Purchases, {
  type PurchasesPackage,
  type PurchasesStoreProduct,
} from 'react-native-purchases';
import { buyPackage, packagesForEntitlement } from './revenuecat';

const mockInvoke = jest.fn();
jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: () => ({ functions: { invoke: mockInvoke } }),
}));

jest.mock('@/lib/config/env', () => ({ env: { revenueCatApiKeyIos: 'appl_example' } }));
jest.mock('react-native-purchases', () => ({
  __esModule: true,
  LOG_LEVEL: { DEBUG: 'DEBUG' },
  default: {
    configure: jest.fn(),
    setLogLevel: jest.fn(),
    setLogHandler: jest.fn(),
    getOfferings: jest.fn(),
    getProducts: jest.fn(),
    getStorefront: jest.fn(),
    purchasePackage: jest.fn(),
  },
}));

function product(identifier: string, price: number, currencyCode: string) {
  const priceString = new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: currencyCode,
  }).format(price);
  return { identifier, price, priceString, currencyCode } as PurchasesStoreProduct;
}

const monthly = {
  identifier: '$rc_monthly',
  presentedOfferingContext: { offeringIdentifier: 'plus' },
  product: product('fam_plus_monthly', 3.99, 'USD'),
} as PurchasesPackage;
const annual = {
  ...monthly,
  identifier: '$rc_annual',
  product: product('fam_plus_yearly', 39.99, 'USD'),
};
const euroMonth = product('fam_plus_monthly', 4.99, 'EUR');
const euroYear = product('fam_plus_yearly', 44.99, 'EUR');

beforeEach(() => {
  jest.clearAllMocks();
  mockInvoke.mockReset();
  jest.mocked(Purchases.getOfferings).mockResolvedValue({
    all: { plus: { availablePackages: [monthly, annual] } },
  } as unknown as Awaited<ReturnType<typeof Purchases.getOfferings>>);
  jest.mocked(Purchases.getStorefront).mockResolvedValue({ countryCode: 'DEU' });
  jest.mocked(Purchases.getProducts).mockResolvedValue([euroYear, euroMonth]);
});

it('matches current StoreKit prices by product ID and keeps the offering context', async () => {
  expect(await packagesForEntitlement('Plus')).toEqual([
    { ...monthly, product: euroMonth },
    { ...annual, product: euroYear },
  ]);
  expect(monthly.product.currencyCode).toBe('USD');
  expect(mockInvoke).not.toHaveBeenCalled();
});

it('withholds old dollar prices and missing products in the German store', async () => {
  jest.mocked(Purchases.getProducts).mockResolvedValue([monthly.product]);
  expect(await packagesForEntitlement('Plus')).toEqual([]);
});

it('keeps checkout closed while the Apple storefront is unknown', async () => {
  jest.mocked(Purchases.getStorefront).mockResolvedValue(null);
  expect(await packagesForEntitlement('Plus')).toEqual([]);
  await expect(buyPackage(monthly)).resolves.toEqual({ kind: 'priceChanged' });
  expect(Purchases.purchasePackage).not.toHaveBeenCalled();
});

it('blocks checkout and prices in a US storefront regardless of language', async () => {
  jest.mocked(Purchases.getStorefront).mockResolvedValue({ countryCode: 'USA' });
  expect(await packagesForEntitlement('Plus')).toEqual([]);
  await expect(buyPackage(monthly)).resolves.toEqual({ kind: 'priceChanged' });
  expect(Purchases.purchasePackage).not.toHaveBeenCalled();
});

const prices = [
  { identifier: 'fam_plus_yearly', currency: 'EUR', cents: 4499 },
  { identifier: 'fam_plus_monthly', currency: 'EUR', cents: 499 },
];

it('matches only German Apple prices by SKU, ignoring manually stored amounts', async () => {
  jest.mocked(Purchases.getOfferings).mockResolvedValue({
    all: {
      plus: {
        metadata: { ios_de_eur: { verified_at: '2020-01-01', fam_plus_monthly: 123 } },
        availablePackages: [monthly, annual],
      },
    },
  } as unknown as Awaited<ReturnType<typeof Purchases.getOfferings>>);
  jest.mocked(Purchases.getProducts).mockResolvedValue([monthly.product, annual.product]);
  mockInvoke
    .mockResolvedValueOnce({ data: { prices } })
    .mockResolvedValueOnce({ data: { prices: [prices[1]] } });
  const [month, year] = await packagesForEntitlement('Plus');
  expect(month.product).toEqual(euroMonth);
  expect(year.product).toEqual(euroYear);
  expect(mockInvoke).toHaveBeenCalledWith('revenuecat-prices', {
    body: { products: ['fam_plus_monthly', 'fam_plus_yearly'], checkout: false },
  });
  jest
    .mocked(Purchases.purchasePackage)
    .mockResolvedValue({ customerInfo: {} } as Awaited<
      ReturnType<typeof Purchases.purchasePackage>
    >);
  await expect(buyPackage(month)).resolves.toMatchObject({ kind: 'purchased' });
  expect(mockInvoke).toHaveBeenLastCalledWith('revenuecat-prices', {
    body: { products: ['fam_plus_monthly'], checkout: true },
  });
  expect(Purchases.purchasePackage).toHaveBeenCalledWith(month);
});

it('blocks checkout if the live price changed or is unavailable', async () => {
  jest.mocked(Purchases.getProducts).mockResolvedValue([monthly.product]);
  mockInvoke
    .mockResolvedValueOnce({ data: { prices: [prices[1]] } })
    .mockResolvedValueOnce({ data: { prices: [{ ...prices[1], cents: 599 }] } })
    .mockRejectedValueOnce(new Error('offline'));
  const [month] = await packagesForEntitlement('Plus');
  await expect(buyPackage(month)).resolves.toEqual({ kind: 'priceChanged' });
  await expect(buyPackage(month)).resolves.toEqual({ kind: 'priceChanged' });
  expect(Purchases.purchasePackage).not.toHaveBeenCalled();
});

it('keeps a native EUR plan when the server cannot verify its sibling', async () => {
  jest.mocked(Purchases.getProducts).mockResolvedValue([monthly.product, euroYear]);
  mockInvoke.mockResolvedValue({ error: { message: 'unavailable' } });
  expect(await packagesForEntitlement('Plus')).toEqual([{ ...annual, product: euroYear }]);
});

it.each([
  [{ ...prices[1], currency: 'USD' }],
  [{ ...prices[1], cents: 0 }],
  [{ ...prices[1], cents: 499.5 }],
  [prices[0]],
  [prices[1], prices[1]],
])('rejects invalid or ambiguous price data %j', async (...items) => {
  jest.mocked(Purchases.getProducts).mockResolvedValue([monthly.product]);
  mockInvoke.mockResolvedValue({ data: { prices: items } });
  expect(await packagesForEntitlement('Plus')).toEqual([]);
});

it('discards a response when the Apple storefront changes during the lookup', async () => {
  jest
    .mocked(Purchases.getStorefront)
    .mockResolvedValueOnce({ countryCode: 'DEU' })
    .mockResolvedValueOnce({ countryCode: 'USA' });
  jest.mocked(Purchases.getProducts).mockResolvedValue([monthly.product]);
  mockInvoke.mockResolvedValue({ data: { prices: [prices[1]] } });
  expect(await packagesForEntitlement('Plus')).toEqual([]);
});

it('does not open checkout if a previously displayed price changed', async () => {
  await packagesForEntitlement('Plus');
  await expect(buyPackage(monthly)).resolves.toEqual({ kind: 'priceChanged' });
  expect(Purchases.purchasePackage).not.toHaveBeenCalled();
});

it('checks out with the original package context if the price is unchanged', async () => {
  const [pkg] = await packagesForEntitlement('Plus');
  jest
    .mocked(Purchases.purchasePackage)
    .mockResolvedValue({ customerInfo: {} } as Awaited<
      ReturnType<typeof Purchases.purchasePackage>
    >);
  await expect(buyPackage(pkg)).resolves.toMatchObject({ kind: 'purchased' });
  expect(Purchases.purchasePackage).toHaveBeenCalledWith({ ...monthly, product: euroMonth });
});
