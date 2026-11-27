import { EditorSession } from './application/EditorSession.js';
import { AttributeRegistry } from './application/extensions/AttributeRegistry.js';
import { TreeDecoratorRegistry } from './application/extensions/TreeDecoratorRegistry.js';
import { createBuiltinCommandRegistry } from './host/createBuiltinCommandRegistry.js';
import { createBuiltinShapeFactory } from './host/createBuiltinShapeFactory.js';
import { loadPluginConfig } from './host/loadPluginConfig.js';
import { readPluginManifest } from './host/PluginManifest.js';
import type { Plugin } from './plugin-api.js';
import { errorReason, PluginManager, type CodePlugin } from './host/PluginManager.js';
import { SvgFileRepository } from './infrastructure/SvgFileRepository.js';
import { SvgParser } from './infrastructure/svg/SvgParser.js';
import { CommandDispatcher } from './presentation/cli/CommandDispatcher.js';
import { REPL } from './presentation/cli/REPL.js';

const codePlugins = {
  stats: new URL('../plugins/stats/', import.meta.url),
  dir: new URL('../plugins/dir/', import.meta.url),
  box: new URL('../plugins/box/', import.meta.url),
  'modified-star': new URL('../plugins/modified-star/', import.meta.url),
} satisfies Readonly<Record<string, URL>>;

async function codePlugin(directory: URL): Promise<CodePlugin> {
  const manifest = readPluginManifest(new URL('package.json', directory));
  const { default: plugin } = await import(new URL('dist/index.js', directory).href) as { default: Plugin };
  return { manifest, plugin };
}
const report = (message: string) => { process.stdout.write(`${message}\n`); };
const shapes = createBuiltinShapeFactory();
const attributes = new AttributeRegistry();
const decorators = new TreeDecoratorRegistry(report);
const session = new EditorSession(shapes, new SvgFileRepository(new SvgParser(shapes)), attributes, decorators);
const commands = createBuiltinCommandRegistry(session, decorators);
const manager = new PluginManager({ shapes, commands, decorators, attributes }, () => session.documentView(), report);
const [flag, config, ...extra] = process.argv.slice(2);
if (flag === '--commands' && config && !extra.length && config.split(',').every(name => Object.hasOwn(codePlugins, name))) {
  for (const name of config.split(',')) {
    try {
      await manager.activate(await codePlugin(codePlugins[name as keyof typeof codePlugins]));
    } catch (error) {
      report(`error: plugin failed to activate: ${name} (${errorReason(error)})`);
    }
  }
} else if (flag === '--config' && config && !extra.length) {
  await loadPluginConfig(config, manager, report);
} else if (flag !== undefined) {
  report('error: invalid plugin config');
}
const dispatcher = new CommandDispatcher(commands);
await new REPL(dispatcher).run(process.stdin, process.stdout, Boolean(process.stdin.isTTY && process.stdout.isTTY));
