# CLI 插件框架

| 扩展点 | 调用位置 | 缺省和违约行为 |
| --- | --- | --- |
| [ShapeProvider](shape-providers.md) | `ShapeFactory.create/readSvg` | 内置六种图形；未知类型、重复映射和非法返回按图形契约报错。 |
| [CliCommand](../../src/presentation/cli/CliCommand.ts) | `CommandDispatcher.dispatch`、`CommandRegistry.helpLines` | 宿主注册 Phase 1 命令。缺少的命令输出 `error: unknown command: <name>`，重复注册拒绝。命令拥有参数规则与帮助，CLI 分发本身不进入编辑历史。 |
| [TreeDecorator](../../src/application/extensions/TreeDecorator.ts) | `TreeFormatter.decorate`、`TreeDecoratorRegistry.baseline` | 无注册时保持原输出；标签按注册顺序追加，`undefined` 或空串省略。带换行的标签报错；基线事件的插件异常单独报告。 |
| [AttributeHandler](../../src/application/extensions/AttributeHandler.ts) | `EditorSession.attributeKind/set`、`SetPluginAttributeCommand.apply` | 无匹配则用原属性规则。稳定名称用于清单，`(shapeType, attributeName)` 用于分发；两者都拒绝重复。失败恢复模型，原错向外传播。 |

A 在 `src/main.ts` 的 `codePlugins` 列表传入插件实例、对应 package.json 解析结果和可选参数。B 使用：

```sh
npm run cli -- --config plugins.config.json
```

配置顶层是 `plugins` 数组。每项含 `module`，可选布尔 `enabled` 和任意 JSON `options`。相对路径从配置文件目录解析，包名从该目录按 Node 的 `createRequire().resolve` 入口解析，之后以动态 import 执行模块。包应提供可解析的 main 或 exports 默认入口及 default 插件对象。加载器读取入口向上最近的 package.json。禁用项完全跳过；非法配置只启用默认能力。

两种入口都把清单和实例交给 [PluginManager.activate](../../src/host/PluginManager.ts)。四类注册先进入暂存副本，按类别比较名称集合，所有检查通过后一起发布。单个插件出错不影响已加载插件及后续项。配置解析、顶层模块解析与模块求值分开诊断。插件通过 [plugin-api](../../src/plugin-api.ts) 使用契约；`getDocument` 返回冻结的只读快照，未初始化时沿用原文档错误。

保留原有 [CLI 基线](../transcript/README.md)。[框架用例](../../tests/integration/plugin-framework.test.ts)覆盖注册、默认行为、错误与回滚。框架节点的指标生成方式见 [指标说明](../../docs/metrics/README.md)。
