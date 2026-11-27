import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from '../extensions/Plugin.js';
import { readPluginManifest } from './PluginManifest.js';
import { errorReason, type PluginManager } from './PluginManager.js';

interface PluginEntry {
  readonly module: string;
  readonly enabled?: boolean;
  readonly options?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isEntry(value: unknown): value is PluginEntry {
  return isRecord(value) && typeof value.module === 'string' && value.module.trim().length > 0
    && (value.enabled === undefined || typeof value.enabled === 'boolean');
}

function manifestPath(entry: string): string {
  let directory = dirname(entry);
  while (true) {
    const path = join(directory, 'package.json');
    if (existsSync(path)) return path;
    const parent = dirname(directory);
    if (parent === directory) throw new Error('plugin package.json not found');
    directory = parent;
  }
}

function isPlugin(value: unknown): value is Plugin {
  return (isRecord(value) || typeof value === 'function') && 'activate' in value && typeof value.activate === 'function';
}

export async function loadPluginConfig(
  path: string,
  manager: PluginManager,
  report: (message: string) => void,
): Promise<void> {
  const config = resolve(path);
  let entries: readonly PluginEntry[];
  try {
    const data: unknown = JSON.parse(readFileSync(config, 'utf8'));
    if (!isRecord(data) || !Array.isArray(data.plugins) || !data.plugins.every(isEntry)) throw new Error();
    entries = data.plugins;
  } catch {
    report('error: invalid plugin config');
    return;
  }
  const resolver = createRequire(config);
  for (const entry of entries) {
    if (entry.enabled === false) continue;
    let location: string;
    try {
      location = resolver.resolve(entry.module);
    } catch (error) {
      if (isRecord(error) && error.code === 'MODULE_NOT_FOUND') report(`error: plugin not found: ${entry.module}`);
      else report(`error: plugin failed to activate: ${entry.module} (${errorReason(error)})`);
      continue;
    }

    let name = entry.module;
    try {
      const manifest = readPluginManifest(manifestPath(location));
      name = manifest.name;
      const loaded: Record<string, unknown> = await import(pathToFileURL(location).href);
      if (!Object.hasOwn(loaded, 'default')) {
        report(`error: plugin has no default export: ${entry.module}`);
        continue;
      }
      if (!isPlugin(loaded.default)) throw new Error('default export must implement activate');
      await manager.activate({ manifest, plugin: loaded.default, options: entry.options });
    } catch (error) {
      report(`error: plugin failed to activate: ${name} (${errorReason(error)})`);
    }
  }
}
