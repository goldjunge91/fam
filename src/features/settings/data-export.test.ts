import { getSupabase } from '@/lib/backend/supabase/remote-client';
import type { Database } from '@/lib/database.types';
import { buildUserDataExport } from './data-export';

type QueryResult = { data: unknown; error: Error | null };
type TableName =
  | 'profiles'
  | 'child_profiles'
  | 'household_members'
  | 'user_goals'
  | 'food_entries'
  | 'weight_entries'
  | 'gamification_private_source_outcomes_v'
  | string;

type PagedTable =
  | 'user_goals'
  | 'food_entries'
  | 'weight_entries'
  | 'gamification_private_source_outcomes_v';

let mockResults: Record<string, QueryResult>;
let mockPages: Record<PagedTable, QueryResult[]>;
let mockRanges: { table: string; from: number; to: number }[];

jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: jest.fn(),
}));

function createPagedRangeChain(table: string) {
  return {
    order() {
      return {
        async range(from: number, to: number) {
          mockRanges.push({ table, from, to });
          const pageIndex = Math.floor(from / 1000);
          return mockPages[table as PagedTable]?.[pageIndex] ?? { data: [], error: null };
        },
      };
    },
  };
}

function createSupabaseMock() {
  return {
    from(table: TableName) {
      return {
        select() {
          if (table === 'gamification_private_source_outcomes_v') {
            return createPagedRangeChain(table);
          }
          return {
            eq(column: string, value: string) {
              if (table === 'ai_consents') {
                expect([column, value]).toEqual(['user_id', 'user-1']);
                return { maybeSingle: async () => mockResults.ai_consents };
              }
              if (table === 'profiles') {
                return { maybeSingle: async () => mockResults.profiles };
              }
              if (table === 'child_profiles' || table === 'household_members') {
                return Promise.resolve(mockResults[table]);
              }
              return createPagedRangeChain(table);
            },
          };
        },
      };
    },
  };
}

function configureSupabaseMock(
  overrides: Partial<Record<TableName, QueryResult>> = {},
  pages: Partial<Record<PagedTable, QueryResult[]>> = {},
) {
  mockResults = {
    profiles: { data: { id: 'user-1' }, error: null },
    ai_consents: { data: null, error: null },
    child_profiles: { data: [{ id: 'child-1' }], error: null },
    household_members: { data: [{ id: 'membership-1' }], error: null },
    user_goals: { data: [], error: null },
    food_entries: { data: [], error: null },
    weight_entries: { data: [], error: null },
    gamification_private_source_outcomes_v: { data: [], error: null },
    ...overrides,
  };
  mockPages = {
    user_goals: [pages.user_goals?.[0] ?? mockResults.user_goals],
    food_entries: [pages.food_entries?.[0] ?? mockResults.food_entries],
    weight_entries: [pages.weight_entries?.[0] ?? mockResults.weight_entries],
    gamification_private_source_outcomes_v: [
      pages.gamification_private_source_outcomes_v?.[0] ??
        mockResults.gamification_private_source_outcomes_v,
    ],
  };
  for (const table of [
    'user_goals',
    'food_entries',
    'weight_entries',
    'gamification_private_source_outcomes_v',
  ] as const) {
    const extraPages = pages[table]?.slice(1) ?? [];
    mockPages[table].push(...extraPages);
  }
  mockRanges = [];
  jest
    .mocked(getSupabase)
    .mockReturnValue(createSupabaseMock() as unknown as ReturnType<typeof getSupabase>);
}

describe('buildUserDataExport', () => {
  beforeEach(() => configureSupabaseMock());

  it('exports all related records and fetches full pages until the final partial page', async () => {
    const firstPage = Array.from({ length: 1000 }, (_, index) => ({ id: `food-${index}` }));
    const lastPage = [{ id: 'food-1000' }];
    configureSupabaseMock(
      {},
      {
        food_entries: [
          { data: firstPage, error: null },
          { data: lastPage, error: null },
        ],
      },
    );

    const result = await buildUserDataExport('user-1');

    expect(result.format).toBe('fam-user-export-v1');
    expect(result.profile).toEqual({ id: 'user-1' });
    expect(result.aiConsent).toBeNull();
    expect(result.childProfiles).toEqual([{ id: 'child-1' }]);
    expect(result.householdMemberships).toEqual([{ id: 'membership-1' }]);
    expect(result.foodEntries).toHaveLength(1001);
    expect(result.foodEntries.at(-1)).toEqual({ id: 'food-1000' });
    expect(mockRanges).toContainEqual({ table: 'food_entries', from: 0, to: 999 });
    expect(mockRanges).toContainEqual({ table: 'food_entries', from: 1000, to: 1999 });
    expect(result.exportedAt).toMatch(/^\d{4}-\d\d-\d\dT/);
  });

  it.each([null, '2026-12-20T11:00:00Z'])(
    'exports the consent record with revoked_at %s',
    async (revoked_at) => {
      const record = {
        user_id: 'user-1',
        consent_version: 1,
        granted_at: '2026-12-19T10:00:00Z',
        revoked_at,
      } satisfies Database['public']['Tables']['ai_consents']['Row'];
      configureSupabaseMock({ ai_consents: { data: record, error: null } });
      expect((await buildUserDataExport('user-1')).aiConsent).toEqual(record);
    },
  );

  it('uses empty arrays when child or membership data is null', async () => {
    configureSupabaseMock({
      child_profiles: { data: null, error: null },
      household_members: { data: null, error: null },
    });

    const result = await buildUserDataExport('user-1');

    expect(result.childProfiles).toEqual([]);
    expect(result.householdMemberships).toEqual([]);
  });

  it.each([
    ['profile', 'profiles'],
    ['AI consent', 'ai_consents'],
    ['child profile', 'child_profiles'],
    ['household membership', 'household_members'],
    ['paged table', 'user_goals'],
  ] as const)('throws the %s query error', async (_label, table) => {
    const failure = new Error(`${table} failed`);
    if (table === 'user_goals') {
      configureSupabaseMock({}, { user_goals: [{ data: null, error: failure }] });
    } else {
      configureSupabaseMock({ [table]: { data: null, error: failure } });
    }

    await expect(buildUserDataExport('user-1')).rejects.toBe(failure);
  });

  it('stops immediately on an empty page and exports an absent profile as null', async () => {
    configureSupabaseMock(
      { profiles: { data: null, error: null } },
      { user_goals: [{ data: null, error: null }] },
    );

    const result = await buildUserDataExport('user-1');

    expect(result.profile).toBeNull();
    expect(result.goals).toEqual([]);
    expect(mockRanges.filter((range) => range.table === 'user_goals')).toHaveLength(1);
  });

  it('paginates gamification_private_source_outcomes_v across multiple pages', async () => {
    const firstPage = Array.from({ length: 1000 }, (_, index) => ({ id: `outcome-${index}` }));
    const lastPage = [{ id: 'outcome-1000' }];
    configureSupabaseMock(
      {},
      {
        gamification_private_source_outcomes_v: [
          { data: firstPage, error: null },
          { data: lastPage, error: null },
        ],
      },
    );

    const result = await buildUserDataExport('user-1');

    expect(result.gamification.privateSourceOutcomes).toHaveLength(1001);
    expect(result.gamification.privateSourceOutcomes.at(-1)).toEqual({ id: 'outcome-1000' });
    expect(mockRanges).toContainEqual({
      table: 'gamification_private_source_outcomes_v',
      from: 0,
      to: 999,
    });
    expect(mockRanges).toContainEqual({
      table: 'gamification_private_source_outcomes_v',
      from: 1000,
      to: 1999,
    });
  });
});
