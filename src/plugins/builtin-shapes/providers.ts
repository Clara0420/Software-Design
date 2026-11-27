import type { ParameterSpec, ShapeProvider } from '../../plugin-api.js';
import { BuiltinShapeProvider } from './BuiltinShapeProvider.js';
import { Circle } from './Circle.js';
import { Ellipse } from './Ellipse.js';
import { Group } from './Group.js';
import { Line } from './Line.js';
import { Rectangle } from './Rectangle.js';
import { TextShape } from './TextShape.js';

const fill: ParameterSpec = { name: 'fill', kind: 'string', optional: true, svgSource: 'style' };
const stroke: ParameterSpec = { name: 'stroke', kind: 'string', optional: true, svgSource: 'style' };
const text: ParameterSpec = { name: 'text', kind: 'string', optional: false, svgSource: 'text' };

export function builtinShapeProviders(): readonly ShapeProvider[] {
  return [
    new BuiltinShapeProvider('rect', ['x', 'y', 'width', 'height'],
      (id, p) => new Rectangle(id, p.x as number, p.y as number, p.width as number, p.height as number, p.fill as string | undefined), fill),
    new BuiltinShapeProvider('circle', ['cx', 'cy', 'r'],
      (id, p) => new Circle(id, p.cx as number, p.cy as number, p.r as number, p.fill as string | undefined), fill),
    new BuiltinShapeProvider('ellipse', ['cx', 'cy', 'rx', 'ry'],
      (id, p) => new Ellipse(id, p.cx as number, p.cy as number, p.rx as number, p.ry as number, p.fill as string | undefined), fill),
    new BuiltinShapeProvider('line', ['x1', 'y1', 'x2', 'y2'],
      (id, p) => new Line(id, p.x1 as number, p.y1 as number, p.x2 as number, p.y2 as number, p.stroke as string | undefined), stroke),
    new BuiltinShapeProvider('text', ['x', 'y'],
      (id, p) => new TextShape(id, p.x as number, p.y as number, p.text as string), text),
    new BuiltinShapeProvider('g', [], id => new Group(id)),
  ];
}
