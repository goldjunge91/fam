import { spawnSync } from 'node:child_process';

// Teilt gestagte Quellen fuer den Pre-Commit-Hook.
// Integrations-Dateien laufen ueber test:integration, der Rest ueber findRelatedTests.

const INTEGRATION_TEST_FILE = /\.integration\.test\.tsx?$/;

export const UNIT_STEP_SKIP_MESSAGE =
  'Unit-Schritt erfolgreich uebersprungen (keine Unit-Dateien, Exit-Code 0).';

export type RelatedTestSplit = {
  integrationFiles: string[];
  unitFiles: string[];
};

export function splitRelatedTestFiles(files: readonly string[]): RelatedTestSplit {
  const integrationFiles: string[] = [];
  const unitFiles: string[] = [];

  for (const file of files) {
    if (INTEGRATION_TEST_FILE.test(file)) {
      integrationFiles.push(file);
    } else {
      unitFiles.push(file);
    }
  }

  return { integrationFiles, unitFiles };
}

export function unitTestCommand(files: readonly string[]): [string, ...string[]] {
  return ['bun', 'run', 'test', '--', '--runInBand', '--findRelatedTests', ...files];
}

export function integrationTestCommand(files: readonly string[]): [string, ...string[]] {
  return ['bun', 'run', 'test:integration', '--', '--runInBand', ...files];
}

function quoteArg(arg: string): string {
  if (/^[A-Za-z0-9_./:@=-]+$/.test(arg)) return arg;
  return JSON.stringify(arg);
}

export function formatCommand(command: readonly string[]): string {
  return command.map(quoteArg).join(' ');
}

function runCommand(command: readonly [string, ...string[]]): number {
  const [binary, ...args] = command;
  const result = spawnSync(binary, args, { stdio: 'inherit' });
  if (result.error) {
    console.error(result.error.message);
    return 1;
  }
  return result.status ?? 1;
}

export function runRelatedTests(files: readonly string[], dryRun: boolean): number {
  const split = splitRelatedTestFiles(files);

  if (split.unitFiles.length === 0) {
    console.log(UNIT_STEP_SKIP_MESSAGE);
  } else {
    const unitCommand = unitTestCommand(split.unitFiles);
    if (dryRun) {
      console.log(formatCommand(unitCommand));
    } else {
      const unitStatus = runCommand(unitCommand);
      if (unitStatus !== 0) return unitStatus;
    }
  }

  if (split.integrationFiles.length === 0) return 0;

  const integrationCommand = integrationTestCommand(split.integrationFiles);
  if (dryRun) {
    console.log(formatCommand(integrationCommand));
    return 0;
  }

  return runCommand(integrationCommand);
}

function parseArgs(argv: readonly string[]): { dryRun: boolean; files: string[] } {
  return {
    dryRun: argv.includes('--dry-run'),
    files: argv.filter((arg) => arg !== '--dry-run'),
  };
}

if (import.meta.main) {
  const { dryRun, files } = parseArgs(process.argv.slice(2));
  process.exit(runRelatedTests(files, dryRun));
}
