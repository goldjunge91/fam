import { GAMIFICATION_SOURCE_REVERSE_STATES } from '../../../src/features/gamification/domain/contracts';

export const MATRIX_STATUS_VALUES = [
  'implemented',
  'local-contract',
  'static-only',
  'not-executed',
  'not-applicable',
] as const;
export type MatrixStatus = (typeof MATRIX_STATUS_VALUES)[number];

export const EVIDENCE_TYPES = ['schema', 'rls', 'sqlite', 'syncReconciliation', 'query'] as const;
export type EvidenceType = (typeof EVIDENCE_TYPES)[number];

export interface EvidenceReferences {
  readonly schema: readonly string[];
  readonly rls: readonly string[];
  readonly sqlite: readonly string[];
  readonly syncReconciliation: readonly string[];
  readonly query: readonly string[];
}

export interface LocalFirstBoundary {
  readonly scope: string;
  readonly outbox: string;
  readonly push: string;
  readonly pull: string;
  readonly realtime: string;
  readonly query: string;
  readonly reconciliation: string;
}

export interface HandoffRow {
  readonly id: `X-${string}`;
  readonly primaryBead: string;
  readonly supporters: readonly string[];
  readonly requirements: readonly string[];
  readonly designSections: readonly string[];
  readonly primaryPaths: readonly string[];
  readonly evidence: EvidenceReferences;
  readonly testCommand: string;
  readonly remainingQuestion: string;
  readonly status: MatrixStatus;
  readonly statusRule: string;
  readonly crossAudit: string;
  readonly domainRows: readonly string[];
  readonly architectureRows: readonly string[];
  readonly localFirst: LocalFirstBoundary;
}

export interface TraceabilityRow {
  readonly id: `D-${string}` | `A-${string}`;
  readonly surface: string;
  readonly primaryBead: string;
  readonly supporters: readonly string[];
  readonly requirements: readonly string[];
  readonly designSections: readonly string[];
  readonly primaryPaths: readonly string[];
  readonly evidence: EvidenceReferences;
  readonly evidenceTypes: readonly EvidenceType[];
  readonly testCommand: string;
  readonly remainingQuestion: string;
  readonly status: MatrixStatus;
  readonly statusRule: string;
  readonly crossAudit: string;
  readonly handoffs: readonly string[];
  readonly localFirst: LocalFirstBoundary;
}

export interface SharedOwnerRow {
  readonly surface: string;
  readonly primaryBead: string;
  readonly paths: readonly string[];
  readonly exclusiveSymbols: readonly string[];
  readonly boundary: string;
}

const ROOT = '/Volumes/Programme/github/family_app/fam';
const absolute = (path: string): string => `${ROOT}/${path}`;

export const CANONICAL_LOCAL_EVIDENCE_PATHS = Object.freeze({
  'X-01': absolute('src/lib/db/schemas/cooking-sessions.ts'),
  'X-02': absolute('src/lib/db/schemas/shopping.ts'),
  'X-03': absolute('src/lib/db/schemas/meal-planner.ts'),
  'X-04': absolute('src/lib/db/schemas/inventory.ts'),
  'X-05': absolute('src/lib/db/schemas/recipes.ts'),
  'X-06': absolute('src/lib/db/schemas/tracking.ts'),
} as const);

const allStatusesRule =
  'Use implemented only after the exact evidence command passes on the current manifest; use local-contract for pure domain evidence, static-only for inspected static evidence, not-executed for missing or unrun evidence, and not-applicable only with an explicit reason.';

function boundary(
  scope: string,
  outbox: string,
  push: string,
  pull: string,
  realtime: string,
  query: string,
  reconciliation: string,
): LocalFirstBoundary {
  return Object.freeze({ scope, outbox, push, pull, realtime, query, reconciliation });
}

const SOURCE_HOUSEHOLD_BOUNDARY = boundary(
  'Household source evidence and outcome scope.',
  'Source evidence and one operation enter the existing Outbox atomically.',
  'One source RPC uses the existing command boundary and operation ID.',
  'Pull authoritative source state by Household scope and source revision.',
  'Realtime only triggers Pull and invalidation.',
  'Invalidate the source and affected projection query keys.',
  'Keep Source Evidence after projection failure and reconcile by revision.',
);
const SOURCE_ACCOUNT_BOUNDARY = boundary(
  'Account source evidence and private outcome scope.',
  'Whole-Log evidence and operation enter the account Outbox atomically.',
  'The private Source RPC uses the existing command boundary and operation ID.',
  'Pull authoritative private state by Account scope and source revision.',
  'Use Account Pull; never place private rows in Household channels.',
  'Invalidate private Meal Log and personal projection query keys.',
  'Reconcile only confirmed Personal Participation intervals.',
);
const PARTICIPATION_BOUNDARY = boundary(
  'Account or account-household Participation scope.',
  'Persist the local pending overlay before queueing its operation.',
  'Push Enable, Disable and Re-enable through the single command boundary.',
  'Pull server revision and effective time independently per key.',
  'Realtime accelerates Account Pull and never orders revisions.',
  'Invalidate the matching Participation and projection prefixes.',
  'Use only server-confirmed intervals for later Source Outcomes.',
);
const ACCOUNT_PROJECTION_BOUNDARY = boundary(
  'Account-owned projection scope.',
  'Projections are server-folded and never direct Outbox rows.',
  'Push only source or command operations, never derived writes.',
  'Pull authoritative projection revision and state.',
  'Realtime only accelerates Pull and Query invalidation.',
  'Invalidate personal projection keys after every changed input.',
  'Fold confirmed sources, Participation intervals and frozen snapshots idempotently.',
);
const HOUSEHOLD_PROJECTION_BOUNDARY = boundary(
  'Household aggregate scope with active membership and Participation.',
  'Household projections are server-folded and never direct Outbox rows.',
  'Push only source or admin-command operations.',
  'Pull minimized aggregate rows by Household scope.',
  'Realtime only accelerates Pull and Query invalidation.',
  'Invalidate Household progress and challenge prefixes.',
  'Never expose actor identity and retain terminal frozen snapshots.',
);
const LIFECYCLE_BOUNDARY = boundary(
  'Account-owned and Household-owned lifecycle scopes remain separate.',
  'Reset, delete and sign-out operations use existing account lifecycle queues.',
  'Lifecycle RPCs own cleanup order; no direct derived writes.',
  'Pull reset revision and membership before local purge.',
  'Realtime only signals the authoritative lifecycle refresh.',
  'Invalidate all changed personal and Household query prefixes.',
  'Reverse links before deletion and preserve data required by the retention contract.',
);
const UI_BOUNDARY = boundary(
  'Visible state is gated by Participation and projection status.',
  'UI actions queue commands through existing mutation boundaries.',
  'Push command results and invalidate affected queries.',
  'Pull confirmed, provisional and rejected states.',
  'Realtime only triggers Pull and invalidation.',
  'Use the established React Query prefixes and local UI state only for presentation.',
  'Keep Source Domain success independent from feedback or projection failure.',
);
const TIME_RECOVERY_BOUNDARY = boundary(
  'Account and Household timezone histories plus server recovery jobs.',
  'Persist recoverable Source Evidence before any projection sub-block.',
  'Retry the same Operation ID and payload through the single command boundary.',
  'Pull authoritative timezone, source and projection revisions.',
  'Realtime only accelerates Pull and never determines correctness.',
  'Invalidate time-sensitive projections after reconciliation.',
  'Apply IANA effective-time rules and retry pending projections idempotently.',
);

