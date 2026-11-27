export type ShapeFields = Readonly<Record<string, number | string>>;
export type ShapePoint = readonly [number, number];
export type ShapePosition = readonly [ShapePoint, ShapePoint?];

/** Read-only geometry and display metadata. The renderers still own output syntax and escaping. */
export interface ShapeDescription {
  readonly fields?: ShapeFields;
  readonly position?: ShapePosition;
  readonly text?: string;
  readonly treeFields?: ShapeFields;
  readonly treeUsesPosition?: boolean;
  readonly createdParts?: readonly { readonly type: string; readonly id: string }[];
}
