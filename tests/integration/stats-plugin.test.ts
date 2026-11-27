import { describe, expect, it } from 'vitest';
import { StatsCommand } from '../../plugins/stats/src/StatsCommand.js';
import type { ShapeView } from '../../src/plugin-api.js';

function node(type: string, children?: readonly ShapeView[]): ShapeView {
  return {
    type, id: type, isContainer: children !== undefined, children: children ?? [],
    fields: {}, text: undefined, fill: undefined, stroke: undefined, strokeWidth: undefined,
  };
}

describe('stats plugin', () => {
  it('counts depth first by first appearance and counts empty and nested containers', () => {
    const command = new StatsCommand(() => ({
      width: 10, height: 10,
      children: [node('g', [node('text'), node('probe', [node('rect'), node('text')])]), node('ellipse'), node('g', [])],
    }));
    expect(command.execute([])).toBe('text: 2  rect: 1  ellipse: 1  (total 4, containers 3)');
    expect(command.help()).toEqual(['stats']);
  });

  it('returns zero counts for an empty document and rejects parameters', () => {
    const command = new StatsCommand(() => ({ width: 10, height: 10, children: [] }));
    expect(command.execute([])).toBe('(total 0, containers 0)');
    expect(() => command.execute([{ value: 'extra', quoted: false }])).toThrow('usage: stats');
  });
});
