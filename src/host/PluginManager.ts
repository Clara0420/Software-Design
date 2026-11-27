import { AttributeRegistry } from '../application/extensions/AttributeRegistry.js';
import type { DocumentView } from '../application/extensions/DocumentView.js';
import { TreeDecoratorRegistry } from '../application/extensions/TreeDecoratorRegistry.js';
import { ShapeFactory } from '../domain/ShapeFactory.js';
import type { Plugin, PluginContext } from '../extensions/Plugin.js';
import { CommandRegistry } from '../presentation/cli/CommandRegistry.js';
import { categories, parsePluginManifest, type Category, type PluginManifest } from './PluginManifest.js';

export interface PluginRegistries {
  readonly shapes: ShapeFactory;
  readonly commands: CommandRegistry;
  readonly decorators: TreeDecoratorRegistry;
  readonly attributes: AttributeRegistry;
}

export interface CodePlugin {
  readonly manifest: PluginManifest;
  readonly plugin: Plugin;
  readonly options?: unknown;
}

function namesOf(registries: PluginRegistries): Record<Category, readonly string[]> {
  return {
    shapes: registries.shapes.types,
    commands: [...registries.commands.named.entries.keys()],
    decorators: [...registries.decorators.named.entries.keys()],
    attributes: [...registries.attributes.named.entries.keys()],
  };
}

function copy(source: PluginRegistries, target: PluginRegistries): void {
  target.shapes.copyFrom(source.shapes);
  target.commands.named.copyFrom(source.commands.named);
  target.decorators.named.copyFrom(source.decorators.named);
  target.attributes.copyFrom(source.attributes);
}

function normalized(names: Partial<Record<Category, readonly string[]>>): string {
  return JSON.stringify(Object.fromEntries(categories.map(category => [
    category, [...new Set(names[category] ?? [])].sort(),
  ])));
}

export function errorReason(error: unknown): string {
  return (error instanceof Error ? error.message : String(error)).replace(/[\r\n]+/g, ' ');
}

export class PluginManager {
  constructor(
    private readonly active: PluginRegistries,
    private readonly getDocument: () => DocumentView,
    private readonly report: (message: string) => void,
  ) {}

  async activate({ manifest, plugin, options }: CodePlugin): Promise<void> {
    const staged = {
      shapes: new ShapeFactory(), commands: new CommandRegistry(),
      decorators: new TreeDecoratorRegistry(), attributes: new AttributeRegistry(),
    };
    copy(this.active, staged);
    const before = namesOf(staged);
    let open = true;
    let registrationFailed = false;
    let registrationError: unknown;
    const register = (operation: () => void): void => {
      if (!open) throw new Error('plugin registration is closed');
      try {
        operation();
      } catch (error) {
        if (!registrationFailed) registrationError = error;
        registrationFailed = true;
        throw error;
      }
    };
    const context: PluginContext = Object.freeze<PluginContext>({
      registerShape: provider => register(() => staged.shapes.register(provider)),
      registerCommand: command => register(() => staged.commands.register(command)),
      registerTreeDecorator: decorator => register(() => staged.decorators.register(decorator)),
      registerAttributeHandler: handler => register(() => staged.attributes.register(handler)),
      getDocument: this.getDocument,
    });

    try {
      const declared = normalized(parsePluginManifest(manifest).contributes ?? {});
      await plugin.activate(context, options);
      open = false;
      if (registrationFailed) throw registrationError;
      const after = namesOf(staged);
      const added = Object.fromEntries(categories.map(category => [
        category, after[category].filter(name => !before[category].includes(name)),
      ]));
      const registered = normalized(added);
      if (declared !== registered) {
        this.report(`error: plugin manifest mismatch: ${manifest.name} (declared: ${declared}, registered: ${registered})`);
        return;
      }
      copy(staged, this.active);
    } catch (error) {
      const reason = errorReason(registrationFailed ? registrationError : error);
      this.report(reason.startsWith('duplicate registration:')
        ? `error: ${reason}` : `error: plugin failed to activate: ${manifest.name} (${reason})`);
    } finally {
      open = false;
    }
  }
}
