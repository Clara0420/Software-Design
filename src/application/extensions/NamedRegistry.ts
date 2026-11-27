/** Ordered registration shared by the simple name-based extension points. */
export class NamedRegistry<T> {
  #entries = new Map<string, T>();

  constructor(private readonly category: string) {}

  register(name: string, value: T): void {
    if (this.#entries.has(name)) throw new Error(`duplicate registration: ${this.category}/${name}`);
    this.#entries.set(name, value);
  }

  get(name: string): T | undefined { return this.#entries.get(name); }
  get entries(): ReadonlyMap<string, T> { return new Map(this.#entries); }
  get values(): readonly T[] { return Array.from(this.#entries.values()); }
  get size(): number { return this.#entries.size; }

  copyFrom(source: NamedRegistry<T>): void { this.#entries = new Map(source.#entries); }
}
