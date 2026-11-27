# ShapeProvider 扩展点

| 项目 | 当前实现 |
| --- | --- |
| 公开接口 | [ShapeProvider](../../src/domain/ShapeProvider.ts)，由 [plugin-api](../../src/plugin-api.ts) 导出，插件实现为类或类实例。 |
| 职责 | 提供类型、命令参数和构造方法。可以选择 SVG 标签、`data-kind` 以及自定义读回方法。 |
| 注册与调用 | [ShapeFactory.register / create / readSvg](../../src/domain/ShapeFactory.ts)。[EditorSession.create / group](../../src/application/EditorSession.ts) 走创建注册表。[SvgParser.parse](../../src/infrastructure/svg/SvgParser.ts) 将当前元素和子节点读取函数交给同一个注册表。 |
| 默认实现 | [providers.ts](../../src/plugins/builtin-shapes/providers.ts) 提供六个 `BuiltinShapeProvider` 实例。[createBuiltinShapeFactory](../../src/host/createBuiltinShapeFactory.ts) 按 Phase 1 顺序注册，并指定 `group` 使用的普通容器类型。 |
| 禁用行为 | 默认宿主始终装配六种内置图形。未注册的类型不能通过 `create` 使用，也不出现在 `help`。读回时找不到特定 `data-kind` 的提供者，就按标签匹配无标记的提供者；两者都找不到时报不支持。 |
| 契约错误 | 重复类型报 `duplicate registration: shapes/<type>`，重复 SVG 映射报 `duplicate SVG shape mapping: <tag>[/<kind>]`。返回的模型必须是未挂接的 Shape，且 ID、类型和 SVG 标识与注册一致，否则报 `invalid shape from provider: <type>`。 |

`create` 得到一个只负责构造图形的 `CreateShape` 回调。复合提供者可以通过它创建已注册的子类型，测试也可以传入替身。默认读回按参数方案读取属性或文本。公共样式独立恢复到当前节点，避免读入分组样式时改写后代。自定义读回返回一个未挂接、无子节点的模型，可以通过 `readChildren()` 查看已读回子节点，框架统一挂接并校验。解析错误保留 Phase 1 的外层文件错误处理。

`Shape.describe()` 返回只读数据供展示和保存使用。图形可以提供几何字段、位置、文本和树/创建回显需要的元数据。XML 转义、树连接符、对齐和回显句式仍由对应的输出模块处理。`ShapeVisitor` 的六种固定分派已移除。旧版 `help` 的图形行从同一注册表按原顺序生成。

复合图形可以继承 `ContainerShape` 以复用移动、缩放和样式行为。它可以用 `canUngroup` 拒绝解组，并重写 `validateChildren` 检查**提议的直接子节点列表**。该校验只读候选结构，不修改模型。直接增删和 `TreeChange` 都在改动父子引用前校验整个候选树。因此，插件可以保护必要子节点，旧命令继续保存和恢复原对象。

验证用例见 [shape-provider.test.ts](../../tests/integration/shape-provider.test.ts)。它使用测试图形与受约束的测试容器覆盖创建、展示、SVG 往返、同标签降级、结构失败、历史与对象身份。原有测试仅调整导入与依赖装配，保留断言。Phase 1 的 [§6 回归基线](../transcript/README.md)是逐字节兼容的验收依据。
