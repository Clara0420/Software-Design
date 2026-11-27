import type { TreeDecoratorRegistry } from '../application/extensions/TreeDecoratorRegistry.js';
import { TreeFormatter } from '../presentation/formatters/TreeFormatter.js';
import type { EditorSession } from '../application/EditorSession.js';
import { CommandRegistry } from '../presentation/cli/CommandRegistry.js';
import { BuiltinCommands } from '../presentation/commands/BuiltinCommands.js';

export function createBuiltinCommandRegistry(session: EditorSession, decorators?: TreeDecoratorRegistry): CommandRegistry {
  const registry = new CommandRegistry();
  new BuiltinCommands(session, undefined, new TreeFormatter(decorators)).register(registry);
  return registry;
}
