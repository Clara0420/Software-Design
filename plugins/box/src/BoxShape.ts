import { ContainerShape, type Shape, type ShapeDescription } from 'svg-cli-editor/plugin-api';

export function boxParts(id: string) {
  return { rectangle: `${id}-rect`, label: `${id}-label` };
}

export class BoxShape extends ContainerShape {
  override get type(): string { return 'box'; }
  override get svgTag(): string { return 'g'; }
  override get svgKind(): string { return 'box'; }
  override get canUngroup(): boolean { return false; }

  constructor(id: string) { super(id); }

  override validateChildren(children: readonly Shape[]): void {
    const { rectangle, label } = boxParts(this.id);
    if (!children.some(node => node.id === rectangle && node.type === 'rect')
      || !children.some(node => node.id === label && node.type === 'text')) {
      throw new Error(`box ${this.id} requires rect#${rectangle} and text#${label}`);
    }
  }

  override describe(): ShapeDescription {
    const { rectangle, label } = boxParts(this.id);
    return { createdParts: [
      { type: 'g', id: this.id }, { type: 'rect', id: rectangle }, { type: 'text', id: label },
    ] };
  }
}
