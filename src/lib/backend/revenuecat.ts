import {
  ENTITLEMENT_VERIFICATION_MODE,
  VERIFICATION_RESULT,
} from '@revenuecat/purchases-typescript-internal';
import { Platform } from 'react-native';
import Purchases, {
  type CustomerInfo,
  LOG_LEVEL,
  type PurchasesError,
  type PurchasesOffering,
  type PurchasesPackage,
} from 'react-native-purchases';
import { z } from 'zod';

import { getSupabase } from '@/lib/backend/supabase/remote-client';
import { env } from '@/lib/config/env';
import { debugInfo, debugWarn } from '../observability/debug-log';

export { ENTITLEMENT_VERIFICATION_MODE, VERIFICATION_RESULT };

export const ENTITLEMENT_IDS = {
  PLUS: 'Plus',
  AI: 'AI',
} as const;

export type EntitlementId = (typeof ENTITLEMENT_IDS)[keyof typeof ENTITLEMENT_IDS];

export const OFFERING_IDS = {
  PLUS: 'plus',
  AI: 'ai',
} as const;

export const PACKAGE_IDS = {
  MONTHLY: '$rc_monthly',
  ANNUAL: '$rc_annual',
} as const;

const OFFERING_ID_BY_ENTITLEMENT = {
  [ENTITLEMENT_IDS.PLUS]: OFFERING_IDS.PLUS,
  [ENTITLEMENT_IDS.AI]: OFFERING_IDS.AI,
} as const satisfies Record<EntitlementId, (typeof OFFERING_IDS)[keyof typeof OFFERING_IDS]>;

type RevenueCatPlatform = 'ios' | 'android';

const PRODUCTION_KEY_PREFIX: Record<RevenueCatPlatform, string> = {
  ios: 'appl_',
  android: 'goog_',
};

type SelectRevenueCatApiKeyOptions = {
  isDev: boolean;
  platform: string;
  testStoreApiKey: string | undefined;
  iosApiKey: string | undefined;
  androidApiKey: string | undefined;
};

/**
 * Waehlt den RevenueCat-API-Key fuer die aktuelle Plattform aus. In der
 * Entwicklung hat der Test-Store-Key Vorrang. Im Release-Build wird der
 * plattformspezifische Store-Key verlangt und die Auswahl faellt geschlossen
 * aus (liefert `undefined`), wenn dessen Praefix nicht zur Plattform passt --
 * etwa ein versehentlich verbliebener `test_`-Key oder der Key der jeweils
 * anderen Plattform in einem TestFlight-/Store-Build.
 */
export function selectRevenueCatApiKey({
  isDev,
  platform,
  testStoreApiKey,
  iosApiKey,
  androidApiKey,
}: SelectRevenueCatApiKeyOptions): string | undefined {
  if (isDev && testStoreApiKey) return testStoreApiKey;

  const candidate =
    platform === 'ios' ? iosApiKey : platform === 'android' ? androidApiKey : undefined;
  const expectedPrefix = PRODUCTION_KEY_PREFIX[platform as RevenueCatPlatform];
  if (!candidate || !expectedPrefix || !candidate.startsWith(expectedPrefix)) return undefined;

  return candidate;
}

let configured = false;
let usesAppStore = false;
let initializationAttempted = false;

export function initPurchases(): void {
  if (configured || initializationAttempted) return;
  initializationAttempted = true;

  const apiKey = selectRevenueCatApiKey({
    isDev: __DEV__,
    platform: Platform.OS,
    testStoreApiKey: env.revenueCatTestStoreApiKey,
    iosApiKey: env.revenueCatApiKeyIos,
    androidApiKey: env.revenueCatApiKeyAndroid,
  });

  if (!apiKey) {
    debugWarn(
      '[Purchases] Kein RevenueCat-API-Key gesetzt (EXPO_PUBLIC_REVENUECAT_TEST_STORE_API_KEY ' +
        'fuer die Entwicklung, sonst EXPO_PUBLIC_REVENUECAT_IOS_API_KEY / _ANDROID_API_KEY). ' +
        'Kaeufe bleiben deaktiviert; EXPO_PUBLIC_FORCE_PREMIUM=true schaltet Premium-Funktionen ' +
        'trotzdem zum Testen frei.',
    );
    return;
  }

  if (__DEV__) {
    Purchases.setLogLevel(LOG_LEVEL.DEBUG);

    // SDK-Warnungen über den Dev-Logger ausgeben, damit LogBox keine Vollbildwarnung zeigt.
    Purchases.setLogHandler((_level, message) => {
      if (message.includes('unknown workflow trigger type')) return;
      debugInfo(`[RevenueCat] ${message}`);
    });
  }

  Purchases.configure({
    apiKey,
    entitlementVerificationMode: ENTITLEMENT_VERIFICATION_MODE.INFORMATIONAL,
  });
  usesAppStore = Platform.OS === 'ios' && apiKey.startsWith(PRODUCTION_KEY_PREFIX.ios);
  configured = true;
}

