import { EditorSession } from './application/EditorSession.js';
import { AttributeRegistry } from './application/extensions/AttributeRegistry.js';
import { TreeDecoratorRegistry } from './application/extensions/TreeDecoratorRegistry.js';
import { createBuiltinCommandRegistry } from './host/createBuiltinCommandRegistry.js';
import { createBuiltinShapeFactory } from './host/createBuiltinShapeFactory.js';
import { loadPluginConfig } from './host/loadPluginConfig.js';
import { PluginManager, type CodePlugin } from './host/PluginManager.js';
import { SvgFileRepository } from './infrastructure/SvgFileRepository.js';
import { SvgParser } from './infrastructure/svg/SvgParser.js';
import { CommandDispatcher } from './presentation/cli/CommandDispatcher.js';
import { REPL } from './presentation/cli/REPL.js';

const codePlugins: readonly CodePlugin[] = [];
const report = (message: string) => { process.stdout.write(`${message}\n`); };
const shapes = createBuiltinShapeFactory();
const attributes = new AttributeRegistry();
const decorators = new TreeDecoratorRegistry(report);
const session = new EditorSession(shapes, new SvgFileRepository(new SvgParser(shapes)), attributes, decorators);
const commands = createBuiltinCommandRegistry(session, decorators);
const manager = new PluginManager({ shapes, commands, decorators, attributes }, () => session.documentView(), report);
const [flag, config, ...extra] = process.argv.slice(2);
if (flag === undefined) {
  for (const entry of codePlugins) await manager.activate(entry);
} else if (flag === '--config' && config && !extra.length) {
  await loadPluginConfig(config, manager, report);
} else {
  report('error: invalid plugin config');
}
const dispatcher = new CommandDispatcher(commands);
await new REPL(dispatcher).run(process.stdin, process.stdout, Boolean(process.stdin.isTTY && process.stdout.isTTY));
