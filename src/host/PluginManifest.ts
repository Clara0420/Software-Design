import { readFileSync } from 'node:fs';

export const categories = ['shapes', 'commands', 'decorators', 'attributes'] as const;
export type Category = typeof categories[number];
export type Contributions = Partial<Readonly<Record<Category, readonly string[]>>>;

export interface PluginManifest {
  readonly name: string;
  readonly contributes?: Contributions;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readPluginManifest(path: string | URL): PluginManifest {
  return parsePluginManifest(JSON.parse(readFileSync(path, 'utf8')));
}

export function parsePluginManifest(value: unknown): PluginManifest {
  if (!isRecord(value) || typeof value.name !== 'string' || !value.name) {
    throw new Error('invalid plugin manifest');
  }
  const declared = value.contributes;
  if (declared === undefined) return { name: value.name };
  if (!isRecord(declared)) throw new Error('invalid plugin manifest');
  const contributes: Partial<Record<Category, string[]>> = {};
  for (const [key, names] of Object.entries(declared)) {
    if (!categories.some(category => category === key) || !Array.isArray(names)
      || names.some(name => typeof name !== 'string' || !name)) {
      throw new Error('invalid plugin manifest');
    }
    contributes[key as Category] = names;
  }
  return { name: value.name, contributes };
}
