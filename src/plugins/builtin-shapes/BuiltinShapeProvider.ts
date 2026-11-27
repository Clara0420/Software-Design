import type { ParameterSpec, Shape, ShapeParameters, ShapeProvider } from '../../plugin-api.js';

export class BuiltinShapeProvider implements ShapeProvider {
  readonly parameters: readonly ParameterSpec[];

  constructor(
    readonly type: string,
    numbers: readonly string[],
    private readonly build: (id: string, parameters: ShapeParameters) => Shape,
    parameter?: ParameterSpec,
  ) {
    const required = numbers.map((name): ParameterSpec => ({ name, kind: 'number', optional: false }));
    this.parameters = parameter ? [...required, parameter] : required;
  }

  create(id: string, parameters: ShapeParameters): Shape { return this.build(id, parameters); }
}
