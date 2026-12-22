import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(__dirname, '..');

async function capture(width = 1320, height = 2868, alpha = 1, language?: string) {
  fs.mkdirSync(path.join(root, '.tmp'), { recursive: true });
  const dir = fs.mkdtempSync(path.join(root, '.tmp', 'capture-test-'));
  try {
    const scripts = path.join(dir, 'scripts');
    const out = path.join(dir, 'screenshots');
    fs.mkdirSync(scripts);
    fs.mkdirSync(out);
    for (const file of ['capture-screenshots.sh', 'prepare-screenshots.mjs']) {
      fs.copyFileSync(path.join(root, 'scripts', file), path.join(scripts, file));
    }
    const original = path.join(out, '01-home.png');
    fs.writeFileSync(original, 'previous');
    fs.writeFileSync(path.join(out, 'keep.png'), 'keep');
    const source = await sharp({
      create: { width, height, channels: 4, background: { r: 112, g: 23, b: 81, alpha } },
    }).png().toBuffer();
    fs.writeFileSync(path.join(dir, 'source.png'), source);
    fs.writeFileSync(path.join(dir, 'curl'), '#!/bin/bash\nexit 0\n', { mode: 0o755 });
    fs.writeFileSync(
      path.join(dir, 'xcrun'),
      `#!/bin/bash
set -eu
case "$2" in
  list) echo '    iPhone 17 Pro Max (00000000-0000-0000-0000-000000000000) (Booted)' ;;
  get_app_container) pwd ;;
  openurl)
    echo 1 > Documents/shot-expected.txt
    echo 01-home > Documents/shot-current.txt ;;
  io)
    cp source.png "$5"
    echo __done__ > Documents/shot-current.txt ;;
esac
`,
      { mode: 0o755 },
    );
    const args = language ? ['', language] : [];
    const run = spawnSync('bash', ['scripts/capture-screenshots.sh', ...args], {
      cwd: dir,
      env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, TMPDIR: dir },
      encoding: 'utf8',
      timeout: 10000,
    });
    expect(fs.readFileSync(path.join(out, 'keep.png'), 'utf8')).toBe('keep');
    const english = path.join(out, 'app-store/raw/en/iphone-17-pro-max/01-home.png');
    return {
      run,
      source,
      image: fs.readFileSync(original),
      english: fs.existsSync(english) ? fs.readFileSync(english) : undefined,
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

it('keeps German originals when capturing English images', async () => {
  const { run, image, english } = await capture(1320, 2868, 1, 'en');
  expect(run.status).toBe(0);
  expect(image.toString()).toBe('previous');
  expect(english).toBeDefined();
  expect(await sharp(english).metadata()).toMatchObject({ width: 1320, height: 2868, hasAlpha: false });
});

it('rejects unknown languages before taking any screenshots', async () => {
  const { run, image } = await capture(1320, 2868, 1, '../other');
  expect(run.status).toBe(1);
  expect(image.toString()).toBe('previous');
});

it('exports opaque PNGs at native resolution without changing visible pixels', async () => {
  const { run, source, image } = await capture();
  expect(run.stderr).toBe('');
  expect(run.status).toBe(0);
  expect(await sharp(image).metadata()).toMatchObject({
    format: 'png',
    width: 1320,
    height: 2868,
    hasAlpha: false,
  });
  const input = await sharp(source).removeAlpha().raw().toBuffer();
  expect((await sharp(image).raw().toBuffer()).equals(input)).toBe(true);
});

it.each([
  [480, 1040, 1, '1320 × 2868'],
  [2868, 1320, 1, '1320 × 2868'],
  [1320, 2868, 0.5, 'transparente Pixel'],
] as const)('rejects %i × %i with opacity %f and preserves earlier captures', async (width, height, alpha, error) => {
  const { run, image } = await capture(width, height, alpha);
  expect(run.status).toBe(1);
  expect(run.stderr).toContain(error);
  expect(image.toString()).toBe('previous');
});
