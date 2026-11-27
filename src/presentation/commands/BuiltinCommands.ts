import type { EditorSession } from '../../application/EditorSession.js';
import { TreeFormatter } from '../formatters/TreeFormatter.js';
import { EditResultFormatter } from '../formatters/EditResultFormatter.js';
import { ShowFormatter } from '../formatters/ShowFormatter.js';
import { HelpFormatter } from '../formatters/HelpFormatter.js';
import { CommandParser, type Token } from '../cli/CommandParser.js';
import type { CommandRegistry } from '../cli/CommandRegistry.js';
import { BuiltinCommand } from './BuiltinCommand.js';

export class BuiltinCommands {
  constructor(
    private readonly session: EditorSession,
    private readonly parser = new CommandParser(),
    private readonly formatter = new TreeFormatter(),
    private readonly editFormatter = new EditResultFormatter(),
    private readonly showFormatter = new ShowFormatter(),
    private readonly helpFormatter = new HelpFormatter(),
  ) {}

  register(registry: CommandRegistry): void {
    const register = (name: string, help: string | (() => readonly string[]), run: (args: readonly Token[]) => string) =>
      registry.register(new BuiltinCommand(name, help, run));
    const values = (run: (args: string[]) => string) => (args: readonly Token[]) =>
      run(args.map(token => token.value));

    register('init', 'init [w] [h]', values(args => this.init(args)));
    register('read', 'read <file.svg>', values(args => this.read(args)));
    register('save', 'save [file.svg]', values(args => this.save(args)));
    register('canvas', 'canvas [w] [h]', values(args => this.canvas(args)));
    register('create', () => this.shapeUsages(), args => this.create(args));
    register('tree', 'tree [id]', values(args => this.tree(args)));
    register('show', 'show <id>', values(args => this.show(args)));
    register('move', 'move <id> <dx> <dy>', values(args => this.move(args)));
    register('set', 'set <id> <attr> <value>', values(args => this.set(args)));
    register('scale', 'scale <id> <factor>', values(args => this.scale(args)));
    register('group', 'group <newGid> <id1> [id2 ...]', values(args => this.group(args)));
    register('ungroup', 'ungroup <gid>', values(args => this.ungroup(args)));
    register('addto', 'addto <gid> <id>', values(args => this.addTo(args)));
    register('delete', 'delete <id>', values(args => this.delete(args)));
    register('front', 'front <id>', values(args => this.reorder('front', args)));
    register('back', 'back <id>', values(args => this.reorder('back', args)));
    register('undo', 'undo', args => this.undo(args));
    register('redo', 'redo', args => this.redo(args));
    register('help', 'help', args => this.help(args, registry));
  }

  private init(args: string[]): string {
    if (args.length > 2) throw new Error('usage: init [w] [h]');
    const width = args[0] === undefined ? 800 : this.parser.number(args[0]);
    const height = args[1] === undefined ? 600 : this.parser.number(args[1]);
    const document = this.session.init(width, height);
    return `canvas ${document.width}x${document.height} created`;
  }

  private read(args: string[]): string {
    if (args.length !== 1 || args[0] === undefined) throw new Error('usage: read <file.svg>');
    const result = this.session.read(args[0]);
    return [...result.warnings, `read ${result.path} (${result.elementCount} elements)`].join('\n');
  }

  private save(args: string[]): string {
    void this.session.document;
    if (args.length > 1) throw new Error('usage: save [file.svg]');
    const result = this.session.save(args[0]);
    return `saved to ${result.path} (${result.elementCount} elements)`;
  }

  private canvas(args: string[]): string {
    const document = this.session.document;
    if (args.length === 0) return `canvas ${document.width}x${document.height}`;
    if (args.length !== 2 || args[0] === undefined || args[1] === undefined) {
      throw new Error('usage: canvas [w] [h]');
    }
    const resized = this.session.resizeCanvas(this.parser.number(args[0]), this.parser.number(args[1]));
    return `canvas resized to ${resized.width}x${resized.height}`;
  }

