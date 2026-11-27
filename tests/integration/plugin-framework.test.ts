import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EditorSession } from '../../src/application/EditorSession.js';
import { AttributeRegistry } from '../../src/application/extensions/AttributeRegistry.js';
import { TreeDecoratorRegistry } from '../../src/application/extensions/TreeDecoratorRegistry.js';
import { createBuiltinCommandRegistry } from '../../src/host/createBuiltinCommandRegistry.js';
import { createBuiltinShapeFactory } from '../../src/host/createBuiltinShapeFactory.js';
import { PluginManager } from '../../src/host/PluginManager.js';
import type { AttributeEdits, AttributeHandler, AttributeValue, CliCommand, DocumentView, PluginContext, ShapeView, Token, TreeDecoration, TreeDecorator } from '../../src/plugin-api.js';
import { CommandDispatcher } from '../../src/presentation/cli/CommandDispatcher.js';

class Echo implements CliCommand {
  readonly name = 'echo';
  execute(args: readonly Token[]): string {
    if (args.length !== 1) throw new Error('usage: echo <text>');
    return args[0]!.value;
  }
  help(): readonly string[] { return ['echo <text>']; }
}

class Marker implements TreeDecorator {
  lastBaseline: DocumentView | undefined;
  constructor(readonly name: string, private readonly suffix: string) {}
  label(row: TreeDecoration): string | undefined { return row.node?.id === 'r' || !row.node ? this.suffix : undefined; }
  baseline(view: DocumentView): void { this.lastBaseline = view; }
}

class Resize implements AttributeHandler {
  readonly shapeType = 'rect';
  readonly attributeName = 'size';
  readonly valueKind = 'number';
  constructor(readonly name: string, private readonly fail = false) {}
  apply(target: ShapeView, value: AttributeValue, edits: AttributeEdits): void {
    edits.set(target.id, 'width', value);
    edits.set('second', 'height', value);
    if (this.fail) throw new Error('handler failed after two edits');
  }
}

function fixture() {
  const diagnostics: string[] = [];
  const report = (message: string) => { diagnostics.push(message); };
  const shapes = createBuiltinShapeFactory();
  const attributes = new AttributeRegistry();
  const decorators = new TreeDecoratorRegistry(report);
  const session = new EditorSession(shapes, undefined, attributes, decorators);
  const commands = createBuiltinCommandRegistry(session, decorators);
  const cli = new CommandDispatcher(commands);
  const manager = new PluginManager({ shapes, attributes, decorators, commands }, () => session.documentView(), report);
  return { session, commands, cli, attributes, decorators, manager, report, diagnostics };
}

describe('CLI framework extensions', () => {
  it('dispatches a registered command, exposes its help, and preserves redo while querying', () => {
    const { cli, commands } = fixture();
    expect(() => cli.dispatch('echo word')).toThrow('unknown command: echo');
    commands.register(new Echo());
    expect(() => commands.register(new Echo())).toThrow('duplicate registration: commands/echo');
    expect(cli.dispatch('help')?.endsWith('  help\n  echo <text>')).toBe(true);
    expect(cli.dispatch('echo "two words"')).toBe('two words');
    expect(() => cli.dispatch('echo')).toThrow('usage: echo <text>');
    cli.dispatch('init');
    cli.dispatch('create rect r 0 0 1 1');
    cli.dispatch('undo');
    cli.dispatch('echo word');
    expect(cli.dispatch('redo')).toBe('rect#r created');
  });

  it('decorates root, ordinary and subtree rows in order and supplies immutable baseline views', () => {
    const { cli, decorators } = fixture();
    const a = new Marker('a', '*');
    cli.dispatch('init');
    expect(cli.dispatch('tree')).toBe('svg (800x600)');
    decorators.register(a);
    decorators.register(new Marker('b', '(test)'));
    cli.dispatch('init');
    cli.dispatch('create rect r 0 0 1 1');
    expect(a.lastBaseline?.children).toEqual([]);
    expect(Object.isFrozen(a.lastBaseline?.children)).toBe(true);
    expect(cli.dispatch('tree')).toContain('svg (800x600) * (test)\n└── rect#r');
    expect(cli.dispatch('tree')?.endsWith(' * (test)')).toBe(true);
    expect(cli.dispatch('tree r')).toBe('rect#r  x=0 y=0 w=1 h=1 * (test)');
  });

  it.each([false, true])('keeps edit snapshots and history consistent (handler failure: %s)', fail => {
    const { cli, session, attributes } = fixture();
    attributes.register(new Resize('resize', fail));
    expect(() => attributes.register(new Resize('duplicate'))).toThrow('duplicate registration: attributes/duplicate');
    cli.dispatch('init');
    cli.dispatch('create rect r 0 0 1 1');
    cli.dispatch('create rect second 0 0 2 2');
    cli.dispatch('move r 4 0');
    cli.dispatch('undo');
    const first = session.findById('r');
    const second = session.findById('second');
    const assertValues = (width: number, height: number) => {
      expect(session.findById('r')).toBe(first);
      expect(session.findById('second')).toBe(second);
      expect(first.attributeValue('width')).toBe(width);
      expect(second.attributeValue('height')).toBe(height);
    };
    if (fail) {
      expect(() => cli.dispatch('set r size 7')).toThrow('handler failed after two edits');
      assertValues(1, 2);
      expect(cli.dispatch('redo')).toBe('rect#r moved to (4,0)');
    } else {
      cli.dispatch('set r size 7');
      assertValues(7, 7);
      cli.dispatch('undo');
      assertValues(1, 2);
      cli.dispatch('redo');
      assertValues(7, 7);
    }
    cli.dispatch('set r fill red');
    expect(first.fill).toBe('red');
    expect(() => cli.dispatch('set r missing red')).toThrow('unknown attribute: missing');
  });
});

