import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DirCommand } from '../../plugins/dir/src/DirCommand.js';
import { NodeDirectoryReader } from '../../plugins/dir/src/NodeDirectoryReader.js';

describe('dir plugin', () => {
  it('sorts each entry kind deterministically and preserves hidden entries', () => {
    const expected = '[DIR]  a\n[DIR]  z\n[FILE]  .hidden\n[FILE]  b\n[LINK]  linked\n[OTHER]  special';
    const entries = [
      { name: 'b', kind: 'file' }, { name: 'z', kind: 'directory' }, { name: '..', kind: 'directory' },
      { name: 'special', kind: 'other' }, { name: '.hidden', kind: 'file' }, { name: 'a', kind: 'directory' },
      { name: '.', kind: 'directory' }, { name: 'linked', kind: 'link' },
    ] as const;
    const command = new DirCommand({ list: () => entries }, () => '/fixture');
    expect(command.execute([])).toBe(expected);
    expect(new DirCommand({ list: () => [...entries].reverse() }, () => '/fixture').execute([])).toBe(expected);
  });

  it('reports empty directory, correct failure path and invalid arity', () => {
    expect(new DirCommand({ list: () => [] }, () => '/fixture').execute([])).toBe('(empty directory)');
    const command = new DirCommand({ list(path) {
      expect(path).toBe('/unreadable');
      throw new Error('permission denied');
    } }, () => '/unreadable');
    expect(() => command.execute([])).toThrow('cannot read directory: /unreadable');
    expect(() => command.execute([{ value: 'extra', quoted: false }])).toThrow('usage: dir');
  });

  it('uses the real adapter for direct children and does not follow links', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'svg-dir-'));
    try {
      mkdirSync(join(cwd, 'folder'));
      writeFileSync(join(cwd, 'folder', 'nested'), '');
      writeFileSync(join(cwd, '.hidden'), '');
      symlinkSync(join(cwd, 'folder'), join(cwd, 'linked'), 'junction');
      const command = new DirCommand(new NodeDirectoryReader(), () => cwd);
      expect(command.execute([])).toBe('[DIR]  folder\n[FILE]  .hidden\n[LINK]  linked');
      expect(new DirCommand(new NodeDirectoryReader(), () => join(cwd, 'folder')).execute([])).toBe('[FILE]  nested');
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
});
