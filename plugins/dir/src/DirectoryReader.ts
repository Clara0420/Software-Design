export type EntryKind = 'directory' | 'file' | 'link' | 'other';

export interface DirectoryEntry {
  readonly name: string;
  readonly kind: EntryKind;
}

export interface DirectoryReader {
  list(path: string): readonly DirectoryEntry[];
}
