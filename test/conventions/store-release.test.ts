import { readFileSync } from 'node:fs';
import { describe, expect, it } from '@jest/globals';

const read = (name: string) => readFileSync(`.github/workflows/${name}.yml`, 'utf8');
describe('Store release', () => {
  it('lets main choose a single platform or both without creating an unrelated release', () => {
    const workflow = read('release-please');
    expect(workflow).toContain('options: [ios, android, both]');
    expect(workflow).toContain("if: inputs.source == 'release-please'");
    expect(workflow).toContain('gh run list --workflow ci.yml');
    expect(workflow).toContain('profile: production');
    for (const [platform, child] of [
      ['ios', 'ios-testflight'],
      ['android', 'android-production'],
    ]) {
      const job = workflow.split(`  ${platform}:\n`)[1]?.split(/\n {2}\w/)[0];
      expect(job).toContain(`inputs.platform == '${platform}' || inputs.platform == 'both'`);
      expect(job).toContain('inputs.approve_rebuild');
      expect(job).toContain(`uses: ./.github/workflows/${child}.yml`);
      expect(read(child)).toContain('workflow_call:');
    }
  });
  it('uploads the actual production artifacts to the matching store apps', () => {
    const android = read('android-production');
    expect(android).toContain('releaseFiles: build/local/eas/android-production/app-release.aab');
    expect(android).toContain(
      `packageName: ${JSON.parse(readFileSync('app.json', 'utf8')).expo.android.package}`,
    );
    expect(android).toContain('track: internal');
    expect(android).toContain('status: draft');
    expect(read('ios-testflight')).toContain('submit --platform ios --profile "$EAS_PROFILE"');
  });
});
