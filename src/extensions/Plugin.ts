import type { ShapeProvider } from '../domain/ShapeProvider.js';
import type { CliCommand } from '../presentation/cli/CliCommand.js';
import type { AttributeHandler } from '../application/extensions/AttributeHandler.js';
import type { DocumentView } from '../application/extensions/DocumentView.js';
import type { TreeDecorator } from '../application/extensions/TreeDecorator.js';

export interface PluginContext {
  registerShape(provider: ShapeProvider): void;
  registerCommand(command: CliCommand): void;
  registerTreeDecorator(decorator: TreeDecorator): void;
  registerAttributeHandler(handler: AttributeHandler): void;
  getDocument(): DocumentView;
}

export interface Plugin {
  activate(context: PluginContext, options?: unknown): void | Promise<void>;
}
