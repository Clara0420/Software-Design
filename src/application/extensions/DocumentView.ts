import { ContainerShape } from '../../domain/ContainerShape.js';
import type { Document } from '../../domain/Document.js';
import type { Shape } from '../../domain/Shape.js';
import type { ShapeFields } from '../../domain/ShapeDescription.js';

export interface ShapeView {
  readonly id: string;
  readonly type: string;
  readonly isContainer: boolean;
  readonly fields: ShapeFields;
  readonly text: string | undefined;
  readonly fill: string | undefined;
  readonly stroke: string | undefined;
  readonly strokeWidth: number | undefined;
  readonly children: readonly ShapeView[];
}

export interface DocumentView {
  readonly width: number;
  readonly height: number;
  readonly children: readonly ShapeView[];
}

export function viewShape(shape: Shape): ShapeView {
  const { fields, text } = shape.describe();
  return Object.freeze({
    id: shape.id, type: shape.type, isContainer: shape instanceof ContainerShape,
    fields: Object.freeze({ ...fields }), text,
    fill: shape.fill, stroke: shape.stroke, strokeWidth: shape.strokeWidth,
    children: Object.freeze(shape.children.map(viewShape)),
  });
}

export function viewDocument(document: Document): DocumentView {
  return Object.freeze({
    width: document.width, height: document.height,
    children: Object.freeze(document.children.map(viewShape)),
  });
}
