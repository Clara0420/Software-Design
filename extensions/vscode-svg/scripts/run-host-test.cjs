const { spawnSync } = require('node:child_process');
const { cpSync, mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

const executable = process.env.VSCODE_EXECUTABLE || (
  process.platform === 'darwin' ? '/Applications/Visual Studio Code.app/Contents/MacOS/Code' : ''
);
const suite = process.argv[2];
if (!executable || !suite || !/^[a-z]+$/.test(suite)) {
  console.error('Set VSCODE_EXECUTABLE to the VS Code desktop binary and pass a test suite name.');
  process.exitCode = 1;
} else {
  const extension = resolve(__dirname, '..');
  const sandbox = mkdtempSync(join(tmpdir(), 'svg-vscode-test-'));
  const workspace = join(sandbox, 'workspace');
  try {
    cpSync(join(extension, 'example'), workspace, { recursive: true });
    const result = spawnSync(executable, [
      '--user-data-dir', join(sandbox, 'profile'),
      '--extensions-dir', join(sandbox, 'extensions'),
      '--disable-extensions', '--skip-welcome', '--skip-release-notes',
      `--extensionDevelopmentPath=${extension}`,
      `--extensionTestsPath=${join(extension, 'dist', 'test', 'host', `${suite}.js`)}`,
      workspace,
    ], { encoding: 'utf8', timeout: 45_000 });
    if (result.status !== 0 || result.error) {
      console.error(result.error ?? `VS Code exited with status ${result.status}`);
      process.stderr.write(result.stderr ?? '');
      process.stdout.write(result.stdout ?? '');
      process.exitCode = 1;
    } else {
      const messages = (result.stdout ?? '').split('\n').filter(line => line.includes('[svg-file-tools]'));
      if (messages.length === 0) {
        console.error('VS Code did not report a completed extension host suite.');
        process.exitCode = 1;
      } else {
        console.log(messages.join('\n'));
      }
    }
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}
