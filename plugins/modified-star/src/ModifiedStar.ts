import type { DocumentView, ShapeView, TreeDecoration, TreeDecorator } from '@svgframe/plugin-api';

interface SavedNode {
  readonly parentId: string | undefined;
  readonly shape: ShapeView;
}

interface Baseline {
  readonly document: DocumentView;
  readonly byId: ReadonlyMap<string, SavedNode>;
}

interface Changes {
  readonly canvas: boolean;
  readonly nodes: ReadonlySet<string>;
}

function sameChildren(a: readonly ShapeView[], b: readonly ShapeView[]): boolean {
  return a.length === b.length && a.every((child, index) => child.id === b[index]?.id);
}

function sameContent(a: ShapeView, b: ShapeView): boolean {
  return a.type === b.type && a.isContainer === b.isContainer && a.text === b.text
    && a.fill === b.fill && a.stroke === b.stroke && a.strokeWidth === b.strokeWidth
    && Object.keys(a.fields).length === Object.keys(b.fields).length
    && Object.entries(a.fields).every(([key, value]) => Object.hasOwn(b.fields, key) && b.fields[key] === value);
}

export class ModifiedStar implements TreeDecorator {
  readonly name = 'modified-star';
  #baseline: Baseline | undefined;
  #last: { readonly document: DocumentView; readonly changes: Changes } | undefined;

  baseline(document: DocumentView): void {
    const byId = new Map<string, SavedNode>();
    const visit = (nodes: readonly ShapeView[], parentId?: string): void => {
      for (const shape of nodes) {
        byId.set(shape.id, { parentId, shape });
        visit(shape.children, shape.id);
      }
    };
    visit(document.children);
    this.#baseline = { document, byId };
    this.#last = undefined;
  }

  label({ document, node }: TreeDecoration): string | undefined {
    // One immutable view is shared by all rows in the current tree render.
    if (this.#last?.document !== document) {
      this.#last = { document, changes: this.compare(document) };
    }
    const { changes } = this.#last;
    return (node ? changes.nodes.has(node.id) : changes.canvas) ? '*' : undefined;
  }

  private compare(document: DocumentView): Changes {
    const baseline = this.#baseline;
    const dirty = new Set<string>();
    const visit = (shape: ShapeView, parentId?: string): boolean => {
      const old = baseline?.byId.get(shape.id);
      let changed = !old || old.parentId !== parentId
        || !sameContent(shape, old.shape) || !sameChildren(shape.children, old.shape.children);
      for (const child of shape.children) {
        if (visit(child, shape.id)) changed = true;
      }
      if (changed) dirty.add(shape.id);
      return changed;
    };
    const original = baseline?.document;
    const rootChanged = !original || original.width !== document.width || original.height !== document.height
      || !sameChildren(document.children, original.children);
    for (const shape of document.children) visit(shape);
    return { canvas: rootChanged || dirty.size > 0, nodes: dirty };
  }
}
