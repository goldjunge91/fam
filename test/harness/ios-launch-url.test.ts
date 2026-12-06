import { execFileSync } from 'node:child_process';
import path from 'node:path';

const projectRoot = path.resolve(__dirname, '../..');

describe('iOS Harness launch URL', () => {
  it('uses the selected Metro port after a fallback', () => {
    const script = [
      "import { withMetroLaunchUrl } from './harness/ios-target-runner.mjs';",
      "const config = { appLaunchOptions: { environment: { FAM_TEST: '1' } } };",
      'console.log(JSON.stringify(withMetroLaunchUrl(config, 8082).appLaunchOptions));',
    ].join('\n');

    const output = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: projectRoot,
      encoding: 'utf8',
    });

    expect(JSON.parse(output)).toEqual({
      environment: { FAM_TEST: '1' },
      arguments: ['--initialUrl', 'http://localhost:8082'],
    });
  });
});
