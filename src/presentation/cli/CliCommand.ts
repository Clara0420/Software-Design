import type { Token } from './CommandParser.js';

/** A terminal command. The command owns argument validation and its help lines. */
export interface CliCommand {
  readonly name: string;
  execute(args: readonly Token[]): string | undefined;
  help(): readonly string[];
}
