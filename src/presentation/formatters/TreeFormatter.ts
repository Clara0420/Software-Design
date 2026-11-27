import { viewDocument, type DocumentView, type ShapeView } from '../../application/extensions/DocumentView.js';
import type { TreeDecoratorRegistry } from '../../application/extensions/TreeDecoratorRegistry.js';
import type { Document } from '../../domain/Document.js';
import type { Shape } from '../../domain/Shape.js';
import { formatFields, formatPosition } from './shapeFormatting.js';

interface TreeEntry { readonly label: string; readonly details: string; }

interface DecorationPass {
  readonly document: DocumentView;
  readonly nodes: ReadonlyMap<string, ShapeView>;
}

export class TreeFormatter {
  constructor(private readonly decorators?: TreeDecoratorRegistry) {}

  document(document: Document): string {
    const pass = this.decorationPass(document);
    const title = this.decorate(`svg (${document.width}x${document.height})`, pass);
    return [title, ...this.branches(document.children, '', pass)].join('\n');
  }

  shape(shape: Shape, document: Document): string {
    const pass = this.decorationPass(document);
    const entry = this.describe(shape);
    const line = `${entry.label}${entry.details.length === 0 ? '' : `  ${entry.details}`}`;
    return [this.decorate(line, pass, shape.id), ...this.branches(shape.children, '', pass)].join('\n');
  }

  private decorationPass(document: Document): DecorationPass | undefined {
    if (!this.decorators?.named.size) return undefined;
    const view = viewDocument(document);
    const nodes = new Map<string, ShapeView>();
    const visit = (children: readonly ShapeView[]): void => {
      for (const child of children) {
        nodes.set(child.id, child);
        visit(child.children);
      }
    };
    visit(view.children);
    return { document: view, nodes };
  }

  private decorate(line: string, pass: DecorationPass | undefined, id?: string): string {
    if (!pass) return line;
    const row = Object.freeze({ document: pass.document, node: id === undefined ? undefined : pass.nodes.get(id) });
    const labels = this.decorators!.named.values.map(decorator => {
      const label = decorator.label(row);
      if (label !== undefined && (typeof label !== 'string' || /[\r\n]/.test(label))) {
        throw new Error(`invalid tree label: ${decorator.name}`);
      }
      return label;
    }).filter(Boolean);
    return labels.length ? `${line} ${labels.join(' ')}` : line;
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

  private branches(children: readonly Shape[], prefix: string, pass: DecorationPass | undefined): string[] {
    return children.flatMap((child, index) => {
      const last = index === children.length - 1;
      return [
        this.decorate(this.formatLine(prefix, last ? '└── ' : '├── ', this.describe(child)), pass, child.id),
        ...this.branches(child.children, prefix + (last ? '    ' : '│   '), pass),
      ];
    });
  }

  private formatLine(prefix: string, connector: string, entry: TreeEntry): string {
    const head = `${prefix}${connector}${entry.label}`;
    if (entry.details.length === 0) return head;
    return `${head}${' '.repeat(Math.max(1, 19 - head.length))}${entry.details}`;
  }
}
