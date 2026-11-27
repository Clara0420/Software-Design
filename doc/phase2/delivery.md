# Phase 2 交付与验收

## 过程提交

| 过程节点 | Git 证据 |
| --- | --- |
| Phase 1 回归基线 | `1391045` |
| VSCode 实践 | `44537a0` |
| 框架可扩展与首次指标 | `a9c78c7`、`444f76f`、`e87fc4e` |
| 命令插件 | `6cf8408`（stats）、`4b851a0`（dir） |
| box 接入 | `8389563`（代码，分支 `demo/box-a`）、`d2e6a73`（配置，主线） |
| 标签完成 | `aaf34e5` |
| 收尾 | 最终文档提交，验收后打 `p2` |

## 最终运行验收

在仓库根目录使用 Node 24 和 npm 逐条执行。VSCode workspace 有自己的构建及宿主测试入口。

```sh
npm ci
npm test
bash doc/transcript/verify-phase2.sh
npm run build -w svg-file-tools
npm run test:host -w svg-file-tools -- badge
npm run test:host -w svg-file-tools -- outline
```

| 验收项 | 成功时应看到的证据 | 本次终验 |
| --- | --- | --- |
| `npm test` | 类型检查及生产构建成功，Vitest 全量通过。包含插件独立用例、加载失败与事务回滚、Phase 1 回归。 | 22 个测试文件、184 个测试全部通过。[依赖安装](screenshots/全量测试_1.png) · [Vitest 汇总](screenshots/全量测试_2.png) |
| 三组 CLI 回放 | `cli-1`、`cli-box`、`cli-commands` 均报告 `output matches byte for byte`。 | 三组逐字节对比均通过。[回放截图](screenshots/兼容性和双装配.png) |
| box 历史 A/B | 两个历史提交的接入差异与独立回放。 | 沿用拆分阶段的接入证据。本轮 `cli-box` 回放通过，历史提交的独立构建及回放这次未重复执行。[历史接入证据](box-assembly.md) |
| VSCode | 已附 Explorer 标记和 Outline 定位的实机截图。`badge`、`outline` 宿主用例会输出 `[svg-file-tools]` 通过信息。 | 两个宿主用例均通过，覆盖编辑更新、异常输入与恢复。[宿主测试截图](<screenshots/VSCode 宿主测试.png>) |
| 指标与标签 | `p2` 和 `aaf34e5` 的被统计源码一致，从 `final` 与 `p2` 重算的报告正文一致，远程主线及标签可见。 | 待提交和推送 |

回放脚本按会话使用无可选插件、stats/dir/box、stats/dir 三套插件集。每组的两次运行使用相同的工作目录、插件顺序和初始文件，生成的 SVG 与日志移到工作目录之外。基础会话对照从 `final` 捕获的 stdout 和保存文件。[回放材料](../transcript/README.md) · [box 历史 A/B 的 Git 检查及回放命令](box-assembly.md)

VSCode 的两张实机截图覆盖 A.3 要求的画面，终端截图记录最终宿主测试结果。[实机截图与宿主验证](vscode-verification.md) · [扩展安装、启动与设计说明](../../extensions/vscode-svg/README.md)

## 收尾提交与发布

测试汇总与回放结果已记录在上表。暂存后核对 README、交付说明、架构图、截图、回放材料和最终指标。框架指标以 `444f76f` 为目标，最终指标以收尾前的源码提交 `aaf34e5` 为目标。[框架指标](../../docs/metrics/framework.md) · [最终指标](../../docs/metrics/p2.md)

```sh
git status --short
git add -- doc/README.md doc/phase2/*.md doc/phase2/diagrams/*.svg \
  doc/phase2/screenshots/*.png doc/transcript/box-plugins.config.json \
  doc/transcript/verify-phase2.sh docs/metrics/p2.md
git diff --cached --check
git diff --cached --name-status
git commit -m "docs: finalize Phase 2 delivery"
git diff --exit-code aaf34e5 HEAD -- src plugins extensions/vscode-svg/src
git tag --list p2
git ls-remote --tags origin refs/tags/p2
```

本地和远程两次 `p2` 查询都为空，且源码范围差异为空时，执行下面的标签和复核命令。保留已存在的标签位置。指标脚本从 Git 对象读取，报告第 3 行记录被测提交，因此比较正文时从第 4 行开始。

```sh
git tag -a p2 -m "Lab1 Phase 2"
git diff --exit-code aaf34e5 p2 -- src plugins extensions/vscode-svg/src
phase2_metrics=$(mktemp)
node docs/metrics/report.mjs final p2 > "$phase2_metrics" &&
  diff -u <(tail -n +4 docs/metrics/p2.md) <(tail -n +4 "$phase2_metrics")
```

报告正文无差异后，将主线、A 演示分支和 `p2` 推到同一个远程仓库并检查引用。

```sh
git push --atomic origin main demo/box-a p2
git ls-remote origin refs/heads/main refs/heads/demo/box-a refs/tags/final refs/tags/p2 'refs/tags/p2^{}'
```
