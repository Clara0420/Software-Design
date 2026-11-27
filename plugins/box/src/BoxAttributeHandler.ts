import type { AttributeEdits, AttributeFeedback, AttributeHandler, AttributeValue, ShapeView } from 'svg-cli-editor/plugin-api';
import { boxParts } from './BoxShape.js';

export class BoxAttributeHandler implements AttributeHandler {
  readonly shapeType = 'box';
  readonly valueKind = 'string';
  readonly name: string;

  constructor(readonly attributeName: 'fill' | 'label') { this.name = `box-${attributeName}`; }

  apply(target: ShapeView, value: AttributeValue, edits: AttributeEdits): AttributeFeedback {
    const { rectangle, label } = boxParts(target.id);
    if (this.attributeName === 'fill') {
      edits.set(rectangle, 'fill', value);
      return { applied: `fill propagated to ${rectangle}`, restored: `fill restored on ${rectangle}` };
    }

    const previous = edits.value(label, 'text');
    edits.set(label, 'text', value);
    return {
      applied: `label updated: ${JSON.stringify(value)}`,
      restored: `label restored: ${JSON.stringify(previous)}`,
    };
  }
}
