import type { Document } from '../../domain/Document.js';
import type { Shape } from '../../domain/Shape.js';

export class SvgSerializer {
  serialize(document: Document): string {
    const children = document.children.map(shape => this.element(shape, 1)).join('\n');
    const body = children.length ? `\n${children}\n` : '\n';
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${document.width}" height="${document.height}" viewBox="0 0 ${document.width} ${document.height}">${body}</svg>\n`;
  }

  private element(shape: Shape, depth: number): string {
    const { fields, text } = shape.describe();
    const tag = shape.svgTag;
    const attributes = this.common(shape)
      + (shape.svgKind === undefined ? '' : this.attribute('data-kind', shape.svgKind))
      + Object.entries(fields ?? {}).map(([name, value]) => this.attribute(name, value)).join('');
    const indent = '  '.repeat(depth);
    const start = `${indent}<${tag}${attributes}`;
    const children = shape.children;
    if (children.length) {
      const body = children.map(child => this.element(child, depth + 1)).join('\n');
      return `${start}>\n${body}\n${indent}</${tag}>`;
    }
    if (text !== undefined) return `${start}>${this.escapeText(text)}</${tag}>`;
    return `${start}/>`;
  }

  private common(shape: Shape): string {
    return this.attribute('id', shape.id)
      + (shape.fill === undefined ? '' : this.attribute('fill', shape.fill))
      + (shape.stroke === undefined ? '' : this.attribute('stroke', shape.stroke))
      + (shape.strokeWidth === undefined ? '' : this.attribute('stroke-width', shape.strokeWidth));
  }

  private attribute(name: string, value: string | number): string {
    return ` ${name}="${this.escapeAttribute(String(value))}"`;
  }

  private escapeAttribute(value: string): string {
    return this.escapeText(value).replace(/"/g, '&quot;');
  }

  private escapeText(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}
