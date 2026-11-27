import type { CliCommand, DocumentView, ShapeView, Token } from '@svgframe/plugin-api';

export class StatsCommand implements CliCommand {
  readonly name = 'stats';

  constructor(private readonly getDocument: () => DocumentView) {}

  help(): readonly string[] { return ['stats']; }

  execute(args: readonly Token[]): string {
    if (args.length) throw new Error('usage: stats');
    const counts = new Map<string, number>();
    let total = 0;
    let containers = 0;

    const visit = (nodes: readonly ShapeView[]): void => {
      for (const node of nodes) {
        if (node.isContainer) {
          containers++;
          visit(node.children);
        } else {
          total++;
          counts.set(node.type, (counts.get(node.type) ?? 0) + 1);
        }
      }
    };

    visit(this.getDocument().children);
    const labels = Array.from(counts, ([type, count]) => `${type}: ${count}`);
    return [...labels, `(total ${total}, containers ${containers})`].join('  ');
  }
}
