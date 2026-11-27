import type { Plugin } from '@svgframe/plugin-api';
import { StatsCommand } from './StatsCommand.js';

const plugin: Plugin = {
  activate(context) {
    context.registerCommand(new StatsCommand(() => context.getDocument()));
  },
};

export default plugin;
