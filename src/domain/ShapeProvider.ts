import type { Shape } from './Shape.js';

export type ShapeParameters = Readonly<Record<string, number | string>>;
export type CreateShape = (type: string, id: string, parameters: ShapeParameters) => Shape;

export interface ParameterSpec {
  readonly name: string;
  readonly kind: 'number' | 'string';
  readonly optional: boolean;
  /** Defaults to an SVG attribute. Common styles are restored separately. */
  readonly svgSource?: 'text' | 'style';
}

export interface ShapeSvgInput {
  readonly id: string;
  readonly tag: string;
  readonly attributes: ReadonlyMap<string, string>;
  readonly text: string;
  readonly hasChildren: boolean;
  number(name: string): number;
  readChildren(): readonly Shape[];
}

export interface ShapeStyles {
  readonly fill?: string;
  readonly stroke?: string;
  readonly strokeWidth?: number;
}

/** A registered constructor and, when needed, a custom reader for one shape type. */
export interface ShapeProvider {
  readonly type: string;
  readonly parameters: readonly ParameterSpec[];
  readonly svgTag?: string;
  readonly svgKind?: string;
  create(id: string, parameters: ShapeParameters, createShape: CreateShape): Shape;
  /** Return a detached node without children. The reader attaches the parsed children. */
  read?(input: ShapeSvgInput): Shape;
}
