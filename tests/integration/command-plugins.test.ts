import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DirCommand } from '../../plugins/dir/src/DirCommand.js';
import { EditorSession } from '../../src/application/EditorSession.js';
import { CommandDispatcher } from '../../src/presentation/cli/CommandDispatcher.js';
import { createBuiltinCommandRegistry } from '../../src/host/createBuiltinCommandRegistry.js';
import { createBuiltinShapeFactory } from '../../src/host/createBuiltinShapeFactory.js';

const entry = fileURLToPath(new URL('../../dist/main.js', import.meta.url));
const config = fileURLToPath(new URL('../fixtures/command-plugins.config.json', import.meta.url));
const transcript = new URL('../../doc/transcript/', import.meta.url);

function run(cwd: string, args: readonly string[], input: string | Buffer): Buffer {
  const result = spawnSync(process.execPath, [entry, ...args], { cwd, input, timeout: 5_000 });
  expect(result.error).toBeUndefined();
  expect(result.status).toBe(0);
  expect(result.stderr.length).toBe(0);
  return result.stdout;
}

describe('assembled command plugins', () => {
  it('replays identical command bytes with both assembly modes in one fixed directory', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'svg-commands-'));
    try {
      mkdirSync(join(cwd, 'fixtures'));
      writeFileSync(join(cwd, '.hidden'), '');
      writeFileSync(join(cwd, 'example.txt'), '');
      const input = readFileSync(new URL('cli-commands.txt', transcript));
      const expected = readFileSync(new URL('cli-commands.expected.txt', transcript));
      const code = run(cwd, ['--commands', 'stats,dir'], input);
      expect(run(cwd, ['--config', config], input)).toEqual(code);
      expect(code).toEqual(expected);
      const onlyStats = run(cwd, ['--commands', 'stats'], 'dir\nhelp\n').toString();
      expect(onlyStats).toContain('error: unknown command: dir\n');
      expect(onlyStats).toContain('  stats\n');
      const onlyDir = run(cwd, ['--commands', 'dir'], 'stats\nhelp\n').toString();
      expect(onlyDir).toContain('error: unknown command: stats\n');
      expect(onlyDir).toContain('  dir\n');
      const withExternalSvg = run(cwd, ['--commands', 'dir'],
        'init\nsave fixtures/nested.svg\nread fixtures/nested.svg\ndir\n').toString();
      expect(withExternalSvg).toContain('read fixtures/nested.svg');
      expect(withExternalSvg).toMatch(/\[DIR\]  fixtures\n\[FILE\]  \.hidden\n\[FILE\]  example\.txt\n$/);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });

  it.each([true, false])('dir is read-only, including the failure path (%s)', fail => {
    const session = new EditorSession(createBuiltinShapeFactory());
    const registry = createBuiltinCommandRegistry(session);
    registry.register(new DirCommand({ list() {
      if (fail) throw new Error('access denied');
      return [];
    } }, () => '/fixture'));
    const cli = new CommandDispatcher(registry);
    cli.dispatch('init');
    cli.dispatch('create rect r 0 0 2 2');
    cli.dispatch('move r 3 4');
    cli.dispatch('undo');
    const before = session.documentView();
    const cwd = process.cwd();
    if (fail) expect(() => cli.dispatch('dir')).toThrow('cannot read directory: /fixture');
    else expect(cli.dispatch('dir')).toBe('(empty directory)');
    expect(session.documentView()).toEqual(before);
    expect(process.cwd()).toBe(cwd);
    expect(cli.dispatch('redo')).toBe('rect#r moved to (3,4)');
    expect(cli.dispatch('undo')).toBe('rect#r moved back to (0,0)');
  });
});
