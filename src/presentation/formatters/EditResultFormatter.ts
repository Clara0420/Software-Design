import type { EditResult } from '../../application/commands/EditResult.js';
import { formatPosition } from './shapeFormatting.js';

export class EditResultFormatter {
  format(result: EditResult): string {
    const { shape } = result;
    const label = `${shape.type}#${shape.id}`;
    if ('count' in result) {
      return result.action === 'grouped'
        ? `${label} created with ${result.count} children`
        : `${label} ${result.action}`;
    }
    if ('container' in result) {
      return `${label} ${result.action} ${this.parentLabel(result.container)}`;
    }
    if ('attribute' in result) {
      if (result.feedback !== undefined) return `${label} ${result.feedback}`;
      const value = typeof result.value === 'string' ? JSON.stringify(result.value) : String(result.value);
      return `${label} ${result.action}: ${result.attribute}=${value}`;
    }
    if ('factor' in result) return `${label} ${result.action}${result.action === 'scaled' ? ` by ${result.factor}` : ''}`;
    if ('dx' in result) {
      const { position } = shape.describe();
      const location = position ? `to ${formatPosition(position)}` : `by (${result.dx},${result.dy})`;
      return `${label} ${result.action} ${location}`;
    }

    const parent = shape.parent;
    const parentSuffix = result.action === 'created' && parent && 'id' in parent
      ? ` in ${this.parentLabel(parent)}`
      : result.action === 'restored' && parent
        ? ` into ${this.parentLabel(parent)}`
        : '';
    const parts = result.action === 'created' ? shape.describe().createdParts : undefined;
    const partsSuffix = parts?.length ? ` (${parts.map(part => `${part.type}#${part.id}`).join(' + ')})` : '';
    return `${label} ${result.action}${parentSuffix}${partsSuffix}`;
  }

  private parentLabel(parent: NonNullable<EditResult['shape']['parent']>): string {
    return 'id' in parent ? `${parent.svgTag}#${parent.id}` : 'svg';
  }
}
