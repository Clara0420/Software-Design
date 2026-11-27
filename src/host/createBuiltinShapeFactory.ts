import { ShapeFactory } from '../domain/ShapeFactory.js';
import { builtinShapeProviders } from '../plugins/builtin-shapes/providers.js';

export function createBuiltinShapeFactory(): ShapeFactory {
  const factory = new ShapeFactory('g');
  for (const provider of builtinShapeProviders()) factory.register(provider);
  return factory;
}
