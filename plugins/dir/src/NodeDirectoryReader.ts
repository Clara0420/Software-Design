import { readdirSync, type Dirent } from 'node:fs';
import type { DirectoryEntry, DirectoryReader, EntryKind } from './DirectoryReader.js';

export class NodeDirectoryReader implements DirectoryReader {
  list(path: string): readonly DirectoryEntry[] {
    return readdirSync(path, { withFileTypes: true })
      .map(entry => ({ name: entry.name, kind: this.kind(entry) }));
  }

  private kind(entry: Dirent): EntryKind {
    if (entry.isSymbolicLink()) return 'link';
    if (entry.isDirectory()) return 'directory';
    if (entry.isFile()) return 'file';
    return 'other';
  }
}
