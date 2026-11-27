# Phase 1 回放基线

基准取自 `final^{commit}`（`d5d4efb1915c362c2ab8035dd42115ada8830310`）。从该提交的 [Phase 1 规范](../../requirements/phase_cli_1.md#6-典型会话完整-transcript) §6 提取 19 条命令和输入文件，在独立目录构建并运行真实 CLI。

| 文件 | 用途 |
| --- | --- |
| [cli-1.txt](cli-1.txt) | stdin 命令。只有命令，没有提示符或示例输出。 |
| [other.svg](other.svg) | read 的初始输入，其中一项无 ID。 |
| [cli-1.expected.txt](cli-1.expected.txt) | `final` 的实际 stdout，包含回退属性的反馈、拒绝循环分组、I/O 屏障和补 ID 警告。 |
| [demo.expected.svg](demo.expected.svg) | `final` 通过 save 命令写出的原始 SVG。 |

在仓库根目录用 Node 24 和 npm 运行：

```sh
npm ci
npm test
```

`npm test` 先检查类型并构建，再运行 [回放测试](../../tests/integration/phase1-regression.test.ts) 及旧测试。回放测试在独立临时目录中运行 `dist/main.js`，验证进程正常退出、stderr 为空，并直接比较 stdout 和输出 SVG 的字节。父目录固定以 LF 检出，防止不同平台的 Git 行尾配置改变基准。

预期输出来自 `final` 的运行结果。比如 §6 的文档示例在撤销 set 时用 `updated`，实际程序用 `updated back`，基线保留后者，便于发现重构中的可见行为变化。
