import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { checkStoreMetadata } from './ios-release-environment';

const scratch = join(process.cwd(), '.tmp/ios-release-store');

function main() {
  process.umask(0o077);
  mkdirSync(scratch, { recursive: true });
  const app = JSON.parse(readFileSync('app.json', 'utf8'));
  const eas = JSON.parse(readFileSync('eas.json', 'utf8'));
  if (
    app.expo?.extra?.eas?.projectId !== '0ebc3520-e055-4324-8eb5-d3c99146c3d1' ||
    app.expo?.ios?.bundleIdentifier !== 'com.goldjunge91.fam1' ||
    eas.submit?.production?.ios?.ascAppId !== '6803078545'
  ) {
    console.error('App-Store-Ziel stimmt nicht mit der Projektkonfiguration überein.');
    process.exitCode = 1;
    return;
  }
  const root = mkdtempSync(join(scratch, 'pull-'));
  try {
    const config = {
      expo: {
        name: app.expo.name,
        slug: app.expo.slug,
        owner: app.expo.owner,
        version: app.expo.version,
        extra: { eas: app.expo.extra?.eas },
        ios: { bundleIdentifier: app.expo.ios.bundleIdentifier },
      },
    };
    writeFileSync(
      join(root, 'package.json'),
      JSON.stringify({ name: app.expo.slug, private: true, version: '1.0.0' }),
    );
    writeFileSync(join(root, 'app.json'), JSON.stringify(config));
    writeFileSync(join(root, 'eas.json'), JSON.stringify(eas));
    const args = ['metadata:pull', '--profile', 'production', '--non-interactive'];
    const result = spawnSync('eas', args, {
      cwd: root,
      timeout: 85000,
      stdio: 'ignore',
      env: {
        ...process.env,
        TMPDIR: root,
        XDG_CACHE_HOME: root,
        EXPO_NO_DOTENV: '1',
        EXPO_NO_TELEMETRY: '1',
        EAS_NO_VCS: '1',
      },
    });
    const path = join(root, 'store.config.json');
    if (result.status !== 0 || !existsSync(path)) {
      console.error(
        'Apple-Metadaten konnten nicht gelesen werden. Prüfe EAS CLI und Anmeldung. Details wurden aus Datenschutzgründen ausgeblendet.',
      );
      process.exitCode = 1;
      return;
    }
    let metadata: unknown;
    try {
      metadata = JSON.parse(readFileSync(path, 'utf8'));
    } catch {
      console.error('Apple-Metadaten sind kein gültiges JSON.');
      process.exitCode = 1;
      return;
    }
    const problems = checkStoreMetadata(metadata);
    if (problems.length) {
      for (const problem of problems) console.error(problem);
      process.exitCode = 1;
    } else
      console.log(
        'Apple-Pflichtfelder sind für Deutsch und Englisch vorhanden. Werbetext bleibt optional.',
      );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

if (import.meta.main) main();
