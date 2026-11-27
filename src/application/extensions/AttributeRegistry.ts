import type { AttributeHandler } from './AttributeHandler.js';
import { NamedRegistry } from './NamedRegistry.js';

export class AttributeRegistry {
  readonly named = new NamedRegistry<AttributeHandler>('attributes');
  #byTarget = new Map<string, AttributeHandler>();

  register(handler: AttributeHandler): void {
    const key = JSON.stringify([handler.shapeType, handler.attributeName]);
    if (this.#byTarget.has(key)) throw new Error(`duplicate registration: attributes/${handler.name}`);
    this.named.register(handler.name, handler);
    this.#byTarget.set(key, handler);
  }

  get(shapeType: string, attributeName: string): AttributeHandler | undefined {
    return this.#byTarget.get(JSON.stringify([shapeType, attributeName]));
  }

  copyFrom(source: AttributeRegistry): void {
    this.named.copyFrom(source.named);
    this.#byTarget = new Map(source.#byTarget);
  }
}
