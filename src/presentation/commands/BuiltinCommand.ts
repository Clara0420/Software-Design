import type { CliCommand } from '../cli/CliCommand.js';
import type { Token } from '../cli/CommandParser.js';

export class BuiltinCommand implements CliCommand {
  constructor(
    readonly name: string,
    private readonly usage: string | (() => readonly string[]),
    private readonly run: (args: readonly Token[]) => string,
  ) {}

  execute(args: readonly Token[]): string { return this.run(args); }

  help(): readonly string[] {
    return typeof this.usage === 'string' ? [this.usage] : this.usage();
  }
}
