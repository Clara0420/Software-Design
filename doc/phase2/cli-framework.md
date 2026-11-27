# CLI 插件框架

| 扩展点 | 职责与调用位置 | 已有实现 | 禁用可选插件后的行为 | 违约诊断 |
| --- | --- | --- | --- | --- |
| [ShapeProvider](../../src/domain/ShapeProvider.ts) | 提供图形创建参数、构造及 SVG 读回。`EditorSession.ts` 的 `create` 和 `SvgParser.ts` 的 `parse` 分别调用 `ShapeFactory.ts` 的 `create`、`readSvg`。 | `BuiltinShapeProvider` 的 `rect`、`circle`、`ellipse`、`line`、`text`、`g` 六个实例，以及 `BoxProvider`。 | 六种内置图形仍可创建和读回。`create box` 报未知类型，SVG `<g data-kind="box">` 按普通 `g` 读回。 | 重名报 `duplicate registration: shapes/<type>`。重复 SVG 映射报 `duplicate SVG shape mapping: <tag>[/<kind>]`。错误的返回对象报 `invalid shape from provider: <type>`。 |
| [CliCommand](../../src/presentation/cli/CliCommand.ts) | 承载课程所述命令扩展点，提供命令名、参数规则及帮助。`CommandDispatcher.ts` 的 `dispatch` 取出命令并调用 `execute`，`CommandRegistry.ts` 的 `helpLines` 调用 `help`。 | `BuiltinCommand` 的 Phase 1 命令实例，以及 `StatsCommand`、`DirCommand`。 | 保留 Phase 1 命令及 `help`。未加载的命令报 `error: unknown command: <name>`。 | 重名报 `duplicate registration: commands/<name>`。已注册命令抛出的参数或执行错误由 REPL 输出为 `error: <reason>`。 |
| [TreeDecorator](../../src/application/extensions/TreeDecorator.ts) | 给树行追加标签。`TreeFormatter.ts` 的 `decorate` 调用 `label`，`TreeDecoratorRegistry.ts` 的 `baseline` 转发成功的文档基线事件。 | `BoxTreeLabel` 追加 `(box)`，`ModifiedStar` 追加 `*`。 | 无装饰器时返回原来的树行。启用时按注册顺序追加非空标签。 | 重名报 `duplicate registration: decorators/<name>`。非字符串或带 CR/LF 的标签报 `invalid tree label: <name>`。基线回调抛错时单独报告 `error: tree decorator failed to update baseline: <name>`。 |
| [AttributeHandler](../../src/application/extensions/AttributeHandler.ts) | 定义图形属性的编辑语义。`EditorSession.ts` 的 `attributeKind`、`set` 查找处理器，`SetPluginAttributeCommand.ts` 的 `apply` 调用事务内的 `handler.apply`。 | `BoxAttributeHandler` 的 `box-fill` 和 `box-label` 两个实例。 | 查无处理器时走 Phase 1 属性规则，例如矩形 `fill` 可设，`label` 报 `error: unknown attribute: label`。 | 重复名称或 `(shapeType, attributeName)` 报 `duplicate registration: attributes/<name>`。执行抛错时回滚已有修改，保留历史，由 REPL 报告原错误。 |

图形的创建、读回、帮助及 6 个默认提供者对应的源码见 [ShapeProvider 实现清单](shape-providers.md)。编辑历史使用的 `Command` 负责 `execute` 和 `undo`，CLI 扩展点 `CliCommand` 负责终端分发。

## 两种装配方式

方式 A 在 `src/main.ts` 的 `codePlugins` 清单登记包目录，由 `--commands` 选择实例及顺序。方式 B 由配置文件选择插件。以下两条命令装配相同的插件集与顺序。

```sh
npm run cli -- --commands stats,dir,box,modified-star
npm run cli -- --config plugins.config.json
```

配置顶层对象包含 `plugins` 数组。每项需要非空的 `module` 字符串，可带布尔 `enabled` 和任意 JSON `options`。条目按数组顺序处理，`enabled: false` 时跳过整个条目。以下示例通过包名启用 `stats`，通过相对于配置目录的路径引用 `dir`。

```json
{
  "plugins": [
    { "module": "@svgframe/plugin-stats" },
    { "module": "./plugins/dir", "enabled": false }
  ]
}
```

相对路径从配置文件目录解析，包名从该目录按 Node 的 `createRequire().resolve` 解析，再以动态 `import` 执行模块。包提供该解析器可识别的 `main` 或 `exports` 入口并默认导出带 `activate` 的插件。宿主读取入口向上最近的 `package.json`，其中 `contributes` 可包含 `shapes`、`commands`、`decorators` 和 `attributes` 四组注册名称。配置中的 `options` 作为 `activate(context, options)` 的第二个参数传入，代码装配在提交给 `PluginManager.activate` 的对象上设置同一字段。根配置的四个插件均未传入选项。非法配置报 `error: invalid plugin config`，随后启动默认能力。

两种入口都把清单和实例交给 [PluginManager.activate](../../src/host/PluginManager.ts)。四类注册先进入暂存副本，按类别比较名称集合，所有检查通过后一起发布。单个插件出错不影响已加载插件及后续项。配置解析、顶层模块解析与模块求值分开诊断。插件通过 [plugin-api](../../src/plugin-api.ts) 使用契约；`getDocument` 返回冻结的只读快照，未初始化时沿用原文档错误。

保留原有 [CLI 基线](../transcript/README.md)。[框架用例](../../tests/integration/plugin-framework.test.ts)覆盖注册、默认行为、错误与回滚。框架节点的指标生成方式见 [指标说明](../../docs/metrics/README.md)。