describe('plugin assembly', () => {
  it('uses the same path for code and configured plugins, resolves packages and discards failed registrations', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'svg-plugins-'));
    const write = (file: string, contents: string) => {
      const path = join(directory, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, contents);
    };
    const plugin = (folder: string, name: string, commands: string[], source: string) => {
      write(`${folder}/package.json`, JSON.stringify({ name, type: 'module', main: 'index.js', contributes: { commands } }));
      write(`${folder}/index.js`, source);
    };
    const runConfig = (commands: string) => {
      const entry = fileURLToPath(new URL('../../dist/main.js', import.meta.url));
      const run = spawnSync(process.execPath, [entry, '--config', 'plugins.config.json'], {
        cwd: directory, input: commands, encoding: 'utf8', timeout: 5_000,
      });
      expect(run.error).toBeUndefined();
      expect(run.status).toBe(0);
      expect(run.stderr).toBe('');
      return run.stdout.trimEnd().split('\n');
    };
    const command = (name: string, result = '"ok"') =>
      `{ name: "${name}", execute() { return ${result}; }, help() { return ["${name}"]; } }`;
    const register = (name: string) => `ctx.registerCommand(${command(name)})`;
    try {
      plugin('node_modules/configured', 'configured', ['configured'],
        `export default { activate(ctx, options) { ctx.registerCommand(${command('configured', 'options.value')}); } };`);
      plugin('no-default', 'no-default', [], 'export const x = 1;');
      plugin('mismatch', 'mismatch', ['declared'], `export default { activate(ctx) { ${register('leak1')}; } };`);
      plugin('throwing', 'throwing', ['leak2'], `export default { activate(ctx) { ${register('leak2')}; throw new Error('boom'); } };`);
      plugin('duplicate', 'duplicate', ['leak3'], `export default { activate(ctx) { ${register('leak3')}; try { ${register('help')}; } catch {} } };`);
      plugin('broken', 'broken', [], 'import "./missing-dependency.js"; export default {};');
      write('plugins.config.json', JSON.stringify({ plugins: [
        { module: './skip-not-installed', enabled: false }, { module: './missing' }, { module: './no-default' },
        { module: './mismatch' }, { module: './throwing' }, { module: './duplicate' }, { module: './broken' },
        { module: 'configured', options: { value: 'same' } },
      ] }));
      const output = runConfig('configured\nhelp\nleak1\nleak2\nleak3\n');
      const a = fixture();
      await a.manager.activate({
        manifest: { name: 'configured', contributes: { commands: ['configured'] } }, options: { value: 'same' },
        plugin: { activate(ctx: PluginContext, options) {
          ctx.registerCommand({ name: 'configured', execute: () => (options as { value: string }).value, help: () => ['configured'] });
        } },
      });
      const banner = output.findIndex(line => line.startsWith('svg-editor'));
      expect(banner).toBe(6);
      expect(output.slice(0, banner)).toEqual([
        'error: plugin not found: ./missing',
        'error: plugin has no default export: ./no-default',
        expect.stringMatching(/^error: plugin manifest mismatch: mismatch /),
        'error: plugin failed to activate: throwing (boom)',
        'error: duplicate registration: commands/help',
        expect.stringMatching(/^error: plugin failed to activate: broken .*missing-dependency/),
      ]);
      expect(output.slice(banner + 1).join('\n')).toBe([
        a.cli.dispatch('configured'), a.cli.dispatch('help'),
        'error: unknown command: leak1', 'error: unknown command: leak2', 'error: unknown command: leak3',
      ].join('\n'));
      write('plugins.config.json', JSON.stringify({ plugins: [{ module: 'configured' }, { enabled: false }] }));
      const invalid = runConfig('init\nconfigured\n');
      expect(invalid[0]).toBe('error: invalid plugin config');
      expect(invalid.slice(2)).toEqual(['canvas 800x600 created', 'error: unknown command: configured']);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
