import { EditorSession } from './application/EditorSession.js';
import { CommandDispatcher } from './presentation/cli/CommandDispatcher.js';
import { REPL } from './presentation/cli/REPL.js';
import { SvgFileRepository } from './infrastructure/SvgFileRepository.js';
import { SvgParser } from './infrastructure/svg/SvgParser.js';
import { createBuiltinShapeFactory } from './host/createBuiltinShapeFactory.js';

const factory = createBuiltinShapeFactory();
const session = new EditorSession(factory, new SvgFileRepository(new SvgParser(factory)));
const dispatcher = new CommandDispatcher(session);
await new REPL(dispatcher).run(process.stdin, process.stdout, Boolean(process.stdin.isTTY && process.stdout.isTTY));