/** Ob `initPurchases()` erfolgreich einen API-Key konfiguriert hat. */
export function isPurchasesConfigured(): boolean {
  return configured;
}

/**
 * Prueft den Verifikationsstatus der Entitlements aus `CustomerInfo`.
 * Warnt bei Signaturfehlern (z.B. manipulierte Antworten oder MITM-Proxies).
 */
export function checkEntitlementVerification(customerInfo: CustomerInfo | null): boolean {
  if (!customerInfo) return true;

  if (customerInfo.entitlements.verification === VERIFICATION_RESULT.FAILED) {
    debugWarn(
      '[Purchases] Entitlement-Verifikation fehlgeschlagen: Die Server-Antwort konnte nicht kryptografisch verifiziert werden.',
    );
    return false;
  }
  return true;
}

/** Prueft ein bekanntes Entitlement und verwirft nicht verifizierte CustomerInfo. */
export function hasEntitlement(
  customerInfo: CustomerInfo | null,
  entitlementId: EntitlementId,
): boolean {
  if (!customerInfo || !checkEntitlementVerification(customerInfo)) return false;
  return customerInfo.entitlements.active[entitlementId] !== undefined;
}

export function hasPlusEntitlement(customerInfo: CustomerInfo | null): boolean {
  return hasEntitlement(customerInfo, ENTITLEMENT_IDS.PLUS);
}

export function hasAIEntitlement(customerInfo: CustomerInfo | null): boolean {
  return hasEntitlement(customerInfo, ENTITLEMENT_IDS.AI);
}

export async function offeringForEntitlement(
  entitlementId: EntitlementId,
): Promise<PurchasesOffering | null> {
  // `PremiumProvider` also initializes the SDK, but paywall hooks can mount in
  // the same commit before that effect runs. Keep this public read path safe
  // for that ordering instead of permanently caching an empty package list.
  initPurchases();
  if (!isPurchasesConfigured()) return null;
  const offerings = await Purchases.getOfferings();
  return offerings.all[OFFERING_ID_BY_ENTITLEMENT[entitlementId]] ?? null;
}

export async function packagesForEntitlement(
  entitlementId: EntitlementId,
): Promise<PurchasesPackage[]> {
  const offering = await offeringForEntitlement(entitlementId);
  if (!offering) return [];
  return currentStorePackages(offering);
}

const priceResponse = z.object({
  prices: z
    .array(
      z.object({
        identifier: z.string(),
        currency: z.literal('EUR'),
        cents: z.int().positive(),
      }),
    )
    .max(2),
});

// TestFlight can return US product data for a German storefront (Apple FB24723329).
// Read the Apple products through RevenueCat, never the Test Store or offering metadata.
async function germanAppStorePrices(products: string[], checkout: boolean) {
  const amounts = new Map<string, number>();
  if (products.length === 0) return amounts;
  try {
    const { data, error } = await getSupabase().functions.invoke<unknown>('revenuecat-prices', {
      body: { products, checkout },
    });
    const result = priceResponse.safeParse(data);
    if (error || !result.success) return amounts;
    for (const item of result.data.prices) {
      if (!products.includes(item.identifier) || amounts.has(item.identifier)) {
        amounts.clear();
        break;
      }
      amounts.set(item.identifier, item.cents / 100);
    }
  } catch {
    // An unavailable price must never enable checkout.
    amounts.clear();
  }
  return amounts;
}

