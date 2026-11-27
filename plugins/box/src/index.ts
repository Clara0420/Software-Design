import type { Plugin } from 'svg-cli-editor/plugin-api';
import { BoxAttributeHandler } from './BoxAttributeHandler.js';
import { BoxProvider } from './BoxProvider.js';
import { BoxTreeLabel } from './BoxTreeLabel.js';

const plugin: Plugin = {
  activate(context) {
    context.registerShape(new BoxProvider());
    context.registerAttributeHandler(new BoxAttributeHandler('fill'));
    context.registerAttributeHandler(new BoxAttributeHandler('label'));
    context.registerTreeDecorator(new BoxTreeLabel());
  },
};

export default plugin;
