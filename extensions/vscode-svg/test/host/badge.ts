import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { CancellationTokenSource, Uri, extensions, workspace } from 'vscode';
import { SvgFileDecorationProvider } from '../../src/SvgFileDecorationProvider.js';

export async function run(): Promise<void> {
  const extension = extensions.getExtension('svgframe.svg-file-tools');
  assert.ok(extension, 'extension must be discoverable');
  for (let attempt = 0; !extension.isActive && attempt < 50; attempt += 1) {
    await delay(100);
  }
  assert.ok(extension.isActive, 'extension must activate even before an SVG editor is open');

  const root = workspace.workspaceFolders?.[0]?.uri;
  assert.ok(root);
  const svg = Uri.joinPath(root, 'example.svg');
  const plain = Uri.joinPath(root, 'plain.txt');
  const directory = Uri.joinPath(root, 'folder.svg');
  const missing = Uri.joinPath(root, 'missing.svg');
  const original = await workspace.fs.readFile(svg);
  const provider = new SvgFileDecorationProvider();
  const tokenSource = new CancellationTokenSource();
  try {
    const badge = await provider.provideFileDecoration(svg, tokenSource.token);
    assert.equal(badge?.badge, '[]');
    assert.equal(badge?.propagate, false);
    assert.equal(await provider.provideFileDecoration(plain, tokenSource.token), undefined);
    assert.equal(await provider.provideFileDecoration(directory, tokenSource.token), undefined);
    assert.equal(await provider.provideFileDecoration(missing, tokenSource.token), undefined);
    tokenSource.cancel();
    assert.equal(await provider.provideFileDecoration(svg, tokenSource.token), undefined);
    assert.deepEqual(await workspace.fs.readFile(svg), original);
  } finally {
    tokenSource.dispose();
  }
  console.log('[svg-file-tools] Explorer decoration provider passed');
}
