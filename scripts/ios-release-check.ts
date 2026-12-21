import { spawnSync } from 'node:child_process';

import { checkProductionEnvironment } from './ios-release-environment';

async function main() {
  const args = ['env:list', 'production', '--scope', 'project', '--format', 'short'];
  const options = {
    encoding: 'utf8' as const,
    env: { ...process.env, NO_COLOR: '1' },
  };
  let result = spawnSync('eas', args, options);
  if (result.error && 'code' in result.error && result.error.code === 'ENOENT') {
    result = spawnSync('bun', ['x', 'eas-cli', ...args], options);
  }
  if (result.status !== 0) {
    console.error('EAS Production konnte nicht gelesen werden. Prüfe EAS CLI und Anmeldung.');
    process.exitCode = 1;
    return;
  }
  const { problems, base } = checkProductionEnvironment(result.stdout);
  if (!problems.length && !process.argv.includes('--env-only')) {
    for (const path of ['datenschutz', 'agb', 'support', 'impressum']) {
      try {
        const response = await fetch(`${base}/${path}`, { signal: AbortSignal.timeout(10000) });
        if (!response.ok) problems.push(`/${path} HTTP ${response.status}`);
        else if (
          !response.headers.get('content-type')?.includes('text/html') ||
          /\{\{LEGAL_|Max Mustermann|Musterstraße/i.test(await response.text())
        ) {
          problems.push(`/${path} liefert kein gültiges HTML oder enthält Platzhalter.`);
        }
      } catch {
        problems.push(`/${path} ist nicht erreichbar.`);
      }
    }
  }
  if (problems.length) {
    for (const problem of problems) console.error(problem);
    process.exitCode = 1;
  } else console.log('Die geprüften iOS-Release-Voraussetzungen sind erfüllt.');
}

if (import.meta.main) await main();
