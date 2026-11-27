import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const entry = fileURLToPath(new URL('../../dist/main.js', import.meta.url));
const transcript = new URL('../../doc/transcript/', import.meta.url);

const emptyConfig = fileURLToPath(new URL('../fixtures/empty-plugins.config.json', import.meta.url));

it.each([
  ['code', []],
  ['config', ['--config', emptyConfig]],
])('matches final byte for byte with %s assembly', (_mode, args) => {
  const cwd = mkdtempSync(join(tmpdir(), 'svg-phase1-regression-'));
  try {
    copyFileSync(new URL('other.svg', transcript), join(cwd, 'other.svg'));
    const result = spawnSync(process.execPath, [entry, ...args], {
      cwd,
      input: readFileSync(new URL('cli-1.txt', transcript)),
      timeout: 5_000,
    });

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stderr).toEqual(Buffer.alloc(0));
    expect(result.stdout, 'CLI stdout differs from final').toEqual(
      readFileSync(new URL('cli-1.expected.txt', transcript)),
    );
    expect(readFileSync(join(cwd, 'demo.svg')), 'saved SVG differs from final').toEqual(
      readFileSync(new URL('demo.expected.svg', transcript)),
    );
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
