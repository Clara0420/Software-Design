# box 双装配证据

A、B 演示都从命令插件完成的提交 `4b851a0` 分出，共享插件源码、测试和依赖元数据。A 在 `src/main.ts` 的代码清单登记 box。B 在根 `plugins.config.json` 加 box，已有运行源码不变。根 package.json 增加原本已实现的公共 API 入口，box workspace 依赖该入口，锁文件相应增加本地链接。内核、加载器、渲染器和既有命令插件源码在两个接入差异中均不改动。

接入证据为 A 提交 `8389563` 和 B 提交 `d2e6a73`。复验本页脚本时使用这两个提交的检出目录，保持相同插件集合。后续主线的根配置还启用 modified-star。

在两个检出目录分别执行 `npm ci && npm test`。随后从任一检出执行：

```sh
bash doc/transcript/compare-box.sh <A检出目录> <B检出目录>
```

脚本固定模块顺序为 stats、dir、box，在同一个临时工作目录回放 [Phase 1 §6.1 版本 B 命令](../transcript/cli-box.txt)，每次启动前目录为空，日志在目录外。比较终端输出、预期记录和两份生成的 SVG。预期输出沿用 Phase 1 渲染器对齐方式并显示已设置的 line stroke。

在两个演示提交分别用 `git diff --name-status HEAD^ HEAD` 核查差异，并用 `git diff HEAD^ HEAD -- src/domain src/application src/presentation src/infrastructure src/host src/extensions src/plugins plugins/stats plugins/dir` 核查受保护目录。参见 [box 插件文档](../../plugins/box/README.md) 与 [读回和保护 ADR](adr/0004-box-read-and-protection.md)。
