import { ContainerShape, type ShapeDescription } from '../../plugin-api.js';

export class Group extends ContainerShape {
  constructor(id: string) { super(id); }

  override get type(): string { return 'g'; }
  override describe(): ShapeDescription { return {}; }
}
