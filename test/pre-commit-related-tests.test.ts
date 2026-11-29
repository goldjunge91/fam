import { spawnSync } from 'node:child_process';
import path from 'node:path';

const repositoryRoot = path.resolve(__dirname, '..');
const script = 'scripts/pre-commit-related-tests.ts';
const unitSkipMessage =
  'Unit-Schritt erfolgreich uebersprungen (keine Unit-Dateien, Exit-Code 0).';

function dryRun(files: readonly string[]) {
  return spawnSync('bun', [script, '--dry-run', ...files], {
    cwd: repositoryRoot,
    encoding: 'utf8',
  });
}

describe('scripts/pre-commit-related-tests.ts', () => {
  it('routes one integration file and skips the unit step', () => {
    const integrationFile = 'src/lib/sync/gamification-lifecycle-sync.integration.test.ts';
    const result = dryRun([integrationFile]);

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`bun run test:integration -- --runInBand ${integrationFile}`);
    expect(result.stdout).toContain(unitSkipMessage);
    expect(result.stdout).not.toContain('--findRelatedTests');
  });

  it('prints the unit command and the integration command for a mixed set', () => {
    const unitFile = 'src/lib/sync/gamification-reconcile.test.ts';
    const integrationFile = 'src/lib/sync/gamification-lifecycle-sync.integration.test.ts';
    const integrationView = 'src/features/gamification/components/badge.integration.test.tsx';
    const result = dryRun([unitFile, integrationFile, integrationView]);

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`bun run test -- --runInBand --findRelatedTests ${unitFile}`);
    expect(result.stdout).toContain(
      `bun run test:integration -- --runInBand ${integrationFile} ${integrationView}`,
    );
  });

  it('keeps unit files on findRelatedTests', () => {
    const unitFiles = [
      'src/lib/sync/gamification-reconcile.test.ts',
      'src/lib/sync/gamification-reconcile.ts',
    ];
    const result = dryRun(unitFiles);

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(
      `bun run test -- --runInBand --findRelatedTests ${unitFiles.join(' ')}`,
    );
    expect(result.stdout).not.toContain('test:integration');
    expect(result.stdout).not.toContain(unitSkipMessage);
  });
});
