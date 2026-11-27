import type { TreeDecoration, TreeDecorator } from 'svg-cli-editor/plugin-api';

export class BoxTreeLabel implements TreeDecorator {
  readonly name = 'box-type-label';

  label(row: TreeDecoration): string | undefined {
    return row.node?.type === 'box' ? '(box)' : undefined;
  }
}
