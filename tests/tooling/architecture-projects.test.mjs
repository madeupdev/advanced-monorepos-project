import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { test } from 'node:test';

const exec = promisify(execFile);
const root = fileURLToPath(new URL('../..', import.meta.url));

test('models only the storefront and five approved libraries', async () => {
  const { stdout } = await exec('pnpm', ['exec', 'nx', 'show', 'projects', '--json'], {
    cwd: root,
    encoding: 'utf8',
  });

  assert.deepEqual(JSON.parse(stdout).sort(), [
    '@madeup-video/contracts',
    '@madeup-video/database',
    '@madeup-video/rental-domain',
    '@madeup-video/storefront',
    '@madeup-video/testing',
    '@madeup-video/ui',
  ]);
});

test('exposes only the approved library entry points', async () => {
  const entryPoints = {
    contracts: ['.'],
    database: ['.'],
    'rental-domain': ['.'],
    testing: ['.', './database', './environment', './setup'],
    ui: ['.'],
  };

  for (const [name, expected] of Object.entries(entryPoints)) {
    const manifest = JSON.parse(
      await readFile(new URL(`../../libs/${name}/package.json`, import.meta.url)),
    );

    assert.equal(manifest.name, `@madeup-video/${name}`);
    assert.equal(manifest.exports['.'], './src/index.ts');
    assert.deepEqual(Object.keys(manifest.exports), expected);
  }
});