async function currentStorePackages(
  offering: PurchasesOffering,
  selected?: PurchasesPackage,
): Promise<PurchasesPackage[]> {
  const packages = selected
    ? offering.availablePackages.filter(
        (pkg) =>
          pkg.identifier === selected.identifier &&
          pkg.product.identifier === selected.product.identifier,
      )
    : offering.availablePackages;
  if (!usesAppStore || packages.length === 0) return packages;
  const ids = packages.map((pkg) => pkg.product.identifier);
  const products = await Purchases.getProducts(ids);
  const storefront = await Purchases.getStorefront();
  if (storefront?.countryCode !== 'DEU' && storefront?.countryCode !== 'DE') return [];
  const mismatches = products.filter((p) => p.currencyCode === 'USD' && ids.includes(p.identifier));
  const prices = await germanAppStorePrices(
    mismatches.map((p) => p.identifier),
    !!selected,
  );
  if (prices.size && (await Purchases.getStorefront())?.countryCode !== storefront.countryCode)
    return [];
  return packages.flatMap((pkg) => {
    const product = products.find((item) => item.identifier === pkg.product.identifier);
    if (!product) return [];
    if (product.currencyCode === 'EUR') return [{ ...pkg, product }];
    const price = prices.get(product.identifier);
    if (product.currencyCode !== 'USD' || price === undefined) return [];
    const priceString = new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR',
    }).format(price);
    return [{ ...pkg, product: { ...product, price, priceString, currencyCode: 'EUR' } }];
  });
}

export type PurchaseOutcome =
  | { kind: 'purchased'; customerInfo: CustomerInfo }
  | { kind: 'priceChanged' }
  | { kind: 'cancelled' }
  | { kind: 'failed'; error: PurchasesError };

export async function buyPackage(pkg: PurchasesPackage): Promise<PurchaseOutcome> {
  try {
    if (usesAppStore) {
      const { offeringIdentifier } = pkg.presentedOfferingContext;
      const offering = (await Purchases.getOfferings()).all[offeringIdentifier];
      const current = offering && (await currentStorePackages(offering, pkg))[0];
      if (
        !current ||
        current.product.price !== pkg.product.price ||
        current.product.currencyCode !== pkg.product.currencyCode
      ) {
        return { kind: 'priceChanged' };
      }
    }
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return { kind: 'purchased', customerInfo };
  } catch (error) {
    const purchasesError = error as PurchasesError;
    if (purchasesError.userCancelled) return { kind: 'cancelled' };
    return { kind: 'failed', error: purchasesError };
  }
}

export async function restorePurchases(): Promise<
  { ok: true; customerInfo: CustomerInfo } | { ok: false; error: unknown }
> {
  try {
    const customerInfo = await Purchases.restorePurchases();
    return { ok: true, customerInfo };
  } catch (error) {
    return { ok: false, error };
  }
}

/**
 * Synchronisiert die RevenueCat-Identitaet mit der Supabase-User-ID.
 * Bindet getaetigte Kaeufe an das Nutzerkonto.
 */
export async function syncPurchasesIdentity(
  userId: string,
  attributes?: Record<string, string | null>,
): Promise<CustomerInfo | null> {
  if (!isPurchasesConfigured()) return null;

  try {
    const { customerInfo } = await Purchases.logIn(userId);
    if (attributes) {
      await Purchases.setAttributes(attributes);
    }
    return customerInfo;
  } catch (err) {
    debugWarn('[Purchases] syncPurchasesIdentity fehlgeschlagen:', err);
    return null;
  }
}

/**
 * Loggt den aktuellen RevenueCat-Nutzer aus, sofern er nicht bereits anonym ist.
 */
export async function resetPurchasesIdentity(): Promise<CustomerInfo | null> {
  if (!isPurchasesConfigured()) return null;

  try {
    const isAnon = await Purchases.isAnonymous();
    if (isAnon) return null;
    return await Purchases.logOut();
  } catch (err) {
    debugWarn('[Purchases] resetPurchasesIdentity fehlgeschlagen:', err);
    return null;
  }
}
