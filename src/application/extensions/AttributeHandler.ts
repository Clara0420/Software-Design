import type { ShapeView } from './DocumentView.js';

export type AttributeValue = number | string;

export interface AttributeEdits {
  find(id: string): ShapeView;
  value(id: string, attribute: string): AttributeValue | undefined;
  set(id: string, attribute: string, value: AttributeValue): void;
}

export interface AttributeFeedback {
  readonly applied?: string;
  readonly restored?: string;
}

export interface AttributeHandler {
  readonly name: string;
  readonly shapeType: string;
  readonly attributeName: string;
  readonly valueKind: 'number' | 'string';
  apply(target: ShapeView, value: AttributeValue, edits: AttributeEdits): AttributeFeedback | void;
}
