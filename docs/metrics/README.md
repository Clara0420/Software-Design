# 指标生成

在仓库根目录安装锁定的依赖后，用 Node 24 执行：

```sh
node docs/metrics/report.mjs final HEAD > docs/metrics/framework.md
```

将目标设为已提交的框架节点，生成首份框架报告。最终报告比较 `final` 和最终代码提交。若报告需要纳入 `p2` 同一提交，先对最后一个源码提交生成，再提交报告并打 `p2`，用 `node docs/metrics/report.mjs final p2` 复核数值。报告列出实际读取的 Git 提交，不使用未提交的源码。

行数为源码物理行数。圈复杂度采用 TypeScript AST 计数，每个有实现的函数、方法和箭头函数贡献 1，每个条件、循环、非 default case、catch、三元和短路二元表达式贡献 1。统计包含顶层决策，忽略类型语法、注释和字符串。VSCode 单列；测试、构建产物和依赖排除。内置命令位于 `src/presentation/commands`，与 `src/plugins`、顶层 `plugins` 一起计入插件。
