const GITHUB_DISPATCH_URL =
  'https://api.github.com/repos/goldjunge91/fam/actions/workflows/scrape-brochures.yml/dispatches';
const GITHUB_API_VERSION = '2022-11-28';
const ZIP_CODE_PATTERN = /^\d{5}$/;
const CORS_HEADERS = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Origin': '*',
};

export type BrochureScanStatus = {
  requested_at: string;
  last_successful_at: string | null;
  next_attempt_at: string;
  last_error: string | null;
};

export type ScanRequestError = {
  code?: string;
  message: string;
};

export type RequestScanResult =
  | { status: BrochureScanStatus; error: null }
  | { status: null; error: ScanRequestError };

type Dependencies = {
  githubToken: string | undefined;
  getUserId: (authorization: string) => Promise<string | null>;
  requestScan: (authorization: string, zipCode: string) => Promise<RequestScanResult>;
  fetcher?: typeof fetch;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function isPendingScan(status: BrochureScanStatus): boolean {
  if (status.last_error !== null) return false;
  const requestedAt = Date.parse(status.requested_at);
  if (!Number.isFinite(requestedAt)) return false;
  if (status.last_successful_at === null) return true;

  const lastSuccessfulAt = Date.parse(status.last_successful_at);
  return !Number.isFinite(lastSuccessfulAt) || requestedAt > lastSuccessfulAt;
}

function mapScanRequestError(error: ScanRequestError): { status: number; code: string } {
  if (error.code === '42501' || error.message.includes('brochure_scan_authentication_required')) {
    return { status: 401, code: 'unauthorized' };
  }
  if (error.code === '22023' || error.message.includes('brochure_zip_code_')) {
    return {
      status: 400,
      code: error.message.includes('unsupported') ? 'unsupported_zip_code' : 'invalid_zip_code',
    };
  }
  if (
    error.code === 'P0001' ||
    error.message.includes('brochure_scan_account_budget_exceeded') ||
    error.message.includes('brochure_scan_global_budget_exceeded')
  ) {
    return {
      status: 429,
      code: error.message.includes('global') ? 'global_budget_exceeded' : 'account_budget_exceeded',
    };
  }
  return { status: 500, code: 'scan_request_failed' };
}

/**
 * Handles authenticated app requests to enqueue a postal-code brochure scan
 * and trigger the GitHub scraper workflow only when the scan is pending.
 */
export function createBrochureDispatchHandler({
  githubToken,
  getUserId,
  requestScan,
  fetcher = fetch,
}: Dependencies) {
  return async (request: Request): Promise<Response> => {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

    const authorization = request.headers.get('authorization')?.trim();
    if (!authorization) return json({ error: 'unauthorized' }, 401);

    const userId = await getUserId(authorization);
    if (!userId) return json({ error: 'unauthorized' }, 401);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'invalid_json' }, 400);
    }

    const zipCode = isRecord(body) && typeof body.zipCode === 'string' ? body.zipCode.trim() : '';
    if (!ZIP_CODE_PATTERN.test(zipCode)) {
      return json({ error: 'invalid_zip_code' }, 400);
    }

    if (!githubToken) return json({ error: 'github_token_missing' }, 503);

    const scanResult = await requestScan(authorization, zipCode);
    if (scanResult.error || !scanResult.status) {
      const mapped = scanResult.error
        ? mapScanRequestError(scanResult.error)
        : { status: 500, code: 'scan_request_failed' };
      return json({ error: mapped.code }, mapped.status);
    }

    const status = scanResult.status;
    if (!isPendingScan(status)) {
      return json({ status, dispatched: false }, 200);
    }

    try {
      const githubResponse = await fetcher(GITHUB_DISPATCH_URL, {
        method: 'POST',
        headers: {
          accept: 'application/vnd.github+json',
          authorization: `Bearer ${githubToken}`,
          'content-type': 'application/json',
          'x-github-api-version': GITHUB_API_VERSION,
        },
        body: JSON.stringify({
          ref: 'main',
          inputs: { zip: zipCode },
        }),
      });

      if (githubResponse.status !== 200 && githubResponse.status !== 204) {
        console.error('Brochure workflow dispatch failed', {
          status: githubResponse.status,
        });
        return json({ error: 'dispatch_failed', status }, 502);
      }

      return json({ status, dispatched: true }, 202);
    } catch (error) {
      console.error('Brochure workflow dispatch request failed', {
        message: error instanceof Error ? error.message : 'unknown error',
      });
      return json({ error: 'dispatch_failed', status }, 502);
    }
  };
}
