import type { Shape } from '../../domain/Shape.js';
import type { AttributeFeedback, AttributeHandler, AttributeValue } from '../extensions/AttributeHandler.js';
import { viewShape } from '../extensions/DocumentView.js';
import type { Command } from './Command.js';
import type { EditResult } from './EditResult.js';

export class SetPluginAttributeCommand implements Command<EditResult> {
  #before: readonly (() => void)[] = [];
  #after: readonly (() => void)[] = [];
  #feedback: AttributeFeedback | undefined;
  #applied = false;
  #recorded = false;

  constructor(
    private readonly target: Shape,
    private readonly handler: AttributeHandler,
    private readonly input: AttributeValue,
    private readonly findShape: (id: string) => Shape,
  ) {}

  execute(): EditResult {
    if (this.#applied) throw new Error('command already executed');
    if (!this.#recorded) this.apply();
    else for (const restore of this.#after) restore();
    this.#applied = true;
    return this.result('updated', this.input, this.#feedback?.applied);
  }

  undo(): EditResult {
    if (!this.#applied) throw new Error('command has not been executed');
    for (const restore of this.#before) restore();
    this.#applied = false;
    return this.result('updated back', undefined, this.#feedback?.restored);
  }

  private apply(): void {
    const snapshots = new Map<Shape, () => void>();
    let open = true;
    const find = (id: string) => {
      if (!open) throw new Error('attribute transaction is closed');
      return this.findShape(id);
    };
    try {
      const feedback = this.handler.apply(viewShape(this.target), this.input, Object.freeze({
        find: (id: string) => viewShape(find(id)),
        value: (id: string, attr: string) => find(id).attributeValue(attr),
        set: (id: string, attr: string, value: AttributeValue) => {
          const shape = find(id);
          if (!snapshots.has(shape)) snapshots.set(shape, shape.saveState());
          shape.set(attr, value);
        },
      }));
      if (feedback !== undefined && (typeof feedback !== 'object' || feedback === null || 'then' in feedback)) {
        throw new Error('attribute handlers must return synchronous feedback');
      }
      const { applied, restored } = feedback ?? {};
      if ([applied, restored].some(value => value !== undefined && (typeof value !== 'string' || /[\r\n]/.test(value)))) {
        throw new Error('invalid attribute feedback');
      }
      this.#after = Array.from(snapshots.keys(), shape => shape.saveState());
      this.#before = Array.from(snapshots.values()).reverse();
      this.#feedback = { ...(applied === undefined ? {} : { applied }), ...(restored === undefined ? {} : { restored }) };
      this.#recorded = true;
    } catch (error) {
      for (const restore of Array.from(snapshots.values()).reverse()) restore();
      throw error;
    } finally {
      open = false;
    }
  }

  private result(action: 'updated' | 'updated back', value: AttributeValue | undefined, feedback: string | undefined): EditResult {
    return { action, shape: this.target, attribute: this.handler.attributeName, value,
      ...(feedback === undefined ? {} : { feedback }) };
  }
}
