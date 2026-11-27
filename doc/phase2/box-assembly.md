# box 双装配证据

A、B 演示都从命令插件完成的提交 `4b851a0` 分出，共享插件源码、测试和依赖元数据。A 在 `src/main.ts` 的代码清单登记 box。B 在根 `plugins.config.json` 加 box，已有运行源码不变。根 package.json 增加原本已实现的公共 API 入口，box workspace 依赖该入口，锁文件相应增加本地链接。内核、加载器、渲染器和既有命令插件源码在两个接入差异中均不改动。

接入证据为 A 提交 `8389563` 和 B 提交 `d2e6a73`。复验本页脚本时使用这两个提交的检出目录，保持相同插件集合。后续主线的根配置还启用 modified-star。

如果已有对应两个提交的检出目录，分别执行 `npm ci && npm run build`。然后从主仓库执行比较脚本。

```sh
bash doc/transcript/compare-box.sh <A检出目录> <B检出目录>
```

脚本固定模块顺序为 stats、dir、box，在同一个临时工作目录回放 [Phase 1 §6.1 版本 B 命令](../transcript/cli-box.txt)，每次启动前目录为空，日志在目录外。比较终端输出、预期记录和两份生成的 SVG。预期输出沿用 Phase 1 渲染器对齐方式并显示已设置的 line stroke。

以下命令从主仓库运行，直接检查两个接入提交。两个父版本均应为 `4b851a0`。全量差异中，A 唯一修改的已有运行源码应是 `src/main.ts`，B 的已有运行源码差异应为空。限定差异应全部为空。

```sh
(
  set -e
  git rev-parse '8389563^' 'd2e6a73^'
  git diff --name-status '8389563^' 8389563
  git diff --name-status 'd2e6a73^' d2e6a73
  git diff --exit-code 8389563 d2e6a73 -- plugins/box
  git diff --exit-code 'd2e6a73^' d2e6a73 -- src
  for commit in 8389563 d2e6a73; do
    for path in src/domain src/application src/presentation src/infrastructure src/host src/extensions src/plugins plugins/stats plugins/dir; do
      git cat-file -e "${commit}^:$path"
      git cat-file -e "$commit:$path"
    done
    git diff --exit-code "${commit}^" "$commit" -- src plugins \
      ':(exclude)src/main.ts' ':(exclude)plugins/box'
  done
  rg -n 'import|require|switch' src/host/loadPluginConfig.ts src/host/PluginManager.ts
)
```

在同一个主仓库终端，可将两个历史提交导出到临时目录，避免切换当前分支。成功时输出 `box: both transcripts and saved SVG match byte for byte`。

```sh
(
  set -euo pipefail
  box_check=$(mktemp -d)
  trap 'rm -rf "$box_check"' EXIT
  mkdir "$box_check/a" "$box_check/b"
  git archive 8389563 | tar -x -C "$box_check/a"
  git archive d2e6a73 | tar -x -C "$box_check/b"
  (cd "$box_check/a" && npm ci && npm run build)
  (cd "$box_check/b" && npm ci && npm run build)
  bash doc/transcript/compare-box.sh "$box_check/a" "$box_check/b"
)
```

核查加载器时，人工确认解析和导入来自配置字符串，注册事务只操作四类契约。搜索结果用于定位相关源码。[box 插件文档](../../plugins/box/README.md) · [读回和保护 ADR](adr/0004-box-read-and-protection.md)
