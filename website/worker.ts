import { recipeDraftRequest } from './recipe-drafts';

type Env = {
  ASSETS: { fetch(request: Request): Promise<Response> };
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_SECRET_KEY?: string;
  BOOTSTRAP_ADMIN_EMAIL?: string;
  RECIPE_IMAGE_HOSTS?: string;
  LEGAL_NAME?: string;
  LEGAL_STREET?: string;
  LEGAL_POSTAL_CITY?: string;
  LEGAL_COUNTRY?: string;
  LEGAL_EMAIL?: string;
  LEGAL_VAT_ID?: string;
  LEGAL_WEBSITE_URL?: string;
};

type JsonRecord = Record<string, unknown>;

interface SupabaseConfig {
  url: string;
  publishableKey: string;
  secretKey?: string;
  bootstrapAdminEmail?: string;
}

interface AuthUser {
  id: string;
  email: string | null;
  createdAt: string | null;
  appMetadata: JsonRecord;
}

interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: AuthUser;
}

interface ProfileRow {
  id: string;
  displayName: string | null;
  createdAt: string | null;
}

type CreditAction = 'suggestion' | 'recipe' | 'voice';

interface CreditBooking {
  subscriberUserId: string;
  requestId: string;
  action: CreditAction;
  credits: number;
}

interface CreditRefund {
  subscriberUserId: string;
  requestId: string;
}

interface UserCredits {
  suggestions: number;
  recipes: number;
  voice: number;
  total: number;
}

