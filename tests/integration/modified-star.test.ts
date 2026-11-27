import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ModifiedStar } from '../../plugins/modified-star/src/ModifiedStar.js';
import type { DocumentView, ShapeView } from '../../src/plugin-api.js';

const entry = fileURLToPath(new URL('../../dist/main.js', import.meta.url));
const config = fileURLToPath(new URL('../../plugins.config.json', import.meta.url));

function shape(id: string, children?: readonly ShapeView[], fill?: string): ShapeView {
  return {
    id, type: children ? 'g' : 'rect', isContainer: children !== undefined, fields: {}, text: undefined,
    fill, stroke: undefined, strokeWidth: undefined, children: children ?? [],
  };
}

function view(children: readonly ShapeView[], width = 20): DocumentView {
  return { width, height: 20, children };
}

function run(cwd: string, args: readonly string[], commands: readonly string[]): Buffer {
  const result = spawnSync(process.execPath, [entry, ...args], {
    cwd, input: commands.join('\n') + '\n', timeout: 5_000,
  });
  expect(result.error).toBeUndefined();
  expect(result.status).toBe(0);
  expect(result.stderr.length).toBe(0);
  return result.stdout;
}

describe('modified-star', () => {
  it('marks changes, reparented nodes and ancestors, and keeps baselines per instance', () => {
    const star = new ModifiedStar();
    const original = view([shape('left', [shape('moved'), shape('stable')]), shape('right', [])]);
    const other = new ModifiedStar();
    other.baseline(view([]));
    star.baseline(original);
    expect(star.label({ document: original, node: undefined })).toBeUndefined();
    expect(other.label({ document: original, node: undefined })).toBe('*');

    const left = shape('left', [shape('stable')]);
    const moved = shape('moved');
    const right = shape('right', [moved, shape('new')]);
    const changed = view([left, right]);
    for (const node of [undefined, left, right, moved, right.children[1]]) {
      expect(star.label({ document: changed, node })).toBe('*');
    }
    expect(star.label({ document: changed, node: left.children[0] })).toBeUndefined();
    expect(star.label({ document: view(original.children, 40), node: undefined })).toBe('*');
    expect(star.label({ document: view(original.children), node: undefined })).toBeUndefined();

    star.baseline(changed);
    expect(star.label({ document: changed, node: undefined })).toBeUndefined();
    expect(star.label({ document: original, node: undefined })).toBe('*');
  });

  it('detects order changes on the owning container and a removed last child', () => {
    const star = new ModifiedStar();
    const a = shape('a');
    const b = shape('b');
    star.baseline(view([shape('g', [a, b])]));
    const reordered = shape('g', [b, a]);
    const ordering = view([reordered]);
    expect(star.label({ document: ordering, node: reordered })).toBe('*');
    expect(star.label({ document: ordering, node: a })).toBeUndefined();
    const updated = view([shape('g', [])]);
    expect(star.label({ document: updated, node: updated.children[0] })).toBe('*');
    expect(star.label({ document: updated, node: undefined })).toBe('*');
  });

  it('compares successful saves, ignores failed saves, and clears marks on undo or read', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'svg-star-'));
    try {
      const commands = [
        'init', 'tree', 'create box b 0 0 160 60 "before"', 'tree',
        'save saved.svg', 'tree', 'set b label "after"', 'tree',
        'save missing/no.svg', 'tree', 'undo', 'tree', 'redo', 'tree',
        'read saved.svg', 'tree',
      ];
      const code = run(cwd, ['--commands', 'stats,dir,box,modified-star'], commands);
      rmSync(join(cwd, 'saved.svg'));
      expect(run(cwd, ['--config', config], commands)).toEqual(code);
      const output = code.toString();
      expect(output).toContain('error: cannot write file: missing/no.svg');
      const states = output.split('\n').filter(line => line.startsWith('svg (800x600)'));
      expect(states.map(line => line.endsWith('*'))).toEqual([false, true, false, true, true, false, true, false]);
      const boxes = output.split('\n').filter(line => line.startsWith('└── g#b'));
      expect(boxes).toEqual([true, false, true, true, false, true, false].map(dirty => '└── g#b (box)' + (dirty ? ' *' : '')));
      expect(output).toMatch(/text#b-label +\(20,35\) "after" \*/);
      expect(run(cwd, ['--commands', 'box'], ['init', 'create box b 0 0 160 60 "x"', 'tree b']).toString())
        .toContain('\ng#b (box)\n');
      expect(run(cwd, ['--commands', 'modified-star'], ['init', 'create g x', 'tree x']).toString())
        .toContain('\ng#x *\n');
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
});
