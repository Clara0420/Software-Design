import type { Document } from '../../domain/Document.js';
import { viewDocument } from './DocumentView.js';
import { NamedRegistry } from './NamedRegistry.js';
import type { TreeDecorator } from './TreeDecorator.js';

export class TreeDecoratorRegistry {
  readonly named = new NamedRegistry<TreeDecorator>('decorators');

  constructor(private readonly report: (error: string) => void = () => {}) {}

  register(decorator: TreeDecorator): void { this.named.register(decorator.name, decorator); }

  baseline(document: Document): void {
    const decorators = this.named.values.filter(decorator => decorator.baseline);
    if (!decorators.length) return;
    const view = viewDocument(document);
    for (const decorator of decorators) {
      try {
        decorator.baseline?.(view);
      } catch {
        this.report(`error: tree decorator failed to update baseline: ${decorator.name}`);
      }
    }
  }
}
