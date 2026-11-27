import { AttributeRegistry } from './extensions/AttributeRegistry.js';
import { viewDocument, type DocumentView } from './extensions/DocumentView.js';
import type { TreeDecoratorRegistry } from './extensions/TreeDecoratorRegistry.js';
import { SetPluginAttributeCommand } from './commands/SetPluginAttributeCommand.js';
import { Document } from '../domain/Document.js';
import { ContainerShape } from '../domain/ContainerShape.js';
import type { Shape } from '../domain/Shape.js';
import type { ShapeFactory } from '../domain/ShapeFactory.js';
import type { ShapeParameters, ParameterSpec } from '../domain/ShapeProvider.js';
import { CreateCommand } from './commands/CreateCommand.js';
import { MoveCommand } from './commands/MoveCommand.js';
import { SetCommand } from './commands/SetCommand.js';
import { ScaleCommand } from './commands/ScaleCommand.js';
import { GroupCommand } from './commands/GroupCommand.js';
import { UngroupCommand } from './commands/UngroupCommand.js';
import { AddToCommand } from './commands/AddToCommand.js';
import { DeleteCommand } from './commands/DeleteCommand.js';
import { ReorderCommand } from './commands/ReorderCommand.js';
import type { EditResult } from './commands/EditResult.js';
import { CommandHistory } from './CommandHistory.js';
import type { DocumentRepository, LoadedDocument } from './ports/DocumentRepository.js';

export interface ReadResult extends LoadedDocument { readonly path: string; }
export interface SaveResult { readonly path: string; readonly elementCount: number; }

export class EditorSession {
  #document: Document | undefined;
  #path: string | undefined;
  readonly #history = new CommandHistory<EditResult>();

  constructor(
    private readonly factory: ShapeFactory,
    private readonly repository?: DocumentRepository,
    private readonly attributes = new AttributeRegistry(),
    private readonly decorators?: TreeDecoratorRegistry,
  ) {}

  get document(): Document {
    if (!this.#document) throw new Error("no document. use 'init' or 'read' first");
    return this.#document;
  }

  init(width = 800, height = 600): Document {
    const document = new Document(width, height);
    this.#document = document;
    this.#path = undefined;
    this.#history.resetAfterDocumentChange();
    this.decorators?.baseline(document);
    return document;
  }

  read(path: string): ReadResult {
    const loaded = this.requireRepository().read(path);
    this.#document = loaded.document;
    this.#path = path;
    this.#history.resetAfterDocumentChange();
    this.decorators?.baseline(loaded.document);
    return { ...loaded, path };
  }

  save(path?: string): SaveResult {
    const target = path ?? this.#path;
    if (target === undefined) throw new Error('no file path. use save <file.svg> first');
    const elementCount = this.requireRepository().write(target, this.document);
    this.#path = target;
    this.#history.resetAfterDocumentChange();
    this.decorators?.baseline(this.document);
    return { path: target, elementCount };
  }

  resizeCanvas(width: number, height: number): Document {
    const document = this.document;
    // Validate on a temporary document so failure leaves both canvas and history untouched.
    void new Document(width, height);
    document.resize(width, height);
    this.#history.resetAfterDocumentChange();
    return document;
  }

  documentView(): DocumentView { return viewDocument(this.document); }

  get shapeTypes(): readonly string[] { return this.factory.types; }

  parametersFor(type: string): readonly ParameterSpec[] { return this.factory.parametersFor(type); }

  create(type: string, id: string, geometry: ShapeParameters, containerId?: string): Shape {
    const document = this.document;
    let parent: Document | ContainerShape = document;
    if (containerId !== undefined) {
      const target = document.findById(containerId);
      if (!target) throw new Error(`no such container: ${containerId}`);
      if (!(target instanceof ContainerShape)) throw new Error(`not a container: ${containerId}`);
      parent = target;
    }
    const shape = this.factory.create(type, id, geometry);
    this.#history.execute(new CreateCommand(parent, shape));
    return shape;
  }

  move(id: string, dx: number, dy: number): EditResult {
    return this.#history.execute(new MoveCommand(this.findById(id), dx, dy));
  }

  undo(): EditResult {
    void this.document;
    return this.#history.undo();
  }

  attributeKind(id: string, attribute: string): 'number' | 'string' {
    const shape = this.findById(id);
    return this.attributes.get(shape.type, attribute)?.valueKind ?? shape.attributeKind(attribute);
  }

  set(id: string, attribute: string, value: number | string): EditResult {
    const shape = this.findById(id);
    const handler = this.attributes.get(shape.type, attribute);
    if (!handler) return this.#history.execute(new SetCommand(shape, attribute, value));
    if (typeof value !== handler.valueKind || (typeof value === 'number' && !Number.isFinite(value))) {
      throw new Error(`invalid attribute: ${attribute}`);
    }
    return this.#history.execute(new SetPluginAttributeCommand(shape, handler, value, id => this.findById(id)));
  }

  scale(id: string, factor: number): EditResult {
    return this.#history.execute(new ScaleCommand(this.findById(id), factor));
  }

  redo(): EditResult {
    void this.document;
    return this.#history.redo();
  }

  group(id: string, ids: readonly string[]): EditResult {
    const document = this.document;
    const shapes = ids.map(value => this.findById(value));
    return this.#history.execute(new GroupCommand(document, this.factory.createGroup(id), shapes));
  }

  ungroup(id: string): EditResult {
    return this.#history.execute(new UngroupCommand(this.document, this.findContainer(id)));
  }

  addTo(groupId: string, id: string): EditResult {
    return this.#history.execute(new AddToCommand(this.document, this.findContainer(groupId), this.findById(id)));
  }

  delete(id: string): EditResult {
    return this.#history.execute(new DeleteCommand(this.document, this.findById(id)));
  }

  front(id: string): EditResult {
    return this.#history.execute(new ReorderCommand(this.document, this.findById(id), 'front'));
  }

  back(id: string): EditResult {
    return this.#history.execute(new ReorderCommand(this.document, this.findById(id), 'back'));
  }

  private findContainer(id: string): ContainerShape {
    const shape = this.findById(id);
    if (!(shape instanceof ContainerShape)) throw new Error(`not a container: ${id}`);
    return shape;
  }

  findById(id: string): Shape {
    const shape = this.document.findById(id);
    if (!shape) throw new Error(`no such shape: ${id}`);
    return shape;
  }

  private requireRepository(): DocumentRepository {
    if (!this.repository) throw new Error('document repository is not configured');
    return this.repository;
  }
}
