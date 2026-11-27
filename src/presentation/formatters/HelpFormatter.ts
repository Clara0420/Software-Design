export class HelpFormatter {
  format(usages: readonly string[]): string {
    return ['Commands:', ...usages.map(usage => `  ${usage}`)].join('\n');
  }
}