const PAGE_SIZE = 1000;
const AUTH_ROLE = 'supa-admin';
const RECIPE_ROLES = ['editor', 'reviewer', 'admin'] as const;
type RecipeRole = (typeof RECIPE_ROLES)[number];
const RECIPE_ADMIN_URL = 'https://scrappy.tozzi-test.de/admin/rezepte/';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function responseJson(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'Cache-Control': 'no-store, max-age=0',
      'Content-Type': 'application/json; charset=utf-8',
      'Referrer-Policy': 'no-referrer',
      Vary: 'Authorization',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function responseEmpty(status = 204): Response {
  return new Response(null, {
    status,
    headers: {
      'Cache-Control': 'no-store, max-age=0',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function configFrom(env: Env, includeSecret = false): SupabaseConfig | null {
  const url = env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const publishableKey = env.SUPABASE_PUBLISHABLE_KEY?.trim();
  const secretKey = env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !publishableKey || (includeSecret && !secretKey)) return null;
  const bootstrapAdminEmail = env.BOOTSTRAP_ADMIN_EMAIL?.trim();
  return {
    url,
    publishableKey,
    ...(secretKey ? { secretKey } : {}),
    ...(bootstrapAdminEmail ? { bootstrapAdminEmail } : {}),
  };
}

async function readRequestJson(request: Request): Promise<JsonRecord | null> {
  const length = Number(request.headers.get('Content-Length') ?? 0);
  if (length > 12_000) return null;
  try {
    const text = await request.text();
    if (text.length > 12_000) return null;
    const body: unknown = JSON.parse(text);
    return isRecord(body) ? body : null;
  } catch {
    return null;
  }
}

async function readResponseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function parseAuthUser(value: unknown): AuthUser | null {
  if (!isRecord(value) || typeof value.id !== 'string') return null;
  return {
    id: value.id,
    email: typeof value.email === 'string' ? value.email : null,
    createdAt: typeof value.created_at === 'string' ? value.created_at : null,
    appMetadata: isRecord(value.app_metadata) ? value.app_metadata : {},
  };
}

function parseAuthSession(value: unknown): AuthSession | null {
  if (!isRecord(value)) return null;
  const user = parseAuthUser(value.user);
  if (
    !user ||
    typeof value.access_token !== 'string' ||
    typeof value.refresh_token !== 'string' ||
    typeof value.expires_in !== 'number' ||
    !Number.isFinite(value.expires_in)
  ) {
    return null;
  }
  return {
    accessToken: value.access_token,
    refreshToken: value.refresh_token,
    expiresIn: value.expires_in,
    user,
  };
}

function sessionResponse(session: AuthSession): Response {
  return responseJson({
    access_token: session.accessToken,
    refresh_token: session.refreshToken,
    expires_in: session.expiresIn,
  });
}

function isSupaAdmin(user: AuthUser): boolean {
  return user.appMetadata.platform_role === AUTH_ROLE;
}

function recipeRole(user: AuthUser): RecipeRole | null {
  if (isSupaAdmin(user)) return 'admin';
  const role = user.appMetadata.recipe_role;
  return RECIPE_ROLES.find((value) => value === role) ?? null;
}

function hasStaffAccess(user: AuthUser): boolean {
  return isSupaAdmin(user) || recipeRole(user) !== null;
}

function bearerToken(request: Request): string | null {
  const value = request.headers.get('Authorization');
  const match = value?.match(/^Bearer\s+([^\s]+)$/i);
  return match?.[1] ?? null;
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  return !origin || origin === new URL(request.url).origin;
}

async function requestSupabaseUser(
  config: SupabaseConfig,
  accessToken: string,
): Promise<AuthUser | null> {
  const response = await fetch(new URL('/auth/v1/user', config.url), {
    headers: {
      apikey: config.publishableKey,
      Authorization: `Bearer ${accessToken}`,
    },
    cache: 'no-store',
  });
  if (!response.ok) return null;
  return parseAuthUser(await readResponseJson(response));
}

async function endSupabaseSession(config: SupabaseConfig, accessToken: string): Promise<void> {
  await fetch(new URL('/auth/v1/logout?scope=local', config.url), {
    method: 'POST',
    headers: {
      apikey: config.publishableKey,
      Authorization: `Bearer ${accessToken}`,
    },
    cache: 'no-store',
  });
}

async function claimBootstrapAdmin(
  config: SupabaseConfig,
  user: AuthUser,
): Promise<AuthUser | null> {
  if (!config.secretKey || !user.email) return null;
  const configuredEmail = (config.bootstrapAdminEmail ?? '').trim().toLowerCase();
  if (!configuredEmail || user.email.trim().toLowerCase() !== configuredEmail) return null;
  if (user.appMetadata.platform_admin_bootstrap_claimed_at) return null;

  const appMetadata = {
    ...user.appMetadata,
    ...(isSupaAdmin(user) ? {} : { platform_role: AUTH_ROLE }),
    platform_admin_bootstrap_claimed_at: new Date().toISOString(),
  };
  const response = await fetch(
    new URL(`/auth/v1/admin/users/${encodeURIComponent(user.id)}`, config.url),
    {
      method: 'PUT',
      headers: {
        ...adminHeaders(config.secretKey),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ app_metadata: appMetadata }),
      cache: 'no-store',
    },
  );
  if (!response.ok) return null;
  const updatedUser = parseAdminUser(await readResponseJson(response));
  return updatedUser && isSupaAdmin(updatedUser) ? updatedUser : null;
}

async function signIn(request: Request, config: SupabaseConfig): Promise<Response> {
  if (!sameOrigin(request)) return responseJson({ error: 'forbidden' }, 403);
  const body = await readRequestJson(request);
  const email = body?.email;
  const password = body?.password;
  if (
    typeof email !== 'string' ||
    email.length > 320 ||
    typeof password !== 'string' ||
    password.length === 0 ||
    password.length > 4096
  ) {
    return responseJson({ error: 'invalid_request' }, 400);
  }

  const response = await fetch(new URL('/auth/v1/token?grant_type=password', config.url), {
    method: 'POST',
    headers: {
      apikey: config.publishableKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: email.trim(), password }),
    cache: 'no-store',
  });
  if (!response.ok) return responseJson({ error: 'sign_in_failed' }, 401);

  const session = parseAuthSession(await readResponseJson(response));
  if (!session) return responseJson({ error: 'sign_in_failed' }, 401);

  let user = await requestSupabaseUser(config, session.accessToken);
  if (user) user = (await claimBootstrapAdmin(config, user)) ?? user;
  if (!user || !hasStaffAccess(user)) {
    await endSupabaseSession(config, session.accessToken);
    return responseJson({ error: 'staff_access_required' }, 403);
  }
  return sessionResponse(session);
}

async function refreshSession(request: Request, config: SupabaseConfig): Promise<Response> {
  if (!sameOrigin(request)) return responseJson({ error: 'forbidden' }, 403);
  const body = await readRequestJson(request);
  const refreshToken = body?.refresh_token;
  if (typeof refreshToken !== 'string' || refreshToken.length === 0 || refreshToken.length > 4096) {
    return responseJson({ error: 'invalid_request' }, 400);
  }

  const response = await fetch(new URL('/auth/v1/token?grant_type=refresh_token', config.url), {
    method: 'POST',
    headers: {
      apikey: config.publishableKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refresh_token: refreshToken }),
    cache: 'no-store',
  });
  if (!response.ok) return responseJson({ error: 'session_expired' }, 401);

  const session = parseAuthSession(await readResponseJson(response));
  if (!session) return responseJson({ error: 'session_expired' }, 401);

  const user = await requestSupabaseUser(config, session.accessToken);
  if (!user || !hasStaffAccess(user)) {
    await endSupabaseSession(config, session.accessToken);
    return responseJson({ error: 'staff_access_required' }, 403);
  }
  return sessionResponse(session);
}

async function signOut(request: Request, config: SupabaseConfig): Promise<Response> {
  const accessToken = bearerToken(request);
  if (accessToken) {
    try {
      await endSupabaseSession(config, accessToken);
    } catch {
      return responseEmpty();
    }
  }
  return responseEmpty();
}

async function readStaffSession(request: Request, config: SupabaseConfig): Promise<Response> {
  const authorization = await assertStaffSession(request, config);
  if ('response' in authorization) return authorization.response;
  return responseJson({
    userId: authorization.user.id,
    platformRole: isSupaAdmin(authorization.user) ? AUTH_ROLE : null,
    recipeRole: recipeRole(authorization.user),
  });
}

async function assertStaffSession(
  request: Request,
  config: SupabaseConfig,
): Promise<{ user: AuthUser } | { response: Response }> {
  const accessToken = bearerToken(request);
  if (!accessToken || accessToken.length > 8192) {
    return { response: responseJson({ error: 'unauthorized' }, 401) };
  }
  const user = await requestSupabaseUser(config, accessToken);
  if (!user) return { response: responseJson({ error: 'unauthorized' }, 401) };
  if (!hasStaffAccess(user)) {
    return { response: responseJson({ error: 'staff_access_required' }, 403) };
  }
  return { user };
}

async function assertSupaAdmin(
  request: Request,
  config: SupabaseConfig,
): Promise<{ user: AuthUser } | { response: Response }> {
  const accessToken = bearerToken(request);
  if (!accessToken || accessToken.length > 8192) {
    return { response: responseJson({ error: 'unauthorized' }, 401) };
  }
  const user = await requestSupabaseUser(config, accessToken);
  if (!user) return { response: responseJson({ error: 'unauthorized' }, 401) };
  if (!isSupaAdmin(user)) {
    return { response: responseJson({ error: 'admin_access_required' }, 403) };
  }
  return { user };
}

async function acceptInvite(request: Request, config: SupabaseConfig): Promise<Response> {
  if (!sameOrigin(request)) return responseJson({ error: 'forbidden' }, 403);
  const accessToken = bearerToken(request);
  const authorization = await assertStaffSession(request, config);
  if ('response' in authorization) return authorization.response;
  if (!accessToken) return responseJson({ error: 'unauthorized' }, 401);

  const body = await readRequestJson(request);
  const password = body?.password;
  if (typeof password !== 'string' || password.length < 10 || password.length > 4096) {
    return responseJson({ error: 'invalid_request' }, 400);
  }

  const response = await fetch(new URL('/auth/v1/user', config.url), {
    method: 'PUT',
    headers: {
      apikey: config.publishableKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password }),
    cache: 'no-store',
  });
  if (!response.ok) {
    if (response.status === 401) return responseJson({ error: 'session_expired' }, 401);
    if (response.status === 403) return responseJson({ error: 'admin_access_required' }, 403);
    if (response.status === 400 || response.status === 422) {
      return responseJson({ error: 'password_not_accepted' }, 400);
    }
    return responseJson({ error: 'invite_accept_failed' }, 502);
  }
  return responseJson({ success: true });
}