  private create(args: readonly Token[]): string {
    // Session readiness precedes argument errors for editing commands.
    void this.session.document;
    const [typeToken, idToken, ...parameters] = args;
    if (!typeToken || !idToken) throw new Error('usage: create <type> <id> [params] [in <containerId>]');
    const type = typeToken.value;
    const specs = this.session.parametersFor(type);
    const required = specs.filter(spec => !spec.optional).length;
    let containerId: string | undefined;
    const clause = parameters.findIndex((token, index) => index >= required && token.value === 'in' && !token.quoted);
    if (clause !== -1) {
      if (clause !== parameters.length - 2) throw new Error('usage: in <containerId>');
      containerId = parameters[clause + 1]!.value;
      parameters.splice(clause);
    }
    if (parameters.length < required || parameters.length > specs.length) {
      throw new Error(`usage: create ${type} <id> ${specs.map(spec => spec.optional ? `[${spec.name}]` : `<${spec.name}>`).join(' ')} [in <containerId>]`);
    }
    const values: Record<string, number | string> = Object.create(null);
    parameters.forEach((token, index) => {
      const spec = specs[index]!;
      values[spec.name] = spec.kind === 'number' ? this.parser.number(token.value) : token.value;
    });
    const shape = this.session.create(type, idToken.value, values, containerId);
    return this.editFormatter.format({ action: 'created', shape });
  }

  private move(args: string[]): string {
    void this.session.document;
    const [id, dx, dy] = args;
    if (args.length !== 3 || id === undefined || dx === undefined || dy === undefined) {
      throw new Error('usage: move <id> <dx> <dy>');
    }
    return this.editFormatter.format(this.session.move(id, this.parser.number(dx), this.parser.number(dy)));
  }

  private undo(args: readonly Token[]): string {
    void this.session.document;
    if (args.length !== 0) throw new Error('usage: undo');
    return this.editFormatter.format(this.session.undo());
  }

  private group(args: string[]): string {
    void this.session.document;
    const [id, ...ids] = args;
    if (id === undefined || ids.length === 0) throw new Error('usage: group <newGid> <id1> [id2 ...]');
    return this.editFormatter.format(this.session.group(id, ids));
  }

  private ungroup(args: string[]): string {
    void this.session.document;
    if (args.length !== 1 || args[0] === undefined) throw new Error('usage: ungroup <gid>');
    return this.editFormatter.format(this.session.ungroup(args[0]));
  }

  private addTo(args: string[]): string {
    void this.session.document;
    if (args.length !== 2 || args[0] === undefined || args[1] === undefined) throw new Error('usage: addto <gid> <id>');
    return this.editFormatter.format(this.session.addTo(args[0], args[1]));
  }

  private delete(args: string[]): string {
    void this.session.document;
    if (args.length !== 1 || args[0] === undefined) throw new Error('usage: delete <id>');
    return this.editFormatter.format(this.session.delete(args[0]));
  }

  private reorder(edge: 'front' | 'back', args: string[]): string {
    void this.session.document;
    if (args.length !== 1 || args[0] === undefined) throw new Error(`usage: ${edge} <id>`);
    return this.editFormatter.format(edge === 'front' ? this.session.front(args[0]) : this.session.back(args[0]));
  }

  private set(args: string[]): string {
    void this.session.document;
    const [id, attribute, value] = args;
    if (args.length !== 3 || id === undefined || attribute === undefined || value === undefined) {
      throw new Error('usage: set <id> <attr> <value>');
    }
    const parsed = this.session.attributeKind(id, attribute) === 'number' ? this.parser.number(value) : value;
    return this.editFormatter.format(this.session.set(id, attribute, parsed));
  }

  private scale(args: string[]): string {
    void this.session.document;
    const [id, factor] = args;
    if (args.length !== 2 || id === undefined || factor === undefined) {
      throw new Error('usage: scale <id> <factor>');
    }
    return this.editFormatter.format(this.session.scale(id, this.parser.number(factor)));
  }

  private redo(args: readonly Token[]): string {
    void this.session.document;
    if (args.length !== 0) throw new Error('usage: redo');
    return this.editFormatter.format(this.session.redo());
  }

  private tree(args: string[]): string {
    const document = this.session.document;
    if (args.length > 1) throw new Error('usage: tree [id]');
    return args[0] === undefined
      ? this.formatter.document(document)
      : this.formatter.shape(this.session.findById(args[0]), document);
  }

  private show(args: string[]): string {
    void this.session.document;
    if (args.length !== 1 || args[0] === undefined) throw new Error('usage: show <id>');
    return this.showFormatter.shape(this.session.findById(args[0]));
  }

  private shapeUsages(): readonly string[] {
    return this.session.shapeTypes.map(type => {
      const parameters = this.session.parametersFor(type)
        .map(spec => spec.optional ? `[${spec.name}]` : `<${spec.name}>`);
      return ['create', type, '<id>', ...parameters, '[in <containerId>]'].join(' ');
    });
  }

  private help(args: readonly Token[], registry: CommandRegistry): string {
    if (args.length !== 0) throw new Error('usage: help');
    return this.helpFormatter.format(registry.helpLines());
  }
}
