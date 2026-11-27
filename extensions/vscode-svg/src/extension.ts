import { languages, window, type ExtensionContext } from 'vscode';
import { SvgDocumentSymbolProvider } from './SvgDocumentSymbolProvider.js';
import { SvgFileDecorationProvider } from './SvgFileDecorationProvider.js';

export function activate(context: ExtensionContext): void {
  context.subscriptions.push(
    window.registerFileDecorationProvider(new SvgFileDecorationProvider()),
    languages.registerDocumentSymbolProvider(
      { pattern: '**/*.[sS][vV][gG]' },
      new SvgDocumentSymbolProvider(),
    ),
  );
}