async function assertRecipeAdmin(
  request: Request,
  config: SupabaseConfig,
): Promise<{ user: AuthUser } | { response: Response }> {
  const authorization = await assertStaffSession(request, config);
  if ('response' in authorization) return authorization;
  if (recipeRole(authorization.user) !== 'admin') {
    return { response: responseJson({ error: 'recipe_admin_required' }, 403) };
  }
  return authorization;
}

function adminHeaders(secretKey: string): HeadersInit {
  return {
    apikey: secretKey,
    Authorization: `Bearer ${secretKey}`,
  };
}

function parseAdminUser(value: unknown): AuthUser | null {
  return parseAuthUser(value);
}

async function listAuthUsers(config: SupabaseConfig): Promise<AuthUser[]> {
  if (!config.secretKey) throw new Error('missing_secret');
  const users: AuthUser[] = [];
  let page = 1;
  while (page <= 1000) {
    const url = new URL('/auth/v1/admin/users', config.url);
    url.searchParams.set('page', String(page));
    url.searchParams.set('per_page', String(PAGE_SIZE));
    const response = await fetch(url, {
      headers: adminHeaders(config.secretKey),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('auth_admin_request_failed');
    const payload = await readResponseJson(response);
    const rows = isRecord(payload) && Array.isArray(payload.users) ? payload.users : null;
    if (!rows) throw new Error('invalid_auth_admin_response');
    const batch = rows.map(parseAdminUser).filter((user): user is AuthUser => user !== null);
    users.push(...batch);
    if (rows.length < PAGE_SIZE) return users;
    page += 1;
  }
  throw new Error('auth_user_limit_reached');
}

function parseProfile(value: unknown): ProfileRow | null {
  if (!isRecord(value) || typeof value.id !== 'string') return null;
  return {
    id: value.id,
    displayName: typeof value.display_name === 'string' ? value.display_name : null,
    createdAt: typeof value.created_at === 'string' ? value.created_at : null,
  };
}

function parseCreditBooking(value: unknown): CreditBooking | null {
  if (!isRecord(value)) return null;
  const { subscriber_user_id: subscriberUserId, request_id: requestId, action } = value;
  const credits = Number(value.credits);
  if (
    typeof subscriberUserId !== 'string' ||
    typeof requestId !== 'string' ||
    (action !== 'suggestion' && action !== 'recipe' && action !== 'voice') ||
    !Number.isSafeInteger(credits) ||
    credits < 1
  ) {
    return null;
  }
  return { subscriberUserId, requestId, action, credits };
}

function parseCreditRefund(value: unknown): CreditRefund | null {
  if (
    !isRecord(value) ||
    typeof value.subscriber_user_id !== 'string' ||
    typeof value.request_id !== 'string'
  ) {
    return null;
  }
  return {
    subscriberUserId: value.subscriber_user_id,
    requestId: value.request_id,
  };
}

async function listRestRows<T>(
  config: SupabaseConfig,
  table: string,
  filters: Array<[string, string]>,
  parse: (value: unknown) => T | null,
): Promise<T[]> {
  if (!config.secretKey) throw new Error('missing_secret');
  const rows: T[] = [];
  let offset = 0;
  while (offset <= 1_000_000) {
    const url = new URL(`/rest/v1/${table}`, config.url);
    for (const [key, value] of filters) url.searchParams.append(key, value);
    const end = offset + PAGE_SIZE - 1;
    const response = await fetch(url, {
      headers: {
        ...adminHeaders(config.secretKey),
        'Range-Unit': 'items',
        Range: `${offset}-${end}`,
      },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('database_request_failed');
    const payload = await readResponseJson(response);
    if (!Array.isArray(payload)) throw new Error('invalid_database_response');
    const batch = payload.map(parse).filter((row): row is T => row !== null);
    rows.push(...batch);
    if (payload.length < PAGE_SIZE) return rows;
    offset += PAGE_SIZE;
  }
  throw new Error('database_row_limit_reached');
}

function validUserId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function listProfiles(config: SupabaseConfig, userIds: string[]): Promise<ProfileRow[]> {
  const profiles: ProfileRow[] = [];
  for (let index = 0; index < userIds.length; index += 100) {
    const ids = userIds.slice(index, index + 100).filter(validUserId);
    if (ids.length === 0) continue;
    const rows = await listRestRows(
      config,
      'profiles',
      [
        ['select', 'id,display_name,created_at'],
        ['id', `in.(${ids.join(',')})`],
      ],
      parseProfile,
    );
    profiles.push(...rows);
  }
  return profiles;
}

function monthBounds(month: string): { start: string; end: string } | null {
  const match = month.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  if (!match) return null;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (year < 2000 || year > 9999) return null;
  return {
    start: new Date(Date.UTC(year, monthIndex, 1)).toISOString(),
    end: new Date(Date.UTC(year, monthIndex + 1, 1)).toISOString(),
  };
}

function currentUtcMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

async function listBookings(
  config: SupabaseConfig,
  start: string,
  end: string,
): Promise<CreditBooking[]> {
  return listRestRows(
    config,
    'ai_credit_bookings',
    [
      ['select', 'subscriber_user_id,request_id,action,credits'],
      ['and', `(created_at.gte.${start},created_at.lt.${end})`],
    ],
    parseCreditBooking,
  );
}

async function listRefunds(
  config: SupabaseConfig,
  bookings: CreditBooking[],
): Promise<CreditRefund[]> {
  const refunds: CreditRefund[] = [];
  const requestIds = [...new Set(bookings.map((booking) => booking.requestId))];
  for (let index = 0; index < requestIds.length; index += 100) {
    const ids = requestIds.slice(index, index + 100);
    const rows = await listRestRows(
      config,
      'ai_credit_refunds',
      [
        ['select', 'subscriber_user_id,request_id'],
        ['request_id', `in.(${ids.join(',')})`],
      ],
      parseCreditRefund,
    );
    refunds.push(...rows);
  }
  return refunds;
}

function userCreditsById(
  bookings: CreditBooking[],
  refunds: CreditRefund[],
): Map<string, UserCredits> {
  const refunded = new Set(
    refunds.map((refund) => `${refund.subscriberUserId}:${refund.requestId}`),
  );
  const totals = new Map<string, UserCredits>();
  for (const booking of bookings) {
    if (refunded.has(`${booking.subscriberUserId}:${booking.requestId}`)) continue;
    const current = totals.get(booking.subscriberUserId) ?? {
      suggestions: 0,
      recipes: 0,
      voice: 0,
      total: 0,
    };
    if (booking.action === 'suggestion') current.suggestions += booking.credits;
    if (booking.action === 'recipe') current.recipes += booking.credits;
    if (booking.action === 'voice') current.voice += booking.credits;
    current.total += booking.credits;
    totals.set(booking.subscriberUserId, current);
  }
  return totals;
}

function fallbackName(user: AuthUser): string {
  return user.email?.split('@')[0] ?? 'Unbekannter Nutzer';
}

async function readUsage(config: SupabaseConfig, month: string): Promise<Response> {
  const bounds = monthBounds(month);
  if (!bounds) return responseJson({ error: 'invalid_month' }, 400);

  const users = await listAuthUsers(config);
  const [profiles, bookings] = await Promise.all([
    listProfiles(
      config,
      users.map((user) => user.id),
    ),
    listBookings(config, bounds.start, bounds.end),
  ]);
  const refunds = await listRefunds(config, bookings);
  const profilesById = new Map(profiles.map((profile) => [profile.id, profile]));
  const creditsById = userCreditsById(bookings, refunds);
  const rows = users.map((user) => {
    const profile = profilesById.get(user.id);
    const credits = creditsById.get(user.id) ?? { suggestions: 0, recipes: 0, voice: 0, total: 0 };
    return {
      id: user.id,
      name: profile?.displayName?.trim() || fallbackName(user),
      email: user.email ?? '',
      created_at: profile?.createdAt ?? user.createdAt,
      credits,
    };
  });
  rows.sort(
    (left, right) =>
      right.credits.total - left.credits.total || left.name.localeCompare(right.name, 'de'),
  );

  const totals = rows.reduce(
    (sum, user) => ({
      accounts: sum.accounts + 1,
      users_with_usage: sum.users_with_usage + Number(user.credits.total > 0),
      total_credits: sum.total_credits + user.credits.total,
      suggestions: sum.suggestions + user.credits.suggestions,
      recipes: sum.recipes + user.credits.recipes,
      voice: sum.voice + user.credits.voice,
    }),
    { accounts: 0, users_with_usage: 0, total_credits: 0, suggestions: 0, recipes: 0, voice: 0 },
  );
  return responseJson({ month, totals, users: rows });
}

async function listRecipeStaff(request: Request, config: SupabaseConfig): Promise<Response> {
  const authorization = await assertRecipeAdmin(request, config);
  if ('response' in authorization) return authorization.response;
  if (!config.secretKey) return responseJson({ error: 'admin_service_not_configured' }, 503);
  try {
    const users = await listAuthUsers(config);
    const staff = users
      .filter(isRecipeStaffMember)
      .map((user) => ({
        id: user.id,
        email: user.email ?? '',
        role: recipeRole(user),
        ...(isSupaAdmin(user) ? { platformAdmin: true } : {}),
      }))
      .sort((left, right) => left.email.localeCompare(right.email, 'en'));
    return responseJson({ staff });
  } catch {
    return responseJson({ error: 'recipe_staff_unavailable' }, 502);
  }
}

function isRecipeStaffMember(user: AuthUser): boolean {
  return (
    isSupaAdmin(user) || recipeRole(user) !== null || user.appMetadata.recipe_role === 'disabled'
  );
}

async function saveRecipeRole(
  config: SupabaseConfig,
  userId: string,
  role: RecipeRole | null,
): Promise<AuthUser | null> {
  if (!config.secretKey) return null;
  const response = await fetch(
    new URL(`/auth/v1/admin/users/${encodeURIComponent(userId)}`, config.url),
    {
      method: 'PUT',
      headers: {
        ...adminHeaders(config.secretKey),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ app_metadata: { recipe_role: role ?? 'disabled' } }),
      cache: 'no-store',
    },
  );
  if (!response.ok) return null;
  const user = parseAdminUser(await readResponseJson(response));
  return user &&
    user.id.toLowerCase() === userId &&
    user.appMetadata.recipe_role === (role ?? 'disabled')
    ? user
    : null;
}

async function readAdminUser(config: SupabaseConfig, userId: string): Promise<AuthUser | null> {
  if (!config.secretKey) return null;
  const response = await fetch(
    new URL(`/auth/v1/admin/users/${encodeURIComponent(userId)}`, config.url),
    { headers: adminHeaders(config.secretKey), cache: 'no-store' },
  );
  if (!response.ok) return null;
  return parseAdminUser(await readResponseJson(response));
}

async function updateRecipeStaffRole(
  request: Request,
  config: SupabaseConfig,
  userId: string,
): Promise<Response> {
  if (!sameOrigin(request)) return responseJson({ error: 'forbidden' }, 403);
  const authorization = await assertRecipeAdmin(request, config);
  if ('response' in authorization) return authorization.response;
  if (!config.secretKey) return responseJson({ error: 'admin_service_not_configured' }, 503);
  if (!validUserId(userId)) return responseJson({ error: 'invalid_user_id' }, 400);
  const body = await readRequestJson(request);
  const rawRole = body?.role;
  const role = rawRole === null ? null : (RECIPE_ROLES.find((value) => value === rawRole) ?? null);
  if (rawRole !== null && role === null) return responseJson({ error: 'invalid_recipe_role' }, 400);

  try {
    const normalizedUserId = userId.toLowerCase();
    const target = await readAdminUser(config, normalizedUserId);
    if (!target || !isRecipeStaffMember(target)) {
      return responseJson({ error: 'recipe_staff_not_found' }, 404);
    }
    if (isSupaAdmin(target)) {
      if (role !== 'admin') {
        return responseJson({ error: 'platform_admin_recipe_role_cannot_be_lowered' }, 409);
      }
      return responseJson({
        id: target.id,
        email: target.email ?? '',
        role: 'admin',
        platformAdmin: true,
      });
    }
    if (normalizedUserId === authorization.user.id.toLowerCase() && role !== 'admin') {
      const users = await listAuthUsers(config);
      const hasOtherAdmin = users.some(
        (user) => user.id.toLowerCase() !== normalizedUserId && recipeRole(user) === 'admin',
      );
      if (!hasOtherAdmin) return responseJson({ error: 'last_recipe_admin' }, 409);
    }
    const user = await saveRecipeRole(config, normalizedUserId, role);
    if (!user) return responseJson({ error: 'recipe_role_update_failed' }, 502);
    return responseJson({ id: user.id, email: user.email ?? '', role: recipeRole(user) });
  } catch {
    return responseJson({ error: 'recipe_role_update_failed' }, 502);
  }
}

async function inviteRecipeStaff(request: Request, config: SupabaseConfig): Promise<Response> {
  if (!sameOrigin(request)) return responseJson({ error: 'forbidden' }, 403);
  const authorization = await assertRecipeAdmin(request, config);
  if ('response' in authorization) return authorization.response;
  if (!config.secretKey) return responseJson({ error: 'admin_service_not_configured' }, 503);
  const body = await readRequestJson(request);
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const role = RECIPE_ROLES.find((value) => value === body?.role);
  if (email.length > 320 || !EMAIL_PATTERN.test(email) || !role) {
    return responseJson({ error: 'invalid_invite' }, 400);
  }

  const inviteUrl = new URL('/auth/v1/invite', config.url);
  inviteUrl.searchParams.set('redirect_to', RECIPE_ADMIN_URL);
  let user: AuthUser | null = null;
  try {
    const response = await fetch(inviteUrl, {
      method: 'POST',
      headers: {
        ...adminHeaders(config.secretKey),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
      cache: 'no-store',
    });
    if (!response.ok) return responseJson({ error: 'invite_failed' }, 502);
    user = parseAdminUser(await readResponseJson(response));
    if (!user) return responseJson({ error: 'invite_failed' }, 502);
  } catch {
    return responseJson({ error: 'invite_failed' }, 502);
  }

  try {
    if (isSupaAdmin(user)) {
      if (role !== 'admin') {
        return responseJson(
          {
            error: 'platform_admin_recipe_role_cannot_be_lowered',
            invitationSent: true,
            userId: user.id,
          },
          409,
        );
      }
      return responseJson(
        { id: user.id, email: user.email ?? email, role: 'admin', platformAdmin: true },
        201,
      );
    }
    const updatedUser = await saveRecipeRole(config, user.id.toLowerCase(), role);
    if (!updatedUser) {
      return responseJson(
        { error: 'invite_role_assignment_failed', invitationSent: true, userId: user.id },
        502,
      );
    }
    return responseJson({ id: updatedUser.id, email: updatedUser.email ?? email, role }, 201);
  } catch {
    return responseJson(
      { error: 'invite_role_assignment_failed', invitationSent: true, userId: user.id },
      502,
    );
  }
}

async function handleAdminApi(request: Request, env: Env, path: string): Promise<Response> {
  const config = configFrom(env);
  if (!config) return responseJson({ error: 'admin_service_not_configured' }, 503);

  if (path === '/api/admin/auth/login' && request.method === 'POST') {
    return signIn(request, config);
  }
  if (path === '/api/admin/auth/refresh' && request.method === 'POST') {
    return refreshSession(request, config);
  }
  if (path === '/api/admin/auth/session' && request.method === 'GET') {
    return readStaffSession(request, config);
  }
  if (path === '/api/admin/auth/accept-invite' && request.method === 'POST') {
    return acceptInvite(request, config);
  }
  if (path === '/api/admin/auth/logout' && request.method === 'POST') {
    return signOut(request, config);
  }
  if (path === '/api/admin/usage' && request.method === 'GET') {
    const authorization = await assertSupaAdmin(request, config);
    if ('response' in authorization) return authorization.response;
    const adminConfig = configFrom(env, true);
    if (!adminConfig) return responseJson({ error: 'admin_service_not_configured' }, 503);
    try {
      const month = new URL(request.url).searchParams.get('month') ?? currentUtcMonth();
      return await readUsage(adminConfig, month);
    } catch {
      return responseJson({ error: 'admin_data_unavailable' }, 502);
    }
  }
  if (path === '/api/admin/recipes/staff' && request.method === 'GET') {
    return listRecipeStaff(request, config);
  }
  if (path === '/api/admin/recipes/staff/invite' && request.method === 'POST') {
    return inviteRecipeStaff(request, config);
  }
  const staffRoleMatch = path.match(/^\/api\/admin\/recipes\/staff\/([0-9a-f-]+)$/i);
  if (staffRoleMatch && request.method === 'PUT') {
    return updateRecipeStaffRole(request, config, staffRoleMatch[1]);
  }
  if (path === '/api/admin/recipes' || path.startsWith('/api/admin/recipes/')) {
    if (!sameOrigin(request)) return responseJson({ error: 'forbidden' }, 403);
    const authorization = await assertStaffSession(request, config);
    if ('response' in authorization) return authorization.response;
    const role = recipeRole(authorization.user);
    if (!role) return responseJson({ error: 'recipe_access_required' }, 403);
    if (!config.secretKey) return responseJson({ error: 'admin_service_not_configured' }, 503);
    return recipeDraftRequest(request, {
      imageHosts: env.RECIPE_IMAGE_HOSTS,
      userId: authorization.user.id,
      email: authorization.user.email,
      role,
      platformAdmin: isSupaAdmin(authorization.user),
      recheckPublisher: async () => {
        const latest = await assertStaffSession(request, config);
        if ('response' in latest) return latest.response;
        if (latest.user.id !== authorization.user.id || recipeRole(latest.user) !== 'admin')
          return responseJson({ error: 'recipe_admin_required' }, 403);
        return null;
      },
      recheckPlatformAdmin: async () => {
        const latest = await assertStaffSession(request, config);
        if ('response' in latest) return latest.response;
        if (latest.user.id !== authorization.user.id || !isSupaAdmin(latest.user))
          return responseJson({ error: 'platform_admin_required' }, 403);
        return null;
      },
      findReviewer: async (email) => {
        const users = await listAuthUsers(config);
        const candidate = users.find((user) => user.email?.toLowerCase() === email);
        if (!candidate) return null;
        const assignedRole = recipeRole(candidate);
        return assignedRole === 'admin' || assignedRole === 'reviewer' ? candidate.id : null;
      },
      url: config.url,
      secretKey: config.secretKey,
    });
  }
  return responseJson({ error: 'not_found' }, 404);
}

const DEFAULT_LEGAL_COUNTRY = 'Deutschland';
const DEFAULT_LEGAL_WEBSITE_URL = 'https://scrappy.tozzi-test.de';
const LEGAL_ASSET_PATHS: Record<string, string> = {
  '/impressum': '/impressum.html',
  '/impressum.html': '/impressum.html',
  '/datenschutz': '/datenschutz.html',
  '/datenschutz.html': '/datenschutz.html',
  '/agb': '/agb.html',
  '/agb.html': '/agb.html',
  '/support': '/support.html',
  '/support.html': '/support.html',
};

interface LegalConfig {
  name: string;
  street: string;
  postalCity: string;
  country: string;
  email: string;
  vatId: string | null;
  websiteUrl: string;
  websiteHost: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function normalizeWebsiteUrl(rawUrl: string | undefined): { url: string; host: string } {
  const candidate = rawUrl?.trim().replace(/\/+$/, '');
  const fallback = new URL(DEFAULT_LEGAL_WEBSITE_URL);
  if (!candidate || !candidate.startsWith('https://')) {
    return { url: fallback.origin, host: fallback.host };
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:') {
      return { url: fallback.origin, host: fallback.host };
    }
    return { url: candidate, host: parsed.host };
  } catch {
    return { url: fallback.origin, host: fallback.host };
  }
}

function legalConfigFrom(env: Env): LegalConfig | null {
  const name = env.LEGAL_NAME?.trim() ?? '';
  const street = env.LEGAL_STREET?.trim() ?? '';
  const postalCity = env.LEGAL_POSTAL_CITY?.trim() ?? '';
  const country = env.LEGAL_COUNTRY?.trim() || DEFAULT_LEGAL_COUNTRY;
  const email = env.LEGAL_EMAIL?.trim() ?? '';
  const vatId = env.LEGAL_VAT_ID?.trim() || null;

  if (!name || !street || !postalCity || !EMAIL_PATTERN.test(email)) {
    return null;
  }

  const website = normalizeWebsiteUrl(env.LEGAL_WEBSITE_URL);
  return {
    name,
    street,
    postalCity,
    country,
    email,
    vatId,
    websiteUrl: website.url,
    websiteHost: website.host,
  };
}

function renderLegalTemplate(html: string, config: LegalConfig): string {
  const vatBlock = config.vatId
    ? `<h2>Umsatzsteuer-ID</h2>\n        <p>\n          Umsatzsteuer-Identifikationsnummer gemäß § 27 a Umsatzsteuergesetz:<br>\n          <strong>${escapeHtml(config.vatId)}</strong>\n        </p>`
    : '';

  return html
    .replaceAll('{{LEGAL_NAME}}', escapeHtml(config.name))
    .replaceAll('{{LEGAL_STREET}}', escapeHtml(config.street))
    .replaceAll('{{LEGAL_POSTAL_CITY}}', escapeHtml(config.postalCity))
    .replaceAll('{{LEGAL_COUNTRY}}', escapeHtml(config.country))
    .replaceAll('{{LEGAL_EMAIL}}', escapeHtml(config.email))
    .replaceAll('{{LEGAL_EMAIL_ENCODED}}', encodeURIComponent(config.email))
    .replaceAll('{{LEGAL_WEBSITE_URL}}', escapeHtml(config.websiteUrl))
    .replaceAll('{{LEGAL_WEBSITE_HOST}}', escapeHtml(config.websiteHost))
    .replaceAll('{{LEGAL_VAT_BLOCK}}', vatBlock);
}

async function handleLegalPage(request: Request, env: Env, assetPath: string): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const config = legalConfigFrom(env);
  if (!config) {
    return new Response('Legal operator variables are not configured.', {
      status: 503,
      headers: {
        'Cache-Control': 'no-store, max-age=0',
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  }

  const assetUrl = new URL(assetPath, request.url);
  const assetResponse = await env.ASSETS.fetch(
    new Request(assetUrl.toString(), { method: 'GET', headers: request.headers }),
  );
  if (!assetResponse.ok) {
    return assetResponse;
  }

  const template = await assetResponse.text();
  const rendered = renderLegalTemplate(template, config);
  return new Response(request.method === 'HEAD' ? null : rendered, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store, max-age=0',
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...(template.includes('{{LEGAL_STREET}}') ? { 'X-Robots-Tag': 'noindex' } : {}),
    },
  });
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/admin/')) {
      return handleAdminApi(request, env, url.pathname);
    }
    const normalizedPath =
      url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
    const legalAssetPath = LEGAL_ASSET_PATHS[normalizedPath];
    if (legalAssetPath) {
      return handleLegalPage(request, env, legalAssetPath);
    }
    return env.ASSETS.fetch(request);
  },
};

export default worker;
