import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const entry = fileURLToPath(new URL('../../dist/main.js', import.meta.url));
const config = fileURLToPath(new URL('../../plugins/box/box.config.json', import.meta.url));
const transcript = new URL('../../doc/transcript/', import.meta.url);

function run(cwd: string, input: string | Buffer, enabled = true): Buffer {
  const args = enabled ? ['--config', config] : [];
  const result = spawnSync(process.execPath, [entry, ...args], { cwd, input, timeout: 5_000 });
  expect(result.error).toBeUndefined();
  expect(result.status).toBe(0);
  expect(result.stderr.length).toBe(0);
  return result.stdout;
}

function inTemp(check: (cwd: string) => void): void {
  const cwd = mkdtempSync(join(tmpdir(), 'svg-box-'));
  try { check(cwd); } finally { rmSync(cwd, { recursive: true, force: true }); }
}

describe('box plugin', () => {
  it('replays the Phase 1 §6.1 box session and round-trips marked groups', () => inTemp(cwd => {
    expect(run(cwd, readFileSync(new URL('cli-box.txt', transcript))))
      .toEqual(readFileSync(new URL('cli-box.expected.txt', transcript)));
    const svg = readFileSync(join(cwd, 'flowchart-box.svg'), 'utf8');
    expect(svg).toContain('<g id="n2" data-kind="box">');
    expect(svg).toContain('<rect id="n2-rect" fill="#f5a623"');
    expect(svg).toContain('>处理数据</text>');
    const reloaded = run(cwd, 'read flowchart-box.svg\ntree n2\n').toString();
    expect(reloaded).toContain('g#n2 (box)');
    const fallback = run(cwd, 'read flowchart-box.svg\ntree n2\n', false).toString();
    expect(fallback).toContain('\ng#n2\n');
    expect(fallback).toContain('rect#n2-rect');
  }));

  it('rejects derived-ID conflicts, removal, reparenting and ungroup, while supporting nested boxes and whole deletion', () => inTemp(cwd => {
    const result = run(cwd, [
      'init', 'create rect a-rect 0 0 1 1', 'create box a 0 0 160 60 "a"', 'tree a',
      'create box b 0 0 160 60 "b"', 'create box c 0 0 160 60 "c" in b', 'create g other',
      'delete b-rect', 'addto other b-label', 'ungroup b', 'tree b',
      'delete b', 'tree b', 'undo', 'tree b',
    ].join('\n') + '\n').toString();
    expect(result).toContain('error: id already exists: a-rect\nerror: no such shape: a');
    expect(result.match(/error: box b requires rect#b-rect and text#b-label/g)).toHaveLength(2);
    expect(result).toContain('error: cannot ungroup composite shape: b');
    expect(result).toContain('g#c (box)');
    expect(result).toContain('box#b deleted\nerror: no such shape: b\nbox#b restored into svg');
    expect(result.match(/g#b \(box\)/g)).toHaveLength(2);
  }));

  it('rejects damaged or duplicate-ID input without replacing the current document or its undo history', () => inTemp(cwd => {
    const svg = (body: string) => `<svg width="20" height="20"><g id="b" data-kind="box">${body}</g></svg>`;
    writeFileSync(join(cwd, 'missing.svg'), svg('<rect id="b-rect" x="0" y="0" width="1" height="1"/>'));
    writeFileSync(join(cwd, 'wrong.svg'), svg('<text id="b-rect" x="0" y="0">wrong</text><text id="b-label" x="0" y="0">x</text>'));
    writeFileSync(join(cwd, 'duplicate.svg'), svg('<text id="b-label" x="0" y="0">a</text><text id="b-label" x="0" y="0">b</text>'));
    const result = run(cwd, 'init\ncreate g existing\nread missing.svg\nread wrong.svg\nread duplicate.svg\ntree\nundo\ntree\n').toString();
    for (const name of ['missing', 'wrong', 'duplicate']) expect(result).toContain(`error: cannot read file: ${name}.svg`);
    expect(result).toContain('└── g#existing\ng#existing removed\nsvg (800x600)\n');
    expect(run(cwd, 'read duplicate.svg\n', false).toString()).toContain('error: cannot read file: duplicate.svg');
  }));

  it('counts a real box as a container and its two children as leaves', () => inTemp(cwd => {
    const statsPath = fileURLToPath(new URL('../../plugins/stats', import.meta.url));
    const boxPath = fileURLToPath(new URL('../../plugins/box', import.meta.url));
    writeFileSync(join(cwd, 'stats-box.json'), JSON.stringify({ plugins: [
      { module: statsPath }, { module: boxPath },
    ] }));
    const result = spawnSync(process.execPath, [entry, '--config', 'stats-box.json'], {
      cwd, input: 'init\ncreate box b 0 0 160 60 "title"\nstats\n', encoding: 'utf8', timeout: 5_000,
    });
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('rect: 1  text: 1  (total 2, containers 1)\n');
  }));

  it('undoes and redoes fill and label as separate edit units', () => inTemp(cwd => {
    const result = run(cwd, [
      'init', 'create box b 0 0 160 60 "old"', 'set b fill red', 'set b label "new"',
      'undo', 'tree b', 'undo', 'tree b', 'redo', 'tree b', 'redo', 'tree b',
    ].join('\n') + '\n').toString();
    const colors = [...result.matchAll(/fill=(red|#4a90d9)/g)].map(match => match[1]);
    const texts = [...result.matchAll(/text#b-label +\(20,35\) "(old|new)"/g)].map(match => match[1]);
    expect(colors).toEqual(['red', '#4a90d9', 'red', 'red']);
    expect(texts).toEqual(['old', 'old', 'old', 'new']);
  }));
});