const HANDOFFS: readonly HandoffRow[] = [
  {
    id: 'X-01',
    primaryBead: 'fam-hrci',
    supporters: ['fam-fzdc', 'fam-2j83', 'fam-gqde'],
    requirements: ['R1', 'R2', 'R19', 'R20', 'R22'],
    designSections: ['§§4', '5', '6.1', '11-15', '22-24'],
    primaryPaths: [
      absolute('src/features/recipes/domain/cooking-session.ts'),
      absolute('src/features/recipes/screens/cooking-mode-screen.tsx'),
      absolute('supabase/schemas/34_gamification_cooking.sql'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/34_gamification_cooking.sql')],
      rls: [absolute('supabase/tests/gamification-cooking.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/cooking-sessions.ts')],
      syncReconciliation: [absolute('src/lib/sync/gamification-convergence.integration.test.ts')],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/recipes/domain/cooking-session.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-cooking.test.sql')}`,
    remainingQuestion: 'RPC, Recovery, Pull und Zwei-Geräte-Konvergenz bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-01/A-01',
    domainRows: ['D-01'],
    architectureRows: ['A-01'],
    localFirst: SOURCE_HOUSEHOLD_BOUNDARY,
  },
  {
    id: 'X-02',
    primaryBead: 'fam-mxzm',
    supporters: ['fam-fzdc', 'fam-2j83', 'fam-gqde'],
    requirements: ['R1', 'R3', 'R19', 'R20', 'R22'],
    designSections: ['§§4', '5', '6.2', '11-15'],
    primaryPaths: [
      absolute('src/features/shopping-list/domain-logik/shopping-run.ts'),
      absolute('supabase/schemas/36_gamification_shopping.sql'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/36_gamification_shopping.sql')],
      rls: [absolute('supabase/tests/gamification-shopping.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/shopping.ts')],
      syncReconciliation: [absolute('src/lib/sync/gamification-convergence.integration.test.ts')],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/shopping-list/domain-logik/shopping-run.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-shopping.test.sql')}`,
    remainingQuestion: 'Vollständiger Digest, Remote-Command und Recovery bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-02/A-02',
    domainRows: ['D-02'],
    architectureRows: ['A-02'],
    localFirst: SOURCE_HOUSEHOLD_BOUNDARY,
  },
  {
    id: 'X-03',
    primaryBead: 'fam-6vov',
    supporters: ['fam-fzdc', 'fam-2j83', 'fam-gqde'],
    requirements: ['R1', 'R4', 'R17', 'R19', 'R20', 'R22'],
    designSections: ['§§4', '5.1', '6.3', '11-15', '19'],
    primaryPaths: [
      absolute('src/features/meal-planner/meal-plan-command.ts'),
      absolute('src/features/meal-planner/use-meal-plans.ts'),
      absolute('supabase/schemas/14_meal_plans.sql'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/14_meal_plans.sql')],
      rls: [absolute('supabase/tests/12_meal_plan_completion.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/meal-planner.ts')],
      syncReconciliation: [absolute('src/lib/sync/gamification-convergence.integration.test.ts')],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/meal-planner/meal-plan-command.test.ts')}; bun run test:db ${absolute('supabase/tests/12_meal_plan_completion.test.sql')}`,
    remainingQuestion: 'Pending-Key, serverautoritatives ID und Reopen/Restore bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-03/A-03',
    domainRows: ['D-03'],
    architectureRows: ['A-03'],
    localFirst: SOURCE_HOUSEHOLD_BOUNDARY,
  },
  {
    id: 'X-04',
    primaryBead: 'fam-xdyu',
    supporters: ['fam-fzdc', 'fam-2j83', 'fam-gqde'],
    requirements: ['R1', 'R5', 'R19', 'R20', 'R22'],
    designSections: ['§§4', '5.1', '6.4', '11-15'],
    primaryPaths: [
      absolute('src/features/inventory/domain/consume-contract.ts'),
      absolute('src/features/inventory/use-inventory-mutations.ts'),
      absolute('supabase/schemas/08_inventory.sql'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/08_inventory.sql')],
      rls: [absolute('supabase/tests/32_inventory_consume_atomic.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/inventory.ts')],
      syncReconciliation: [absolute('src/lib/sync/gamification-convergence.integration.test.ts')],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/inventory/domain/consume-contract.test.ts')}; bun run test:db ${absolute('supabase/tests/32_inventory_consume_atomic.test.sql')}`,
    remainingQuestion: 'Gamification-Command, Projection und Recovery bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-04/A-04',
    domainRows: ['D-04'],
    architectureRows: ['A-04'],
    localFirst: SOURCE_HOUSEHOLD_BOUNDARY,
  },
  {
    id: 'X-05',
    primaryBead: 'fam-evls',
    supporters: ['fam-fzdc', 'fam-2j83', 'fam-gqde'],
    requirements: ['R1', 'R6', 'R17', 'R19', 'R20', 'R22'],
    designSections: ['§§4', '5.1', '6.5', '11-15'],
    primaryPaths: [
      absolute('src/features/recipes/domain/recipe-publication.ts'),
      absolute('src/features/recipes/hooks/use-recipes.ts'),
      absolute('supabase/schemas/35_gamification_recipe.sql'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/35_gamification_recipe.sql')],
      rls: [absolute('supabase/tests/gamification-recipe.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/recipes.ts')],
      syncReconciliation: [absolute('src/lib/sync/gamification-convergence.integration.test.ts')],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/recipes/domain/recipe-publication.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-recipe.test.sql')}`,
    remainingQuestion: 'Vollständiger Snapshot-Digest, Publish-RPC und RLS bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-05/A-05',
    domainRows: ['D-05'],
    architectureRows: ['A-05'],
    localFirst: SOURCE_HOUSEHOLD_BOUNDARY,
  },
  {
    id: 'X-06',
    primaryBead: 'fam-4w37',
    supporters: ['fam-fzdc', 'fam-2j83', 'fam-ghw2', 'fam-gqde'],
    requirements: ['R1', 'R7', 'R17', 'R19', 'R22'],
    designSections: ['§§4', '5.1', '6.6', '11-15', '17'],
    primaryPaths: [
      absolute('src/features/calorie-tracking/domain/meal-log.ts'),
      absolute('src/features/calorie-tracking/api.ts'),
      absolute('supabase/schemas/09_tracking.sql'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/09_tracking.sql')],
      rls: [absolute('supabase/tests/44_private_meal_log.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/tracking.ts')],
      syncReconciliation: [absolute('src/lib/sync/gamification-convergence.integration.test.ts')],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/calorie-tracking/domain/meal-log.test.ts')} ${absolute('src/features/calorie-tracking/meal-log-api.test.ts')}; bun run test:db ${absolute('supabase/tests/44_private_meal_log.test.sql')}`,
    remainingQuestion:
      'Direct-Entry-Bypass, Local-first und Reset-versus-Account-Löschung bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-06/A-06',
    domainRows: ['D-06'],
    architectureRows: ['A-06'],
    localFirst: SOURCE_ACCOUNT_BOUNDARY,
  },
  {
    id: 'X-07',
    primaryBead: 'fam-2j83',
    supporters: ['fam-huka', 'fam-fzdc', 'fam-jouk', 'fam-gqde'],
    requirements: ['R1', 'R8', 'R19', 'R20'],
    designSections: ['§§5.2-5.4', '7', '11-15', '20'],
    primaryPaths: [
      absolute('supabase/schemas/32_gamification_participation.sql'),
      absolute('src/lib/db/schemas/gamification.ts'),
      absolute('src/features/gamification/domain/participation.test.ts'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/32_gamification_participation.sql')],
      rls: [absolute('supabase/tests/gamification-participation.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [
        absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts'),
      ],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/gamification/domain/participation.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-participation.test.sql')}`,
    remainingQuestion: 'Server-Revision, Effective-At und UI-Gate bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-07/A-07',
    domainRows: ['D-07'],
    architectureRows: ['A-07'],
    localFirst: PARTICIPATION_BOUNDARY,
  },
  {
    id: 'X-08',
    primaryBead: 'fam-2j83',
    supporters: ['fam-fzdc', 'fam-jouk', 'fam-gqde'],
    requirements: ['R1', 'R8', 'R13', 'R17', 'R19', 'R20'],
    designSections: ['§§7', '16-17', '19'],
    primaryPaths: [
      absolute('supabase/schemas/32_gamification_participation.sql'),
      absolute('src/lib/sync/household-membership-realtime.ts'),
      absolute('src/lib/db/schemas/gamification.ts'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/32_gamification_participation.sql')],
      rls: [absolute('supabase/tests/gamification-membership.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [absolute('src/lib/sync/household-membership-realtime.test.ts')],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/lib/sync/household-membership-realtime.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-membership.test.sql')}`,
    remainingQuestion: 'DELETE/UPDATE, Purge und Rejoin bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-08/A-08',
    domainRows: ['D-08'],
    architectureRows: ['A-08'],
    localFirst: PARTICIPATION_BOUNDARY,
  },
  {
    id: 'X-09',
    primaryBead: 'fam-vuj5',
    supporters: ['fam-huka', 'fam-2j83', 'fam-fzdc', 'fam-gqde'],
    requirements: ['R9', 'R17', 'R19', 'R20'],
    designSections: ['§§8-9', '12-15', '19'],
    primaryPaths: [
      absolute('supabase/schemas/30_gamification.sql'),
      absolute('src/lib/db/schemas/gamification.ts'),
      absolute('src/features/gamification/domain/xp.test.ts'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/30_gamification.sql')],
      rls: [absolute('supabase/tests/gamification-projections.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [
        absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts'),
      ],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/gamification/domain/xp.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-projections.test.sql')}`,
    remainingQuestion: 'XP-Fold, Revision und Pull bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-09/A-09',
    domainRows: ['D-09'],
    architectureRows: ['A-09'],
    localFirst: ACCOUNT_PROJECTION_BOUNDARY,
  },
  {
    id: 'X-10',
    primaryBead: 'fam-vuj5',
    supporters: ['fam-huka', 'fam-ghw2', 'fam-jouk', 'fam-gqde'],
    requirements: ['R10', 'R16', 'R17', 'R19', 'R20'],
    designSections: ['§§8-9', '18-20'],
    primaryPaths: [
      absolute('supabase/schemas/30_gamification.sql'),
      absolute('src/features/gamification/domain/achievements.test.ts'),
      absolute('src/features/gamification/celebration.ts'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/30_gamification.sql')],
      rls: [absolute('supabase/tests/gamification-projections.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [
        absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts'),
      ],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/gamification/domain/achievements.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-projections.test.sql')}`,
    remainingQuestion: 'Re-unlock-Marker und State-Pull bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-09/A-10',
    domainRows: ['D-09'],
    architectureRows: ['A-10'],
    localFirst: ACCOUNT_PROJECTION_BOUNDARY,
  },
  {
    id: 'X-11',
    primaryBead: 'fam-vuj5',
    supporters: ['fam-2j83', 'fam-fzdc', 'fam-jouk', 'fam-gqde'],
    requirements: ['R14', 'R19', 'R20', 'R22'],
    designSections: ['§§10-15', '20'],
    primaryPaths: [
      absolute('supabase/schemas/30_gamification.sql'),
      absolute('src/features/gamification/streak.ts'),
      absolute('src/features/gamification/streak.test.ts'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/30_gamification.sql')],
      rls: [absolute('supabase/tests/gamification-streak.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [
        absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts'),
      ],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/gamification/streak.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-streak.test.sql')}`,
    remainingQuestion: 'Active-Day-Fold, Legacy-Grenze und Multi-Device-Konvergenz bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-10/A-11',
    domainRows: ['D-10'],
    architectureRows: ['A-11'],
    localFirst: ACCOUNT_PROJECTION_BOUNDARY,
  },
  {
    id: 'X-12',
    primaryBead: 'fam-vuj5',
    supporters: ['fam-2j83', 'fam-ghw2', 'fam-gqde'],
    requirements: ['R14', 'R18', 'R19', 'R20'],
    designSections: ['§§10.2', '15', '17', '20'],
    primaryPaths: [
      absolute('supabase/schemas/30_gamification.sql'),
      absolute('src/lib/db/schemas/gamification.ts'),
      absolute('src/features/gamification/domain/protection.test.ts'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/30_gamification.sql')],
      rls: [absolute('supabase/tests/gamification-streak.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [
        absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts'),
      ],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/gamification/domain/protection.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-streak.test.sql')}`,
    remainingQuestion: 'IANA-Monat, Limits und Reset bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-10/A-12',
    domainRows: ['D-10'],
    architectureRows: ['A-12'],
    localFirst: ACCOUNT_PROJECTION_BOUNDARY,
  },
  {
    id: 'X-13',
    primaryBead: 'fam-ghw2',
    supporters: ['fam-vuj5', 'fam-fzdc', 'fam-gqde'],
    requirements: ['R14', 'R15', 'R18', 'R19', 'R20'],
    designSections: ['§§10.3', '16-18'],
    primaryPaths: [
      absolute('supabase/schemas/43_gamification_lifecycle.sql'),
      absolute('src/features/gamification/streak.ts'),
      absolute('src/features/gamification/domain/legacy.test.ts'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/43_gamification_lifecycle.sql')],
      rls: [absolute('supabase/tests/gamification-property-17-lifecycle-retention.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [
        absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts'),
      ],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/gamification/domain/legacy.test.ts')} ${absolute('src/features/dashboard/components/streak-dashboard-card-seal.test.tsx')}; bun run test:db ${absolute('supabase/tests/gamification-property-17-lifecycle-retention.test.sql')}`,
    remainingQuestion: 'Import/Restart, Decision-Reuse und Cleanup bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-10/A-13',
    domainRows: ['D-10'],
    architectureRows: ['A-13'],
    localFirst: LIFECYCLE_BOUNDARY,
  },
  {
    id: 'X-14',
    primaryBead: 'fam-7n4e',
    supporters: ['fam-vuj5', 'fam-2j83', 'fam-fzdc', 'fam-gqde'],
    requirements: ['R11', 'R17', 'R19', 'R20', 'R21'],
    designSections: ['§§5.2', '9.5', '9.7', '12', '15'],
    primaryPaths: [
      absolute('supabase/schemas/30_gamification.sql'),
      absolute('src/features/gamification/domain/challenges.test.ts'),
      absolute('src/lib/db/schemas/gamification.ts'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/30_gamification.sql')],
      rls: [absolute('supabase/tests/gamification-challenges.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [
        absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts'),
      ],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/gamification/domain/challenges.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-challenges.test.sql')}`,
    remainingQuestion: '[start,end), Freeze, Reversal und Restoration bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-11/A-14',
    domainRows: ['D-11'],
    architectureRows: ['A-14'],
    localFirst: ACCOUNT_PROJECTION_BOUNDARY,
  },
  {
    id: 'X-15',
    primaryBead: 'fam-7n4e',
    supporters: ['fam-huka', 'fam-2j83', 'fam-fzdc', 'fam-gqde'],
    requirements: ['R12', 'R13', 'R17', 'R19', 'R20'],
    designSections: ['§§9.6-9.7', '12', '15', '19'],
    primaryPaths: [
      absolute('supabase/schemas/30_gamification.sql'),
      absolute('src/features/gamification/domain/household-progress.test.ts'),
      absolute('src/lib/db/schemas/gamification.ts'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/30_gamification.sql')],
      rls: [absolute('supabase/tests/gamification-challenges.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [
        absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts'),
      ],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/gamification/domain/household-progress.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-challenges.test.sql')}`,
    remainingQuestion: 'Admin, Privacy und Aggregate-Pull bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-11/A-15',
    domainRows: ['D-11'],
    architectureRows: ['A-15'],
    localFirst: HOUSEHOLD_PROJECTION_BOUNDARY,
  },
  {
    id: 'X-16',
    primaryBead: 'fam-9dmn',
    supporters: [
      'fam-huka',
      'fam-2j83',
      'fam-fzdc',
      'fam-hrci',
      'fam-mxzm',
      'fam-6vov',
      'fam-xdyu',
      'fam-evls',
      'fam-4w37',
      'fam-vuj5',
      'fam-jouk',
      'fam-gqde',
    ],
    requirements: ['R17', 'R19', 'R21', 'R22'],
    designSections: ['§§1', '5', '6', '9', '11-15', '19-21'],
    primaryPaths: [
      absolute('src/features/gamification/domain/contracts.ts'),
      absolute('.kiro/specs/gamification/acceptance-matrix.ts'),
      absolute('supabase/schemas/30_gamification.sql'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/30_gamification.sql')],
      rls: [absolute('supabase/tests/gamification-exclusions.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [
        absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts'),
      ],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/gamification/domain/exclusions.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-exclusions.test.sql')}`,
    remainingQuestion:
      'Server-Gate, Direct-Writes, History, Child und D-19-Informative-Grenze bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-12/A-16',
    domainRows: ['D-12', 'D-19'],
    architectureRows: ['A-16'],
    localFirst: ACCOUNT_PROJECTION_BOUNDARY,
  },
  {
    id: 'X-17',
    primaryBead: 'fam-huka',
    supporters: ['fam-2j83', 'fam-7n4e', 'fam-ghw2', 'fam-fzdc', 'fam-gqde'],
    requirements: ['R13', 'R17', 'R18', 'R19'],
    designSections: ['§§8', '16-19'],
    primaryPaths: [
      absolute('supabase/schemas/99_privileges.sql'),
      absolute('supabase/schemas/30_gamification.sql'),
      absolute('supabase/tests/gamification-rls.test.sql'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/99_privileges.sql')],
      rls: [absolute('supabase/tests/gamification-rls.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [
        absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts'),
      ],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test:db ${absolute('supabase/tests/gamification-rls.test.sql')}`,
    remainingQuestion:
      'Fremdaccount, Admin, Opt-out, Raw-Evidence und Direct-Write-Denial bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-13/A-17',
    domainRows: ['D-13'],
    architectureRows: ['A-17'],
    localFirst: HOUSEHOLD_PROJECTION_BOUNDARY,
  },
  {
    id: 'X-18',
    primaryBead: 'fam-ghw2',
    supporters: ['fam-fzdc', 'fam-vuj5', 'fam-7n4e', 'fam-jouk', 'fam-gqde'],
    requirements: ['R18', 'R19', 'R22'],
    designSections: ['§§16-18', '20', '23-24'],
    primaryPaths: [
      absolute('supabase/schemas/43_gamification_lifecycle.sql'),
      absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts'),
      absolute('src/features/settings/data-export.test.ts'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/43_gamification_lifecycle.sql')],
      rls: [absolute('supabase/tests/gamification-property-17-lifecycle-retention.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [
        absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts'),
      ],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts')} ${absolute('src/features/settings/data-export.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-property-17-lifecycle-retention.test.sql')}`,
    remainingQuestion:
      'Reset, Delete, Sign-out, Accountwechsel und Export-Reihenfolge bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-14/A-18',
    domainRows: ['D-14'],
    architectureRows: ['A-18'],
    localFirst: LIFECYCLE_BOUNDARY,
  },
  {
    id: 'X-19',
    primaryBead: 'fam-jouk',
    supporters: ['fam-mgoc', 'fam-ghw2', 'fam-fzdc', 'fam-vuj5', 'fam-gqde'],
    requirements: ['R8', 'R13', 'R16', 'R19', 'R22'],
    designSections: ['§§7', '11', '18', '20', '21-24'],
    primaryPaths: [
      absolute('src/features/gamification/gamification-screen.tsx'),
      absolute('src/lib/storage/installation-feedback-store.test.ts'),
      absolute('src/lib/sync/realtime.ts'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/30_gamification.sql')],
      rls: [absolute('supabase/tests/gamification-rls.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [
        absolute('src/lib/sync/gamification-lifecycle-sync.integration.test.ts'),
      ],
      query: [absolute('src/features/gamification/gamification-screen.test.tsx')],
    },
    testCommand: `bun run test ${absolute('src/features/gamification/gamification-screen.test.tsx')} ${absolute('src/lib/storage/installation-feedback-store.test.ts')}; bun run test ${absolute('src/features/gamification/screens/gamification-setup-screen.test.tsx')}`,
    remainingQuestion:
      'Flags, vier Zustände, Accessibility, Invalidierung und Marker bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-15/A-19',
    domainRows: ['D-15', 'D-18'],
    architectureRows: ['A-19'],
    localFirst: UI_BOUNDARY,
  },
  {
    id: 'X-20',
    primaryBead: 'fam-2j83',
    supporters: ['fam-fzdc', 'fam-huka', 'fam-vuj5', 'fam-ghw2', 'fam-gqde'],
    requirements: ['R1', 'R8', 'R19', 'R20', 'R22'],
    designSections: ['§§4.2', '5.4', '7.3', '13-15', '23-24'],
    primaryPaths: [
      absolute('src/features/gamification/domain/payload-digest.ts'),
      absolute('src/features/gamification/domain/contracts.ts'),
      absolute('supabase/schemas/31_gamification_commands.sql'),
    ],
    evidence: {
      schema: [absolute('supabase/schemas/31_gamification_commands.sql')],
      rls: [absolute('supabase/tests/gamification-recovery.test.sql')],
      sqlite: [absolute('src/lib/db/schemas/gamification.ts')],
      syncReconciliation: [absolute('src/lib/sync/gamification-recovery.integration.test.ts')],
      query: [absolute('src/lib/sync/gamification-query-invalidation.test.ts')],
    },
    testCommand: `bun run test ${absolute('src/features/gamification/domain/payload-digest.test.ts')} ${absolute('src/features/gamification/domain/reconciliation.test.ts')}; bun run test:db ${absolute('supabase/tests/gamification-recovery.test.sql')}`,
    remainingQuestion: 'IANA, SQL/TS-Digest, Savepoint, Job und Retry bleiben offen.',
    status: 'not-executed',
    statusRule: allStatusesRule,
    crossAudit: 'D-16/A-20',
    domainRows: ['D-16', 'D-17'],
    architectureRows: ['A-20'],
    localFirst: TIME_RECOVERY_BOUNDARY,
  },
];

export const HANDOFF_MATRIX = HANDOFFS;

function traceabilityRow(
  id: TraceabilityRow['id'],
  surface: string,
  handoffId: HandoffRow['id'],
  primaryBead: string,
  additionalHandoffs: readonly HandoffRow['id'][] = [],
): TraceabilityRow {
  const handoffIds = [handoffId, ...additionalHandoffs];
  const handoff = HANDOFF_MATRIX.find((candidate) => candidate.id === handoffId);
  if (!handoff) {
    throw new Error(`Missing handoff ${handoffId}`);
  }
  return Object.freeze({
    id,
    surface,
    primaryBead,
    supporters: handoff.supporters,
    requirements: handoff.requirements,
    designSections: handoff.designSections,
    primaryPaths: handoff.primaryPaths,
    evidence: handoff.evidence,
    evidenceTypes: EVIDENCE_TYPES,
    testCommand: handoff.testCommand,
    remainingQuestion: handoff.remainingQuestion,
    status: handoff.status,
    statusRule: handoff.statusRule,
    crossAudit: handoffId,
    handoffs: handoffIds,
    localFirst: handoff.localFirst,
  });
}

export const DOMAIN_MATRIX: readonly TraceabilityRow[] = [
  traceabilityRow('D-01', 'Cooking Session qualification and counteraction', 'X-01', 'fam-hrci'),
  traceabilityRow('D-02', 'Shopping Run qualification and counteraction', 'X-02', 'fam-mxzm'),
  traceabilityRow('D-03', 'Meal Plan completion identity and reopen', 'X-03', 'fam-6vov'),
  traceabilityRow('D-04', 'Inventory consume reason and Undo/Redo', 'X-04', 'fam-xdyu'),
  traceabilityRow('D-05', 'Recipe publication qualification and withdraw', 'X-05', 'fam-evls'),
  traceabilityRow('D-06', 'Private Meal Log ownership and child exclusion', 'X-06', 'fam-4w37'),
  traceabilityRow('D-07', 'Personal Participation intervals', 'X-07', 'fam-2j83'),
  traceabilityRow('D-08', 'Household Participation pair scope', 'X-08', 'fam-2j83'),
  traceabilityRow('D-09', 'XP and Achievement source folds', 'X-09', 'fam-vuj5', ['X-10']),
  traceabilityRow('D-10', 'Streak, Protection and Legacy anchor', 'X-11', 'fam-vuj5', [
    'X-12',
    'X-13',
  ]),
  traceabilityRow('D-11', 'Private and Household Challenge snapshots', 'X-14', 'fam-7n4e', [
    'X-15',
  ]),
  traceabilityRow('D-12', 'Excluded inputs and anti-farming rules', 'X-16', 'fam-9dmn'),
  traceabilityRow('D-13', 'Ownership, scope and privacy semantics', 'X-17', 'fam-huka'),
  traceabilityRow('D-14', 'Lifecycle, reset, delete and export rules', 'X-18', 'fam-ghw2'),
  traceabilityRow('D-15', 'Rollout, Participation gate and feedback', 'X-19', 'fam-jouk'),
  traceabilityRow('D-16', 'Occurred At, IANA day and digest rules', 'X-20', 'fam-2j83'),
  traceabilityRow('D-17', 'Recovery handoff after projection failure', 'X-20', 'fam-2j83'),
  traceabilityRow('D-18', 'Open feedback and import product decisions', 'X-19', 'fam-jouk'),
  traceabilityRow('D-19', 'Closed source list and unsupported inputs', 'X-16', 'fam-9dmn'),
];

export const ARCHITECTURE_MATRIX: readonly TraceabilityRow[] = [
  traceabilityRow('A-01', 'Cooking RPC, Entity, Outbox, Pull and Recovery', 'X-01', 'fam-hrci'),
  traceabilityRow('A-02', 'Shopping Run RPC, Entity, Pull and Recovery', 'X-02', 'fam-mxzm'),
  traceabilityRow('A-03', 'Meal Plan Pending ID, Projection and Pull', 'X-03', 'fam-6vov'),
  traceabilityRow('A-04', 'Inventory Consume Projection and Recovery', 'X-04', 'fam-xdyu'),
  traceabilityRow('A-05', 'Recipe Publication RPC, RLS and Pull', 'X-05', 'fam-evls'),
  traceabilityRow('A-06', 'Private Meal Log Local-first and RLS', 'X-06', 'fam-4w37'),
  traceabilityRow('A-07', 'Personal Participation Command and UI gate', 'X-07', 'fam-2j83'),
  traceabilityRow('A-08', 'Household Participation Membership and Purge', 'X-08', 'fam-2j83'),
  traceabilityRow('A-09', 'XP Ledger Revision and Pull', 'X-09', 'fam-vuj5'),
  traceabilityRow('A-10', 'Achievement Fold, Reversal and Feedback', 'X-10', 'fam-vuj5'),
  traceabilityRow('A-11', 'Confirmed Active-Day and Streak fold', 'X-11', 'fam-vuj5'),
  traceabilityRow('A-12', 'Protection fold, timezone and reset', 'X-12', 'fam-vuj5'),
  traceabilityRow('A-13', 'Legacy migration, cleanup and later devices', 'X-13', 'fam-ghw2'),
  traceabilityRow('A-14', 'Private Challenge command, freeze and pull', 'X-14', 'fam-7n4e'),
  traceabilityRow('A-15', 'Household Challenge admin, freeze and privacy', 'X-15', 'fam-7n4e'),
  traceabilityRow('A-16', 'Exclusions, direct writes and projection gates', 'X-16', 'fam-9dmn'),
  traceabilityRow('A-17', 'Ownership, RLS, grants and views', 'X-17', 'fam-huka'),
  traceabilityRow('A-18', 'Lifecycle, account switch and export', 'X-18', 'fam-ghw2'),
  traceabilityRow('A-19', 'Flags, UI states, invalidation and feedback', 'X-19', 'fam-jouk'),
  traceabilityRow('A-20', 'Time, digest parity and recovery worker', 'X-20', 'fam-2j83'),
];

export const REVERSE_STATE_MATRIX = Object.freeze(
  GAMIFICATION_SOURCE_REVERSE_STATES.map((transition) => ({
    ...transition,
    appliesTo: 'all six source types' as const,
  })),
);

export const SHARED_OWNER_MATRIX: readonly SharedOwnerRow[] = [
  {
    surface: 'command-ledger',
    primaryBead: 'fam-2j83',
    paths: [
      absolute('supabase/schemas/31_gamification_commands.sql'),
      absolute('src/features/gamification/domain/command.ts'),
    ],
    exclusiveSymbols: [
      'gamification_command_results',
      'gamification_source_operations',
      'gamification_projection_jobs',
      'apply_gamification_command',
    ],
    boundary:
      'No Source, Projection or Lifecycle Bead creates a second ledger, lock or savepoint boundary.',
  },
  {
    surface: 'sync-register',
    primaryBead: 'fam-fzdc',
    paths: [
      absolute('src/lib/db/types.ts'),
      absolute('src/lib/db/entities.ts'),
      absolute('src/lib/db/schemas/index.ts'),
      absolute('src/lib/sync/push.ts'),
      absolute('src/lib/sync/pull.ts'),
      absolute('src/lib/sync/mirror-write.ts'),
    ],
    exclusiveSymbols: ['Entity', 'ENTITIES', 'ALL_ENTITIES', 'EntityMeta', 'triggerAccountSync'],
    boundary: 'Source Beads deliver one handoff record and do not edit the shared registry.',
  },
  {
    surface: 'realtime',
    primaryBead: 'fam-fzdc',
    paths: [absolute('src/lib/sync/realtime.ts'), absolute('supabase/schemas/90_realtime.sql')],
    exclusiveSymbols: [
      'subscribeHouseholdRealtime',
      'RealtimeRowEvent',
      'query invalidation mapping',
    ],
    boundary: 'Realtime remains a Pull and invalidation hint, never the source of correctness.',
  },
  {
    surface: 'membership-purge',
    primaryBead: 'fam-fzdc',
    paths: [
      absolute('src/lib/sync/household-membership-realtime.ts'),
      absolute('src/app/(app)/_layout.tsx'),
      absolute('src/lib/sync/sync-runner.ts'),
    ],
    exclusiveSymbols: [
      'subscribeHouseholdMembershipRealtime',
      'refreshAccountHouseholdScopes',
      'scope purge',
    ],
    boundary:
      'INSERT, UPDATE and DELETE trigger one authoritative Account Pull and one local purge owner.',
  },
  {
    surface: 'direct-record-activity-callers',
    primaryBead: 'fam-jouk',
    paths: [
      absolute('src/features/recipes/screens/cooking-mode-screen.tsx'),
      absolute('src/features/shopping-list/hooks/use-complete-shopping-run.ts'),
      absolute('src/features/gamification/streak.ts'),
      absolute('src/features/dashboard/components/streak-dashboard-card.tsx'),
    ],
    exclusiveSymbols: ['recordActivity', 'useStreak', 'Source Command caller replacement'],
    boundary:
      'Every direct caller is audited once; Source Commands replace reward side effects without a second registry.',
  },
];

export interface AcceptanceMatrix {
  readonly domain: readonly TraceabilityRow[];
  readonly architecture: readonly TraceabilityRow[];
  readonly handoffs: readonly HandoffRow[];
  readonly reverseStates: typeof REVERSE_STATE_MATRIX;
  readonly sharedOwners: readonly SharedOwnerRow[];
}

export const GAMIFICATION_ACCEPTANCE_MATRIX: AcceptanceMatrix = Object.freeze({
  domain: DOMAIN_MATRIX,
  architecture: ARCHITECTURE_MATRIX,
  handoffs: HANDOFF_MATRIX,
  reverseStates: REVERSE_STATE_MATRIX,
  sharedOwners: SHARED_OWNER_MATRIX,
});

export const ACCEPTANCE_MATRIX = GAMIFICATION_ACCEPTANCE_MATRIX;

function isAbsoluteProjectPath(path: string): boolean {
  return path.startsWith(`${ROOT}/`);
}

function validateEvidence(row: HandoffRow | TraceabilityRow, errors: string[]): void {
  for (const evidenceType of EVIDENCE_TYPES) {
    const paths = row.evidence[evidenceType];
    if (!paths || paths.length === 0 || paths.some((path) => !isAbsoluteProjectPath(path))) {
      errors.push(`${row.id}: evidence ${evidenceType} must contain absolute project paths`);
    }
  }
}

function validateHandoff(row: HandoffRow, errors: string[]): void {
  if (!/^X-\d{2}$/.test(row.id)) errors.push(`${row.id}: invalid X id`);
  if (!/^fam-[a-z0-9]+$/.test(row.primaryBead)) errors.push(`${row.id}: invalid primary Bead`);
  if (row.supporters.length === 0 || new Set(row.supporters).size !== row.supporters.length) {
    errors.push(`${row.id}: supporters must be present and unique`);
  }
  if (row.requirements.length === 0 || row.designSections.length === 0) {
    errors.push(`${row.id}: requirements and design sections are required`);
  }
  if (
    row.primaryPaths.length === 0 ||
    row.primaryPaths.some((path) => !isAbsoluteProjectPath(path))
  ) {
    errors.push(`${row.id}: primary paths must be absolute project paths`);
  }
  validateEvidence(row, errors);
  const canonicalLocalPath =
    CANONICAL_LOCAL_EVIDENCE_PATHS[row.id as keyof typeof CANONICAL_LOCAL_EVIDENCE_PATHS];
  if (
    canonicalLocalPath !== undefined &&
    (row.evidence.sqlite.length !== 1 || row.evidence.sqlite[0] !== canonicalLocalPath)
  ) {
    errors.push(
      `${row.id}: sqlite evidence must use canonical local identity ${canonicalLocalPath}`,
    );
  }
  if (!/^bun run test/.test(row.testCommand))
    errors.push(`${row.id}: exact test command is missing`);
  if (!row.remainingQuestion || !row.statusRule || !row.crossAudit) {
    errors.push(`${row.id}: remaining question, status rule and cross-audit are required`);
  }
  if (!MATRIX_STATUS_VALUES.includes(row.status)) errors.push(`${row.id}: invalid matrix status`);
  if (!/^D-\d{2}\/A-\d{2}$/.test(row.crossAudit)) errors.push(`${row.id}: invalid cross-audit`);
  for (const field of [
    'scope',
    'outbox',
    'push',
    'pull',
    'realtime',
    'query',
    'reconciliation',
  ] as const) {
    if (!row.localFirst[field]) errors.push(`${row.id}: local-first field ${field} is missing`);
  }
  if (row.domainRows.length === 0 || row.architectureRows.length === 0) {
    errors.push(`${row.id}: D/A handoff links are required`);
  }
}

function validateTraceabilityRow(
  row: TraceabilityRow,
  handoffs: readonly HandoffRow[],
  errors: string[],
): void {
  if (!/^D-\d{2}$|^A-\d{2}$/.test(row.id)) errors.push(`${row.id}: invalid D/A id`);
  if (!row.surface || !/^fam-[a-z0-9]+$/.test(row.primaryBead)) {
    errors.push(`${row.id}: surface and primary Bead are required`);
  }
  if (row.supporters.length === 0 || new Set(row.supporters).size !== row.supporters.length) {
    errors.push(`${row.id}: supporters must be present and unique`);
  }
  if (row.requirements.length === 0) errors.push(`${row.id}: requirements are required`);
  if (row.designSections.length === 0) errors.push(`${row.id}: design sections are required`);
  if (row.handoffs.length === 0) errors.push(`${row.id}: at least one X handoff is required`);
  if (JSON.stringify(row.evidenceTypes) !== JSON.stringify(EVIDENCE_TYPES)) {
    errors.push(`${row.id}: all five evidence types are required`);
  }
  if (
    row.primaryPaths.length === 0 ||
    row.primaryPaths.some((path) => !isAbsoluteProjectPath(path))
  ) {
    errors.push(`${row.id}: primary paths must be absolute project paths`);
  }
  validateEvidence(row, errors);
  if (!MATRIX_STATUS_VALUES.includes(row.status)) {
    errors.push(`${row.id}: invalid matrix status`);
  }
  if (row.testCommand.length === 0 || !/^bun run test/.test(row.testCommand)) {
    errors.push(`${row.id}: exact test command is missing`);
  }
  if (!row.remainingQuestion || !row.statusRule || !row.crossAudit) {
    errors.push(`${row.id}: remaining question, status rule and cross-audit are required`);
  }

  for (const handoffId of row.handoffs) {
    const handoff = handoffs.find((candidate) => candidate.id === handoffId);
    if (!handoff) {
      errors.push(`${row.id}: unknown handoff ${handoffId}`);
      continue;
    }
    const reciprocalRows = row.id.startsWith('D-') ? handoff.domainRows : handoff.architectureRows;
    if (!reciprocalRows.includes(row.id)) {
      errors.push(`${row.id}: handoff link ${handoffId} is not reciprocal`);
    }
  }
}

export function validateAcceptanceMatrix(matrix: AcceptanceMatrix): readonly string[] {
  const errors: string[] = [];
  const expectedDomainIds = Array.from(
    { length: 19 },
    (_, index) => `D-${String(index + 1).padStart(2, '0')}`,
  );
  const expectedArchitectureIds = Array.from(
    { length: 20 },
    (_, index) => `A-${String(index + 1).padStart(2, '0')}`,
  );
  const expectedHandoffIds = Array.from(
    { length: 20 },
    (_, index) => `X-${String(index + 1).padStart(2, '0')}`,
  );

  if (JSON.stringify(matrix.domain.map(({ id }) => id)) !== JSON.stringify(expectedDomainIds)) {
    errors.push('D matrix must contain D-01 through D-19 exactly once in order');
  }
  if (
    JSON.stringify(matrix.architecture.map(({ id }) => id)) !==
    JSON.stringify(expectedArchitectureIds)
  ) {
    errors.push('A matrix must contain A-01 through A-20 exactly once in order');
  }
  if (JSON.stringify(matrix.handoffs.map(({ id }) => id)) !== JSON.stringify(expectedHandoffIds)) {
    errors.push('X matrix must contain X-01 through X-20 exactly once in order');
  }

  for (const row of matrix.handoffs) validateHandoff(row, errors);
  for (const row of [...matrix.domain, ...matrix.architecture])
    validateTraceabilityRow(row, matrix.handoffs, errors);

  const domainIds = new Set(matrix.domain.map(({ id }) => id));
  const architectureIds = new Set(matrix.architecture.map(({ id }) => id));
  for (const handoff of matrix.handoffs) {
    for (const domainId of handoff.domainRows) {
      const row = matrix.domain.find(
        (candidate) => candidate.id === (domainId as TraceabilityRow['id']),
      );
      if (
        !domainIds.has(domainId as TraceabilityRow['id']) ||
        !row?.handoffs.includes(handoff.id)
      ) {
        errors.push(`${handoff.id}: domain link ${domainId} is not reciprocal`);
      }
    }
    for (const architectureId of handoff.architectureRows) {
      const row = matrix.architecture.find(
        (candidate) => candidate.id === (architectureId as TraceabilityRow['id']),
      );
      if (
        !architectureIds.has(architectureId as TraceabilityRow['id']) ||
        !row?.handoffs.includes(handoff.id)
      ) {
        errors.push(`${handoff.id}: architecture link ${architectureId} is not reciprocal`);
      }
    }
  }
  for (const row of matrix.domain) {
    if (!matrix.handoffs.some((handoff) => handoff.domainRows.includes(row.id))) {
      errors.push(`${row.id}: no reciprocal X handoff link`);
    }
  }
  for (const row of matrix.architecture) {
    if (!matrix.handoffs.some((handoff) => handoff.architectureRows.includes(row.id))) {
      errors.push(`${row.id}: no reciprocal X handoff link`);
    }
  }
  for (const owner of matrix.sharedOwners) {
    if (
      !/^fam-[a-z0-9]+$/.test(owner.primaryBead) ||
      owner.paths.length === 0 ||
      owner.exclusiveSymbols.length === 0
    ) {
      errors.push(`${owner.surface}: shared owner boundary is incomplete`);
    }
    if (owner.paths.some((path) => !isAbsoluteProjectPath(path))) {
      errors.push(`${owner.surface}: shared owner paths must be absolute project paths`);
    }
  }

  return errors;
}

export function assertAcceptanceMatrix(matrix: AcceptanceMatrix): void {
  const errors = validateAcceptanceMatrix(matrix);
  if (errors.length > 0) {
    throw new Error(`invalid_acceptance_matrix: ${errors.join('; ')}`);
  }
}
