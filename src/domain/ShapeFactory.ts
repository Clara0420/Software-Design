import { ContainerShape } from './ContainerShape.js';
import { Shape } from './Shape.js';
import type { CreateShape, ParameterSpec, ShapeParameters, ShapeProvider, ShapeStyles, ShapeSvgInput } from './ShapeProvider.js';

interface Registration {
  readonly type: string;
  readonly provider: ShapeProvider;
  readonly parameters: readonly ParameterSpec[];
  readonly tag: string;
  readonly kind: string | undefined;
}

/** One registry for CLI creation and SVG hydration. Registration order drives shape help. */
export class ShapeFactory {
  #byType = new Map<string, Registration>();
  #bySvg = new Map<string, Registration>();
  readonly #createShape: CreateShape = (type, id, parameters) => this.create(type, id, parameters);

  constructor(private readonly groupingType?: string) {}

  register(provider: ShapeProvider): void {
    const { type, svgKind: kind } = provider;
    if (this.#byType.has(type)) throw new Error(`duplicate registration: shapes/${type}`);
    const tag = provider.svgTag ?? type;
    const key = this.svgKey(tag, kind);
    if (this.#bySvg.has(key)) throw new Error(`duplicate SVG shape mapping: ${tag}${kind === undefined ? '' : `/${kind}`}`);
    const parameters = Object.freeze(provider.parameters.map(spec => Object.freeze({ ...spec })));
    const registered = { type, provider, parameters, tag, kind };
    this.#byType.set(type, registered);
    this.#bySvg.set(key, registered);
  }

  copyFrom(source: ShapeFactory): void {
    this.#byType = new Map(source.#byType);
    this.#bySvg = new Map(source.#bySvg);
  }

  get types(): readonly string[] { return Array.from(this.#byType.keys()); }

  parametersFor(type: string): readonly ParameterSpec[] { return this.registration(type).parameters; }

  create(type: string, id: string, parameters: ShapeParameters): Shape {
    return this.createFrom(this.registration(type), id, parameters);
  }

  createGroup(id: string): ContainerShape {
    if (this.groupingType === undefined) throw new Error('no grouping shape provider registered');
    const shape = this.create(this.groupingType, id, {});
    if (!(shape instanceof ContainerShape)) throw new Error('grouping shape provider must create a container');
    return shape;
  }

  readSvg(input: ShapeSvgInput, readStyles: () => ShapeStyles): Shape {
    const kind = input.attributes.get('data-kind');
    const registered = this.#bySvg.get(this.svgKey(input.tag, kind))
      ?? this.#bySvg.get(this.svgKey(input.tag, undefined));
    if (!registered) throw new Error(`unsupported SVG element: ${input.tag}`);

    const custom = registered.provider.read;
    const parameters = custom ? undefined : this.readParameters(registered.parameters, input);
    const styles = readStyles();
    const shape = custom
      ? this.checkResult(registered, input.id, custom.call(registered.provider, input))
      : this.createFrom(registered, input.id, parameters!);
    if (shape.children.length) throw new Error(`shape reader must return an empty node: ${registered.type}`);
    if (styles.fill !== undefined) shape.setOwnAttribute('fill', styles.fill);
    if (styles.stroke !== undefined) shape.setOwnAttribute('stroke', styles.stroke);
    if (styles.strokeWidth !== undefined) shape.setOwnAttribute('stroke-width', styles.strokeWidth);

    if (shape instanceof ContainerShape) {
      if (input.text.trim() !== '') throw new Error('group cannot contain text');
      shape.replaceChildren(input.readChildren());
    } else if (input.hasChildren) {
      throw new Error(`${input.tag} cannot contain child elements`);
    }
    return shape;
  }

  private readParameters(specs: readonly ParameterSpec[], input: ShapeSvgInput): ShapeParameters {
    const values: Record<string, number | string> = Object.create(null);
    for (const spec of specs) {
      if (spec.svgSource === 'style') continue;
      if (spec.svgSource === 'text') {
        values[spec.name] = input.text;
        continue;
      }
      const value = input.attributes.get(spec.name);
      if (value === undefined && spec.optional) continue;
      if (spec.kind === 'number') {
        values[spec.name] = input.number(spec.name);
      } else {
        if (value === undefined) throw new Error(`missing attribute: ${spec.name}`);
        values[spec.name] = value;
      }
    }
    return values;
  }

  private createFrom(registered: Registration, id: string, parameters: ShapeParameters): Shape {
    const specs = registered.parameters;
    for (const key of Object.keys(parameters)) {
      if (!specs.some(spec => spec.name === key)) throw new Error(`unknown parameter: ${key}`);
    }
    for (const spec of specs) {
      const value = Object.hasOwn(parameters, spec.name) ? parameters[spec.name] : undefined;
      if (value === undefined && spec.optional) continue;
      if (typeof value !== spec.kind || (typeof value === 'number' && !Number.isFinite(value))) {
        throw new Error(`invalid parameter: ${spec.name}`);
      }
    }
    return this.checkResult(registered, id, registered.provider.create(id, parameters, this.#createShape));
  }

  private checkResult(registered: Registration, id: string, shape: Shape): Shape {
    if (!(shape instanceof Shape) || shape.id !== id || shape.type !== registered.type || shape.parent
      || shape.svgTag !== registered.tag || shape.svgKind !== registered.kind) {
      throw new Error(`invalid shape from provider: ${registered.type}`);
    }
    return shape;
  }

  private registration(type: string): Registration {
    const registered = this.#byType.get(type);
    if (!registered) throw new Error(`unknown shape type: ${type} (is the plugin loaded?)`);
    return registered;
  }

  private svgKey(tag: string, kind: string | undefined): string { return JSON.stringify([tag, kind]); }
}
