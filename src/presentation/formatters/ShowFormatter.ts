import { ContainerShape } from '../../domain/ContainerShape.js';
import type { Shape } from '../../domain/Shape.js';
import { formatFields } from './shapeFormatting.js';

export class ShowFormatter {
  shape(shape: Shape): string {
    const { fields, text } = shape.describe();
    const parent = shape.parent;
    const parentLabel = parent instanceof ContainerShape ? `${parent.svgTag}#${parent.id}` : 'svg';
    const properties = [
      formatFields(fields),
      text === undefined ? '' : `text=${JSON.stringify(text)}`,
      shape instanceof ContainerShape ? `children=${shape.children.length}` : '',
      shape.fill === undefined ? '' : `fill=${shape.fill}`,
      shape.stroke === undefined ? '' : `stroke=${shape.stroke}`,
      shape.strokeWidth === undefined ? '' : `stroke-width=${shape.strokeWidth}`,
    ].filter(Boolean);
    return [`${shape.type}#${shape.id}  parent=${parentLabel}`, ...properties.map(property => `  ${property}`)].join('\n');
  }
}
