import { createBuiltinCommandRegistry } from '../../src/host/createBuiltinCommandRegistry.js';
import { describe, expect, it } from 'vitest';
import { EditorSession } from '../../src/application/EditorSession.js';
import { ShapeFactory } from '../../src/domain/ShapeFactory.js';
import { createBuiltinShapeFactory } from '../../src/host/createBuiltinShapeFactory.js';
import { SvgParser } from '../../src/infrastructure/svg/SvgParser.js';
import { SvgSerializer } from '../../src/infrastructure/svg/SvgSerializer.js';
import { ContainerShape, Shape, type CreateShape, type ParameterSpec, type ShapeDescription, type ShapeParameters, type ShapeProvider, type ShapeSvgInput } from '../../src/plugin-api.js';
import { CommandDispatcher } from '../../src/presentation/cli/CommandDispatcher.js';

class Marker extends Shape {
  #x: number;
  #y: number;

  constructor(id: string, x = 0, y = 0) {
    super(id);
    this.#x = x;
    this.#y = y;
  }

  override get type(): string { return 'marker'; }
  override describe(): ShapeDescription {
    return { fields: { x: this.#x, y: this.#y }, position: [[this.#x, this.#y]] };
  }

  override savePosition(): () => void { return this.assign(this.#x, this.#y); }
  protected override saveGeometry(): () => void { return this.savePosition(); }
  protected override prepareMove(dx: number, dy: number): () => void {
    return this.assign(this.#x + dx, this.#y + dy);
  }
  protected override prepareScale(factor: number): () => void {
    return this.assign(this.#x * factor, this.#y * factor);
  }
  private assign(x: number, y: number): () => void {
    return () => { this.#x = x; this.#y = y; };
  }
}

class MarkerProvider implements ShapeProvider {
  readonly type = 'marker';
  readonly parameters: readonly ParameterSpec[] = [
    { name: 'x', kind: 'number', optional: false },
    { name: 'y', kind: 'number', optional: false },
  ];

  create(id: string, parameters: ShapeParameters): Shape {
    return new Marker(id, parameters.x as number, parameters.y as number);
  }
}

class Anchor extends ContainerShape {
  constructor(id: string) { super(id); }

  override get type(): string { return 'anchor'; }
  override get svgTag(): string { return 'g'; }
  override get svgKind(): string { return 'anchor'; }
  override get canUngroup(): boolean { return false; }
  override describe(): ShapeDescription { return {}; }

  override validateChildren(children: readonly Shape[]): void {
    if (!children.some(child => child.id === `${this.id}-pin` && child.type === 'marker')) {
      throw new Error(`required pin missing: ${this.id}`);
    }
  }
}

class AnchorProvider implements ShapeProvider {
  readonly type = 'anchor';
  readonly svgTag = 'g';
  readonly svgKind = 'anchor';
  readonly parameters: readonly ParameterSpec[] = [];

  create(id: string, _parameters: ShapeParameters, createShape: CreateShape): Shape {
    const anchor = new Anchor(id);
    anchor.replaceChildren([createShape('marker', `${id}-pin`, { x: 0, y: 0 })]);
    return anchor;
  }

  read({ id }: ShapeSvgInput): Shape { return new Anchor(id); }
}

describe('shape provider extension point', () => {
  it('uses a provider for CLI creation, help, display, movement and SVG round trips', () => {
    const factory = new ShapeFactory();
    factory.register(new MarkerProvider());
    const session = new EditorSession(factory);
    const cli = new CommandDispatcher(createBuiltinCommandRegistry(session));
    expect(cli.dispatch('help')).toContain('  create marker <id> <x> <y> [in <containerId>]');
    expect(cli.dispatch('help')).not.toContain('  create rect');
    cli.dispatch('init');
    expect(cli.dispatch('create marker p 1 2')).toBe('marker#p created');
    expect(cli.dispatch('move p 2 3')).toBe('marker#p moved to (3,5)');
    expect(cli.dispatch('tree p')).toBe('marker#p  x=3 y=5');
    expect(cli.dispatch('show p')).toBe('marker#p  parent=svg\n  x=3 y=5');
    const serializer = new SvgSerializer();
    const output = serializer.serialize(session.document);
    expect(output).toContain('<marker id="p" x="3" y="5"/>');
    const loaded = new SvgParser(factory).parse(output);
    expect(loaded.elementCount).toBe(1);
    expect(loaded.document.findById('p')).toBeInstanceOf(Marker);
    expect(serializer.serialize(loaded.document)).toBe(output);
    expect(() => new SvgParser(new ShapeFactory()).parse(output)).toThrow('unsupported SVG element: marker');
  });

  it('rejects duplicate registrations without replacing the first provider', () => {
    const factory = new ShapeFactory();
    factory.register(new MarkerProvider());
    expect(() => factory.register(new MarkerProvider())).toThrow('duplicate registration: shapes/marker');
    class ConflictingProvider implements ShapeProvider {
      readonly type = 'conflict';
      readonly svgTag = 'marker';
      readonly parameters = [];
      create(id: string): Shape { return new Marker(id); }
    }
    expect(() => factory.register(new ConflictingProvider())).toThrow('duplicate SVG shape mapping: marker');
    expect(factory.types).toEqual(['marker']);
    expect(factory.create('marker', 'p', { x: 1, y: 2 })).toBeInstanceOf(Marker);
  });

  it('rejects a provider that produces a mismatched model without changing the document', () => {
    class MismatchedProvider implements ShapeProvider {
      readonly type = 'mismatch';
      readonly parameters = [];
      create(id: string): Shape { return new Marker(id); }
    }
    const factory = new ShapeFactory();
    factory.register(new MismatchedProvider());
    const session = new EditorSession(factory);
    const document = session.init();
    expect(() => session.create('mismatch', 'x', {})).toThrow('invalid shape from provider: mismatch');
    expect(document.children).toEqual([]);
    expect(() => session.undo()).toThrow('undo not allowed after io command');
  });

  it('uses a declared SVG kind and falls back to the ordinary tag when its provider is absent', () => {
    const factory = createBuiltinShapeFactory();
    factory.register(new MarkerProvider());
    const fallbackParser = new SvgParser(factory);
    const source = '<svg width="1" height="1"><g id="a" data-kind="anchor"><marker id="a-pin" x="0" y="0"/></g></svg>';
    expect(fallbackParser.parse(source).document.findById('a')?.type).toBe('g');

    factory.register(new AnchorProvider());
    const loaded = new SvgParser(factory).parse(source);
    const anchor = loaded.document.findById('a');
    expect(anchor).toBeInstanceOf(Anchor);
    expect(anchor?.children[0]).toBe(loaded.document.findById('a-pin'));
    expect(new SvgSerializer().serialize(loaded.document)).toContain('<g id="a" data-kind="anchor">');
    expect(() => new SvgParser(factory).parse('<svg width="1" height="1"><g id="a" data-kind="anchor"/></svg>'))
      .toThrow('required pin missing: a');
  });

  it('applies a composite invariant before structural changes, preserving nodes and history on failure', () => {
    const factory = createBuiltinShapeFactory();
    factory.register(new MarkerProvider());
    factory.register(new AnchorProvider());
    const session = new EditorSession(factory);
    const cli = new CommandDispatcher(createBuiltinCommandRegistry(session));
    cli.dispatch('init');
    cli.dispatch('create anchor a');
    cli.dispatch('create g other');
    cli.dispatch('create marker extra 1 2 in a');
    cli.dispatch('move a 2 3');
    cli.dispatch('undo');
    const before = cli.dispatch('tree');
    const anchor = session.findById('a');
    const pin = session.findById('a-pin');

    expect(() => cli.dispatch('delete a-pin')).toThrow('required pin missing: a');
    expect(() => cli.dispatch('addto other a-pin')).toThrow('required pin missing: a');
    expect(() => cli.dispatch('group detached a-pin')).toThrow('required pin missing: a');
    expect(() => cli.dispatch('ungroup a')).toThrow('cannot ungroup composite shape: a');
    expect(cli.dispatch('tree')).toBe(before);
    expect(session.findById('a-pin')).toBe(pin);
    expect(pin.parent).toBe(anchor);
    expect(cli.dispatch('redo')).toBe('anchor#a moved by (2,3)');
    cli.dispatch('delete a');
    cli.dispatch('undo');
    expect(session.findById('a')).toBe(anchor);
    expect(session.findById('a-pin')).toBe(pin);
  });
});
