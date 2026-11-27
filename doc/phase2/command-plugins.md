# stats 与 dir

两个 npm workspace 分别以独立的清单注册一个命令。[stats](../../plugins/stats/README.md)使用文档快照，[dir](../../plugins/dir/README.md)用目录访问适配器。宿主默认仍只提供 Phase 1 能力。

```sh
npm ci
npm run build
node dist/main.js --commands stats,dir
node dist/main.js --config plugins.config.json
```

代码模式的名称与顺序由组合根的代码名单和 `--commands` 参数确定，单个命令也可以独立启用。配置模式读根配置，条目的 `enabled: false` 可以禁用对应命令。两种方式加载的是各包编译出的同一个入口，依靠同一份清单和注册事务。插件对公共 API 只有类型依赖，构建 CLI 后使用其生成的声明编译各插件。

两种装配在同一个临时目录回放命令会话。比较期间目录只包含 `fixtures/`、`.hidden`、`example.txt`，进程输出保留在测试内存中。独立断言覆盖跨子目录 read/save 后的工作目录、失败后保留历史以及命令独立启停。box 集成用例另验证箱体计入容器，内部矩形和文字计入叶子。[新命令会话](../transcript/cli-commands.txt) · [预期输出](../transcript/cli-commands.expected.txt) · [命令集成测试](../../tests/integration/command-plugins.test.ts) · [box 集成测试](../../tests/integration/box-plugin.test.ts)
