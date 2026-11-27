import type { CommandRegistry } from './CommandRegistry.js';
import { CommandParser } from './CommandParser.js';

export class CommandDispatcher {
  constructor(
    private readonly registry: CommandRegistry,
    private readonly parser = new CommandParser(),
  ) {}

  dispatch(line: string): string | undefined {
    const [name, ...args] = this.parser.tokenize(line);
    if (name === undefined) return undefined;
    const command = this.registry.get(name.value);
    if (!command) throw new Error(`unknown command: ${name.value}`);
    return command.execute(args);
  }
}
