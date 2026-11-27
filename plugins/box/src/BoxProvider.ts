import type { CreateShape, ParameterSpec, ShapeParameters, ShapeProvider, ShapeSvgInput } from 'svg-cli-editor/plugin-api';
import { BoxShape, boxParts } from './BoxShape.js';

export class BoxProvider implements ShapeProvider {
  readonly type = 'box';
  readonly svgTag = 'g';
  readonly svgKind = 'box';
  readonly parameters: readonly ParameterSpec[] = [
    ...['x', 'y', 'w', 'h'].map((name): ParameterSpec => ({ name, kind: 'number', optional: false })),
    { name: 'title', kind: 'string', optional: false },
  ];

  create(id: string, parameters: ShapeParameters, createShape: CreateShape): BoxShape {
    const box = new BoxShape(id);
    const { rectangle, label } = boxParts(id);
    const x = parameters.x as number;
    const y = parameters.y as number;
    const w = parameters.w as number;
    const h = parameters.h as number;
    const title = parameters.title as string;
    const rect = createShape('rect', rectangle, { x, y, width: w, height: h, fill: '#4a90d9' });
    const text = createShape('text', label, { x: x + w / 8, y: y + h / 2 + 5, text: title });
    box.replaceChildren([rect, text]);
    return box;
  }

  read(input: ShapeSvgInput): BoxShape {
    // ShapeFactory attaches the parsed children together and invokes validateChildren.
    return new BoxShape(input.id);
  }
}
