import type { Document } from './Document.js';
import type { ContainerShape } from './ContainerShape.js';
import type { Shape } from './Shape.js';

/** Internal shared containment rules for containers and documents. */
export class ShapeCollection {
  static readonly #parents = new WeakMap<Shape | Document, ShapeCollection>();
  static readonly #collections = new WeakMap<ContainerShape | Document, ShapeCollection>();
  readonly #owner: ContainerShape | Document;
  #children: readonly Shape[] = Object.freeze([]);

  constructor(owner: ContainerShape | Document) {
    this.#owner = owner;
    ShapeCollection.#collections.set(owner, this);
  }

  /** Validate the projected forest before committing any parent or child change. */
  static replaceChildren(changes: ReadonlyMap<ContainerShape | Document, readonly Shape[]>): void {
    const proposed = new Map([...changes].map(([owner, children]) => [owner, Object.freeze([...children])]));
    const parents = new Map<Shape | Document, ContainerShape | Document | undefined>();
    for (const owner of proposed.keys()) {
      const collection = this.#collections.get(owner);
      if (!collection) throw new Error('not a container');
      for (const child of collection.#children) parents.set(child, undefined);
    }
    const assigned = new Set<Shape>();
    for (const [owner, children] of proposed) {
      for (const child of children) {
        const original = this.parentOf(child);
        if (assigned.has(child) || (original && !proposed.has(original))) {
          throw new Error('shape already has a parent');
        }
        assigned.add(child);
        parents.set(child, owner);
      }
    }
    const projectedParent = (node: Shape | Document) => {
      const original = this.#parents.get(node);
      return parents.has(node) ? parents.get(node) : original ? original.#owner : undefined;
    };
    const roots = new Set<Shape | Document>();
    for (const start of [...proposed.keys(), ...parents.keys()]) {
      let node: Shape | Document = start;
      const seen = new Set<Shape | Document>();
      while (true) {
        if (seen.has(node)) throw new Error('cannot create a containment cycle');
        seen.add(node);
        const parent = projectedParent(node);
        if (!parent) break;
        node = parent;
      }
      roots.add(node);
    }
    for (const root of roots) {
      const ids = new Set<string>();
      const visited = new Set<Shape | Document>();
      const visit = (node: Shape | Document): void => {
        if (visited.has(node)) throw new Error('cannot create a containment cycle');
        visited.add(node);
        if ('id' in node) {
          if (ids.has(node.id)) throw new Error(`id already exists: ${node.id}`);
          ids.add(node.id);
        }
        const collection = this.#collections.get(node as ContainerShape | Document);
        const owner = collection ? collection.#owner : undefined;
        const children = (owner && proposed.get(owner)) ?? node.children;
        if (owner && 'id' in owner) owner.validateChildren(children);
        for (const child of children) visit(child);
      };
      visit(root);
    }
    // All possible validation errors precede these writes.
    for (const owner of proposed.keys()) {
      for (const child of this.#collections.get(owner)!.#children) this.#parents.delete(child);
    }
    for (const [owner, children] of proposed) {
      const collection = this.#collections.get(owner)!;
      collection.#children = children;
      for (const child of children) this.#parents.set(child, collection);
    }
  }

  static parentOf(shape: Shape): ContainerShape | Document | undefined {
    const collection = this.#parents.get(shape);
    return collection ? collection.#owner : undefined;
  }

  get children(): readonly Shape[] { return this.#children; }

  add(shape: Shape): void {
    if (ShapeCollection.#parents.has(shape)) throw new Error('shape already has a parent');
    this.replace([...this.#children, shape]);
  }

  remove(shape: Shape): void {
    if (!this.#children.includes(shape)) throw new Error('shape is not a direct child');
    this.replace(this.#children.filter(child => child !== shape));
  }

  replace(children: readonly Shape[]): void {
    ShapeCollection.replaceChildren(new Map([[this.#owner, children]]));
  }

  findById(id: string): Shape | undefined {
    for (const shape of this.walk(this.#children)) {
      if (shape.id === id) return shape;
    }
    return undefined;
  }

  private *walk(shapes: readonly Shape[]): IterableIterator<Shape> {
    for (const shape of shapes) {
      yield shape;
      yield* this.walk(shape.children);
    }
  }
}
