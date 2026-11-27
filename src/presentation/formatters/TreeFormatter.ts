import type { Document } from '../../domain/Document.js';
import type { Shape } from '../../domain/Shape.js';
import { formatFields, formatPosition } from './shapeFormatting.js';

interface TreeEntry { readonly label: string; readonly details: string; }

export class TreeFormatter {
  document(document: Document): string {
    return [`svg (${document.width}x${document.height})`, ...this.branches(document.children, '')].join('\n');
  }

  shape(shape: Shape): string {
    const entry = this.describe(shape);
    return [`${entry.label}${entry.details.length === 0 ? '' : `  ${entry.details}`}`, ...this.branches(shape.children, '')].join('\n');
  }

  private describe(shape: Shape): TreeEntry {
    const { position, fields, treeFields, treeUsesPosition, text } = shape.describe();
    const geometry = treeUsesPosition && position ? formatPosition(position) : formatFields(treeFields ?? fields);
    const details = [
      geometry,
      text === undefined ? '' : JSON.stringify(text),
      shape.fill === undefined ? '' : `fill=${shape.fill}`,
      shape.stroke === undefined ? '' : `stroke=${shape.stroke}`,
      shape.strokeWidth === undefined ? '' : `stroke-width=${shape.strokeWidth}`,
    ].filter(Boolean).join(' ');
    return { label: `${shape.svgTag}#${shape.id}`, details };
  }

  private branches(children: readonly Shape[], prefix: string): string[] {
    return children.flatMap((child, index) => {
      const last = index === children.length - 1;
      return [
        this.formatLine(prefix, last ? '└── ' : '├── ', this.describe(child)),
        ...this.branches(child.children, prefix + (last ? '    ' : '│   ')),
      ];
    });
  }

  private formatLine(prefix: string, connector: string, entry: TreeEntry): string {
    const head = `${prefix}${connector}${entry.label}`;
    if (entry.details.length === 0) return head;
    return `${head}${' '.repeat(Math.max(1, 19 - head.length))}${entry.details}`;
  }
}
