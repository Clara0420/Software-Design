import assert from 'node:assert/strict';
import { Range, Uri, WorkspaceEdit, commands, extensions, workspace, type DocumentSymbol, type TextDocument } from 'vscode';

async function symbolsOf(document: TextDocument): Promise<DocumentSymbol[]> {
  return await commands.executeCommand<DocumentSymbol[]>('vscode.executeDocumentSymbolProvider', document.uri) ?? [];
}

async function replaceText(document: TextDocument, text: string): Promise<void> {
  const edit = new WorkspaceEdit();
  edit.replace(document.uri, new Range(document.positionAt(0), document.positionAt(document.getText().length)), text);
  assert.ok(await workspace.applyEdit(edit), 'the unsaved edit must reach the document');
}

export async function run(): Promise<void> {
  const extension = extensions.getExtension('svgframe.svg-file-tools');
  assert.ok(extension);
  await extension.activate();

  const root = workspace.workspaceFolders?.[0]?.uri;
  assert.ok(root);
  const uri = Uri.joinPath(root, 'example.svg');
  const document = await workspace.openTextDocument(uri);
  const original = document.getText();
  const originalFile = await workspace.fs.readFile(uri);

  const roots = await symbolsOf(document);
  assert.deepEqual(roots.map(symbol => symbol.name), ['svg'], 'native Outline must receive the SVG root');
  const svg = roots[0]!;
  assert.deepEqual(svg.children.map(symbol => symbol.name), ['g#flow']);
  const flow = svg.children[0]!;
  assert.deepEqual(flow.children.map(symbol => symbol.name), ['g#node', 'path#edge']);
  const node = flow.children[0]!;
  assert.deepEqual(node.children.map(symbol => symbol.name), ['rect#start', 'text']);
  const rect = node.children[0]!;
  assert.equal(rect.selectionRange.start.line, 3);
  assert.equal(document.getText(rect.selectionRange), 'rect');
  assert.equal(document.getText(rect.range), '<rect id="start" x="12" y="12" width="108" height="40" fill="#4a90d9"/>');
  assert.ok(svg.range.contains(rect.range));

  try {
    await replaceText(document, original.replace('id="start"', 'id="updated"'));
    assert.ok(document.isDirty);
    const updated = (await symbolsOf(document))[0]?.children[0]?.children[0]?.children[0];
    assert.equal(updated?.name, 'rect#updated');

    await replaceText(document, '<svg><g></svg>');
    assert.deepEqual(await symbolsOf(document), []);
    await replaceText(document, '<svg><g><rect id="incomplete');
    assert.deepEqual(await symbolsOf(document), []);
    await replaceText(document, '<note><rect/></note>');
    assert.deepEqual(await symbolsOf(document), []);

    const recovered = '<?xml version="1.0"?>\r\n'
      + '<s:svg xmlns:s="http://www.w3.org/2000/svg">\r\n'
      + '  <!-- <ignored/> --><s:g id="&#x1F4A1;"><s:path\r\n'
      + '     id="a&amp;b" data-note=">"/><s:text>💡<![CDATA[<fake/>]]></s:text></s:g>\r\n'
      + '</s:svg>';
    await replaceText(document, recovered);
    const restored = (await symbolsOf(document))[0];
    assert.equal(restored?.name, 's:svg');
    assert.equal(restored?.children[0]?.name, 's:g#💡');
    assert.deepEqual(restored?.children[0]?.children.map(child => child.name), ['s:path#a&b', 's:text']);
    const path = restored?.children[0]?.children[0];
    assert.ok(path);
    assert.equal(document.getText(path.selectionRange), 's:path');
    assert.match(document.getText(path.range), /^<s:path\r?\n\s+id="a&amp;b" data-note=">"\/>$/);
    assert.deepEqual(await workspace.fs.readFile(uri), originalFile, 'editing the buffer must leave the file untouched');
  } finally {
    await replaceText(document, original);
  }
  const plain = await workspace.openTextDocument(Uri.joinPath(root, 'plain.txt'));
  assert.deepEqual(await symbolsOf(plain), []);
  console.log('[svg-file-tools] Native Outline symbols, source ranges, edits and recovery passed');
}
