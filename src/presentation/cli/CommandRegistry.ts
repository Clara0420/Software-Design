import { NamedRegistry } from '../../application/extensions/NamedRegistry.js';
import type { CliCommand } from './CliCommand.js';

export class CommandRegistry {
  readonly named = new NamedRegistry<CliCommand>('commands');

  register(command: CliCommand): void { this.named.register(command.name, command); }
  get(name: string): CliCommand | undefined { return this.named.get(name); }

  helpLines(): readonly string[] {
    return this.named.values.flatMap(command => command.help());
  }
}
