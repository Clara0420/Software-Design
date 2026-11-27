import { FileDecoration, FileType, workspace, type CancellationToken, type FileDecorationProvider, type Uri } from 'vscode';

export class SvgFileDecorationProvider implements FileDecorationProvider {
  async provideFileDecoration(uri: Uri, token: CancellationToken): Promise<FileDecoration | undefined> {
    if (token.isCancellationRequested || !uri.path.toLowerCase().endsWith('.svg')) return undefined;

    let type: FileType;
    try {
      ({ type } = await workspace.fs.stat(uri));
    } catch {
      // Explorer may ask about a resource that was removed before stat completed.
      return undefined;
    }
    if (token.isCancellationRequested || (type & FileType.File) === 0) return undefined;

    const decoration = new FileDecoration('[]', 'SVG file');
    decoration.propagate = false;
    return decoration;
  }
}
