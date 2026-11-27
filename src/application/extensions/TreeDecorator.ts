import type { DocumentView, ShapeView } from './DocumentView.js';

export interface TreeDecoration {
  readonly document: DocumentView;
  /** Undefined on the SVG canvas row. */
  readonly node: ShapeView | undefined;
}

export interface TreeDecorator {
  readonly name: string;
  label(row: TreeDecoration): string | undefined;
  /** Called after successful init, read or save. */
  baseline?(document: DocumentView): void;
}
