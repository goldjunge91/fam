import {
  type AcceptanceMatrix,
  ARCHITECTURE_MATRIX,
  assertAcceptanceMatrix,
  CANONICAL_LOCAL_EVIDENCE_PATHS,
  DOMAIN_MATRIX,
  EVIDENCE_TYPES,
  GAMIFICATION_ACCEPTANCE_MATRIX,
  HANDOFF_MATRIX,
  MATRIX_STATUS_VALUES,
  SHARED_OWNER_MATRIX,
  validateAcceptanceMatrix,
} from './acceptance-matrix';

describe('Gamification D/A/X acceptance matrix', () => {
  it('contains every required D, A and X row exactly once', () => {
    expect(DOMAIN_MATRIX.map(({ id }) => id)).toEqual(
      Array.from({ length: 19 }, (_, index) => `D-${String(index + 1).padStart(2, '0')}`),
    );
    expect(ARCHITECTURE_MATRIX.map(({ id }) => id)).toEqual(
      Array.from({ length: 20 }, (_, index) => `A-${String(index + 1).padStart(2, '0')}`),
    );
    expect(HANDOFF_MATRIX.map(({ id }) => id)).toEqual(
      Array.from({ length: 20 }, (_, index) => `X-${String(index + 1).padStart(2, '0')}`),
    );
  });

  it('links each D/A row to a handoff and records five evidence paths per handoff', () => {
    expect(validateAcceptanceMatrix(GAMIFICATION_ACCEPTANCE_MATRIX)).toEqual([]);

    for (const row of HANDOFF_MATRIX) {
      expect(row.primaryBead).toMatch(/^fam-[a-z0-9]+$/);
      expect(row.supporters.length).toBeGreaterThan(0);
      expect(new Set(row.supporters).size).toBe(row.supporters.length);
      expect(row.requirements.length).toBeGreaterThan(0);
      expect(row.designSections.length).toBeGreaterThan(0);
      expect(Object.keys(row.evidence)).toEqual(EVIDENCE_TYPES);
      for (const evidenceType of EVIDENCE_TYPES) {
        expect(row.evidence[evidenceType].length).toBeGreaterThan(0);
        expect(
          row.evidence[evidenceType].every((path) =>
            path.startsWith('/Volumes/Programme/github/family_app/fam/'),
          ),
        ).toBe(true);
      }
      expect(row.testCommand).toMatch(/^bun run test/);
      expect(row.remainingQuestion.length).toBeGreaterThan(0);
      expect(MATRIX_STATUS_VALUES).toContain(row.status);
      expect(row.statusRule.length).toBeGreaterThan(0);
      expect(row.crossAudit).toMatch(/^D-\d{2}\/A-\d{2}$/);
      expect(row.localFirst.scope.length).toBeGreaterThan(0);
      expect(row.localFirst.outbox.length).toBeGreaterThan(0);
      expect(row.localFirst.push.length).toBeGreaterThan(0);
      expect(row.localFirst.pull.length).toBeGreaterThan(0);
      expect(row.localFirst.realtime.length).toBeGreaterThan(0);
      expect(row.localFirst.query.length).toBeGreaterThan(0);
      expect(row.localFirst.reconciliation.length).toBeGreaterThan(0);
    }

    for (const row of [...DOMAIN_MATRIX, ...ARCHITECTURE_MATRIX]) {
      expect(row.handoffs.length).toBeGreaterThan(0);
      expect(
        row.primaryPaths.every((path) =>
          path.startsWith('/Volumes/Programme/github/family_app/fam/'),
        ),
      ).toBe(true);
      expect(row.testCommand).toMatch(/^bun run test/);
    }
  });

  it('uses canonical local identities for the six source handoffs', () => {
    expect(HANDOFF_MATRIX.slice(0, 6).map(({ id, evidence }) => [id, evidence.sqlite[0]])).toEqual(
      Object.entries(CANONICAL_LOCAL_EVIDENCE_PATHS),
    );

    const broken = {
      ...GAMIFICATION_ACCEPTANCE_MATRIX,
      handoffs: HANDOFF_MATRIX.map((row) =>
        row.id === 'X-02'
          ? {
              ...row,
              evidence: {
                ...row.evidence,
                sqlite: [
                  CANONICAL_LOCAL_EVIDENCE_PATHS['X-02'].replace('shopping.ts', 'legacy.ts'),
                ],
              },
            }
          : row,
      ),
    };

    expect(validateAcceptanceMatrix(broken)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('X-02: sqlite evidence must use canonical local identity'),
      ]),
    );

    for (const row of HANDOFF_MATRIX.filter(({ id }) => /^X-0[2-6]$/.test(id))) {
      expect(row.primaryPaths).not.toContain(row.evidence.sqlite[0]);
    }
  });

  it('rejects invalid D/A status, requirements, design sections, and reciprocal links', () => {
    const invalidStatus = {
      ...GAMIFICATION_ACCEPTANCE_MATRIX,
      domain: DOMAIN_MATRIX.map((row) =>
        row.id === 'D-01' ? { ...row, status: 'unexpected' } : row,
      ),
    } as unknown as AcceptanceMatrix;
    expect(validateAcceptanceMatrix(invalidStatus)).toEqual(
      expect.arrayContaining(['D-01: invalid matrix status']),
    );

    const emptyRequirements = {
      ...GAMIFICATION_ACCEPTANCE_MATRIX,
      domain: DOMAIN_MATRIX.map((row) => (row.id === 'D-01' ? { ...row, requirements: [] } : row)),
    } as unknown as AcceptanceMatrix;
    expect(validateAcceptanceMatrix(emptyRequirements)).toEqual(
      expect.arrayContaining(['D-01: requirements are required']),
    );

    const emptyDesignSections = {
      ...GAMIFICATION_ACCEPTANCE_MATRIX,
      architecture: ARCHITECTURE_MATRIX.map((row) =>
        row.id === 'A-01' ? { ...row, designSections: [] } : row,
      ),
    } as unknown as AcceptanceMatrix;
    expect(validateAcceptanceMatrix(emptyDesignSections)).toEqual(
      expect.arrayContaining(['A-01: design sections are required']),
    );

    for (const [collection, rowId] of [
      ['domain', 'D-01'],
      ['architecture', 'A-01'],
    ] as const) {
      const nonReciprocalLink = {
        ...GAMIFICATION_ACCEPTANCE_MATRIX,
        [collection]: GAMIFICATION_ACCEPTANCE_MATRIX[collection].map((row) =>
          row.id === rowId ? { ...row, handoffs: [...row.handoffs, 'X-02'] } : row,
        ),
      } as unknown as AcceptanceMatrix;
      expect(validateAcceptanceMatrix(nonReciprocalLink)).toEqual(
        expect.arrayContaining([`${rowId}: handoff link X-02 is not reciprocal`]),
      );
    }
  });

  it('rejects an unknown handoff ID in a D row', () => {
    const unknownHandoff = {
      ...GAMIFICATION_ACCEPTANCE_MATRIX,
      domain: DOMAIN_MATRIX.map((row) =>
        row.id === 'D-01' ? { ...row, handoffs: [...row.handoffs, 'X-99'] } : row,
      ),
    } as unknown as AcceptanceMatrix;

    expect(validateAcceptanceMatrix(unknownHandoff)).toEqual(
      expect.arrayContaining(['D-01: unknown handoff X-99']),
    );
  });

  it('keeps implementation status conservative while preserving local and static status semantics', () => {
    expect(HANDOFF_MATRIX.every(({ status }) => status === 'not-executed')).toBe(true);
    expect(
      HANDOFF_MATRIX.every(
        ({ statusRule }) =>
          statusRule.includes('implemented') &&
          statusRule.includes('local-contract') &&
          statusRule.includes('static-only') &&
          statusRule.includes('not-executed') &&
          statusRule.includes('not-applicable'),
      ),
    ).toBe(true);
  });

  it('keeps the shared owner boundary singular and independently auditable', () => {
    expect(SHARED_OWNER_MATRIX).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ surface: 'command-ledger', primaryBead: 'fam-2j83' }),
        expect.objectContaining({ surface: 'sync-register', primaryBead: 'fam-fzdc' }),
        expect.objectContaining({ surface: 'realtime', primaryBead: 'fam-fzdc' }),
        expect.objectContaining({ surface: 'membership-purge', primaryBead: 'fam-fzdc' }),
        expect.objectContaining({
          surface: 'direct-record-activity-callers',
          primaryBead: 'fam-jouk',
        }),
      ]),
    );
    for (const owner of SHARED_OWNER_MATRIX) {
      expect(owner.paths.length).toBeGreaterThan(0);
      expect(owner.exclusiveSymbols.length).toBeGreaterThan(0);
      expect(owner.primaryBead).toMatch(/^fam-[a-z0-9]+$/);
    }
  });

  it('rejects a matrix row without evidence or a handoff link', () => {
    const broken = {
      ...GAMIFICATION_ACCEPTANCE_MATRIX,
      handoffs: HANDOFF_MATRIX.map((row, index) =>
        index === 0 ? { ...row, evidence: { ...row.evidence, schema: [] } } : row,
      ),
    };

    expect(validateAcceptanceMatrix(broken)).toEqual(
      expect.arrayContaining([expect.stringContaining('X-01')]),
    );
    expect(() => assertAcceptanceMatrix(broken)).toThrow('invalid_acceptance_matrix');
  });

  it('keeps the matrix status conservative until each named evidence run passes', () => {
    expect(new Set(HANDOFF_MATRIX.map(({ status }) => status))).toEqual(new Set(['not-executed']));
    expect(HANDOFF_MATRIX.every(({ statusRule }) => statusRule.includes('current manifest'))).toBe(
      true,
    );
  });
});
