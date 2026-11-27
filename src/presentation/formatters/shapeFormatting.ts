import type { ShapeFields, ShapePosition } from '../../domain/ShapeDescription.js';

export function formatFields(fields: ShapeFields | undefined): string {
  return Object.entries(fields ?? {}).map(([name, value]) => `${name}=${value}`).join(' ');
}

export function formatPosition([start, end]: ShapePosition): string {
  const position = `(${start[0]},${start[1]})`;
  return end ? `${position} -> (${end[0]},${end[1]})` : position;
}
