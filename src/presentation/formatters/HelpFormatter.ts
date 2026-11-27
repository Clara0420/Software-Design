export class HelpFormatter {
  format(shapeUsages: readonly string[]): string {
    return [
      'Commands:',
      '  init [w] [h]',
      '  read <file.svg>',
      '  save [file.svg]',
      '  canvas [w] [h]',
      ...shapeUsages.map(usage => `  ${usage}`),
      '  tree [id]',
      '  show <id>',
      '  move <id> <dx> <dy>',
      '  set <id> <attr> <value>',
      '  scale <id> <factor>',
      '  group <newGid> <id1> [id2 ...]',
      '  ungroup <gid>',
      '  addto <gid> <id>',
      '  delete <id>',
      '  front <id>',
      '  back <id>',
      '  undo',
      '  redo',
      '  help',
    ].join('\n');
  }
}
