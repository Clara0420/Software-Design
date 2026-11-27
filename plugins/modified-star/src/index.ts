import type { Plugin } from '@svgframe/plugin-api';
import { ModifiedStar } from './ModifiedStar.js';

const plugin: Plugin = {
  activate(context) { context.registerTreeDecorator(new ModifiedStar()); },
};

export default plugin;
