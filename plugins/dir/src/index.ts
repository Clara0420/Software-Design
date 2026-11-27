import type { Plugin } from '@svgframe/plugin-api';
import { DirCommand } from './DirCommand.js';
import { NodeDirectoryReader } from './NodeDirectoryReader.js';

const plugin: Plugin = {
  activate(context) {
    context.registerCommand(new DirCommand(new NodeDirectoryReader(), () => process.cwd()));
  },
};

export default plugin;
