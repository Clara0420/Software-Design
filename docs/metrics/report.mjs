import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { API } from 'typescript/unstable/sync';
import { SyntaxKind as K, isFunctionLikeDeclaration } from 'typescript/unstable/ast';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
function category(path) {
  if (path.startsWith('extensions/vscode-svg/src/')) return 'VSCode';
  if (path.startsWith('src/plugins/') || path.startsWith('plugins/') || path.startsWith('src/presentation/commands/')) return '插件';
  if (path === 'src/main.ts' || path.startsWith('src/host/')) return '装配处';
  return path.startsWith('src/') ? '内核' : undefined;
}
function responsibility(path) {
  if (path.startsWith('extensions/')) return 'VSCode 提供者与解析';
  if (path === 'src/main.ts' || path.startsWith('src/host/')) return '启动装配与加载';
  if (category(path) === '插件') return '扩展实现';
  if (path.startsWith('src/domain/')) return '领域模型与图形契约';
  if (path.startsWith('src/application/')) return '应用操作、历史与扩展契约';
  if (path.startsWith('src/infrastructure/')) return 'SVG 读写';
  if (path.startsWith('src/presentation/')) return 'CLI 交互、注册与格式化';
  return '公共扩展接口';
}
const decisions = new Set([
  K.IfStatement, K.ForStatement, K.ForInStatement, K.ForOfStatement, K.WhileStatement, K.DoStatement,
  K.CaseClause, K.CatchClause, K.ConditionalExpression,
]);
const logical = new Set([K.AmpersandAmpersandToken, K.BarBarToken, K.QuestionQuestionToken]);
function complexity(root) {
  let value = 0;
  function visit(node) {
    if (isFunctionLikeDeclaration(node) && node.body) value++;
    if (decisions.has(node.kind) ||
      (node.kind === K.BinaryExpression && logical.has(node.operatorToken.kind))) value++;
    node.forEachChild(visit);
  }
  visit(root);
  return value;
}
function measure(ref) {
  const revision = git('rev-parse', '--verify', ref + '^{commit}').trim();
  const paths = git('ls-tree', '-r', '--name-only', '-z', revision).split('\0')
    .filter(path => /\.[cm]?ts$/.test(path) && !path.endsWith('.d.ts') && category(path)
      && !/(^|\/)(tests?|dist|node_modules)\//.test(path));
  const directory = mkdtempSync(join(tmpdir(), 'svg-metrics-'));
  const api = new API({ cwd: directory });
  try {
    const files = paths.map(path => {
      const target = join(directory, path);
      const source = git('show', revision + ':' + path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, source);
      return { path, target, lines: source.length ? source.replace(/\n$/, '').split('\n').length : 0 };
    });
    const config = join(directory, 'tsconfig.json');
    writeFileSync(config, JSON.stringify({ compilerOptions: { noLib: true, types: [], noResolve: true }, files: paths }));
    const snapshot = api.updateSnapshot({ openProjects: [config] });
    try {
      const project = snapshot.getProjects()[0];
      if (!project) throw new Error('TypeScript did not load the metrics project');
      const rows = files.map(file => {
        const ast = project.program.getSourceFile(file.target);
        if (!ast) throw new Error('no syntax tree for ' + file.path);
        return { ...file, category: category(file.path), complexity: complexity(ast) };
      });
      return { revision, rows };
    } finally {
      snapshot.dispose();
    }
  } finally {
    api.close();
    rmSync(directory, { recursive: true, force: true });
  }
}
const [from = 'final', to = 'HEAD'] = process.argv.slice(2);
const before = measure(from);
const after = measure(to);
console.log('# SVG Editor 代码指标\n');
console.log(`基准：\`${before.revision}\`。目标：\`${after.revision}\`。\n`);
console.log('| 范围 | 旧行数 | 新行数 | 行数差 | 旧复杂度 | 新复杂度 | 复杂度差 |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const group of ['内核', '装配处', '插件', 'CLI 合计', 'VSCode']) {
  const sum = (rows, key) => rows.filter(row => group === 'CLI 合计' ? row.category !== 'VSCode' : row.category === group)
    .reduce((n, row) => n + row[key], 0);
  const [a, b] = [sum(before.rows, 'lines'), sum(after.rows, 'lines')];
  const [c, d] = [sum(before.rows, 'complexity'), sum(after.rows, 'complexity')];
  console.log(`| ${group} | ${a} | ${b} | ${b-a} | ${c} | ${d} | ${d-c} |`);
}
console.log('\n## 目标版本文件职责\n\n| 分类 | 文件 | 职责 | 行数 | 复杂度 |\n| --- | --- | --- | ---: | ---: |');
for (const row of after.rows) {
  console.log(`| ${row.category} | \`${row.path}\` | ${responsibility(row.path)} | ${row.lines} | ${row.complexity} |`);
}
