import { SaxesParser } from 'saxes';

export interface SvgOutlineNode {
  readonly label: string;
  readonly start: number;
  readonly end: number;
  readonly nameStart: number;
  readonly nameEnd: number;
  readonly children: readonly SvgOutlineNode[];
}

interface OpenElement extends Omit<SvgOutlineNode, 'end' | 'children'> {
  readonly localName: string;
  readonly children: SvgOutlineNode[];
}

export class SvgOutlineParser {
  parse(source: string): readonly SvgOutlineNode[] {
    const parser = new SaxesParser({ xmlns: true });
    const openElements: OpenElement[] = [];
    const roots: SvgOutlineNode[] = [];
    let openingOffset = 0;

    parser.on('opentagstart', () => {
      // The parser has consumed the name now. The nearest preceding '<' starts this tag.
      openingOffset = source.lastIndexOf('<', parser.position - 1);
    });

    parser.on('opentag', (tag) => {
      const id = tag.attributes.id?.value;
      const nameStart = openingOffset + 1;
      openElements.push({
        label: id ? `${tag.name}#${id}` : tag.name,
        localName: tag.local,
        start: openingOffset,
        nameStart,
        nameEnd: nameStart + tag.name.length,
        children: [],
      });
    });

    parser.on('closetag', () => {
      const element = openElements.pop()!;
      const { localName, ...node } = element;
      const closed = { ...node, end: parser.position };
      const parent = openElements.at(-1);
      if (parent) parent.children.push(closed);
      else if (localName === 'svg') roots.push(closed);
    });

    try {
      parser.write(source).close();
      return roots;
    } catch {
      // Invalid XML is normal while editing. Drop the entire partial outline.
      return [];
    }
  }
}
