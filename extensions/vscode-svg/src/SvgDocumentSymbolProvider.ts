import { DocumentSymbol, Range, SymbolKind, type CancellationToken, type DocumentSymbolProvider, type TextDocument } from 'vscode';
import { SvgOutlineParser, type SvgOutlineNode } from './SvgOutlineParser.js';

export class SvgDocumentSymbolProvider implements DocumentSymbolProvider {
  readonly #parser = new SvgOutlineParser();

  provideDocumentSymbols(document: TextDocument, token: CancellationToken): DocumentSymbol[] {
    if (token.isCancellationRequested) return [];
    return this.#parser.parse(document.getText()).map(node => this.toSymbol(document, node));
  }

  private toSymbol(document: TextDocument, node: SvgOutlineNode): DocumentSymbol {
    const range = new Range(document.positionAt(node.start), document.positionAt(node.end));
    const selectionRange = new Range(document.positionAt(node.nameStart), document.positionAt(node.nameEnd));
    const kind = node.children.length === 0 ? SymbolKind.Object : SymbolKind.Namespace;
    const symbol = new DocumentSymbol(node.label, '', kind, range, selectionRange);
    symbol.children = node.children.map(child => this.toSymbol(document, child));
    return symbol;
  }
}
