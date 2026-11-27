import type { CliCommand, Token } from '@svgframe/plugin-api';
import type { DirectoryEntry, DirectoryReader, EntryKind } from './DirectoryReader.js';

const order: Readonly<Record<EntryKind, number>> = { directory: 0, file: 1, link: 2, other: 3 };
const labels: Readonly<Record<EntryKind, string>> = { directory: '[DIR]', file: '[FILE]', link: '[LINK]', other: '[OTHER]' };

function compare(a: DirectoryEntry, b: DirectoryEntry): number {
  return order[a.kind] - order[b.kind] || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}

export class DirCommand implements CliCommand {
  readonly name = 'dir';

  constructor(
    private readonly reader: DirectoryReader,
    private readonly workingDirectory: () => string,
  ) {}

  help(): readonly string[] { return ['dir']; }

  execute(args: readonly Token[]): string {
    if (args.length) throw new Error('usage: dir');
    const path = this.workingDirectory();
    let entries: readonly DirectoryEntry[];
    try {
      entries = this.reader.list(path);
    } catch {
      throw new Error(`cannot read directory: ${path}`);
    }

    const ordered = entries.filter(({ name }) => name !== '.' && name !== '..').sort(compare);
    if (!ordered.length) return '(empty directory)';
    return ordered.map(({ name, kind }) => `${labels[kind]}  ${name.replace(/[\r\n]/g, character => character === '\r' ? '\\r' : '\\n')}`).join('\n');
  }
}
