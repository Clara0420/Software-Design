# 架构与 UML

| 职责 | Phase 1（`final`） | Phase 2 |
| --- | --- | --- |
| 命令分发和帮助 | `CommandDispatcher` 和 `HelpFormatter` 各自维护固定命令。 | `CommandDispatcher` 和 `help` 都读取 `CommandRegistry`。`BuiltinCommands` 装配原有命令，stats 和 dir 以独立 `CliCommand` 实例注册。编辑命令继续由 `CommandHistory` 执行、撤销和重做。 |
| 图形和 SVG 读回 | `ShapeFactory` 定义具体图形；`ShapeVisitor` 按已知类型处理显示和序列化。 | `ShapeFactory` 按类型或 SVG 标签与 `data-kind` 查找 `ShapeProvider`。格式化和保存读取图形公开的只读描述。宿主装配六个内置提供者，box 以同一接口加入。 |
| 属性和结构树 | `set` 由领域对象解释允许修改的属性；`TreeFormatter` 生成固定格式的树行。 | 属性注册表优先选择 `AttributeHandler`，插件写入纳入一条编辑事务。`TreeFormatter` 通过 `TreeDecorator` 给原有行追加标签。 |
| 依赖和装配 | `main.ts` 直接组装 CLI、会话和 SVG 仓库。 | `main.ts` 增加默认注册及插件装配。代码清单与配置加载器都交给 `PluginManager` 原子校验和发布。第三方插件依赖公开契约，四层 CLI 职责保留。 |

前后模块依赖见 [Phase 1 四层图](../README.md#依赖方向plantuml-包图) 与 [Phase 2 注册与装配图](#cli-注册与装配)。

## Phase 1 基线

[原四层依赖图](../README.md#依赖方向plantuml-包图)保留于项目 README。以下图以 `final` 的代码为依据，标出后续重构要保持的协作关系。

```plantuml
@startuml
class REPL
class CommandDispatcher
class EditorSession
class "CommandHistory<EditResult>" as History
interface "Command<EditResult>" as Command
class Document
abstract class Shape
class Group
class ShapeCollection
class TreeChange
class ShapeFactory
interface "ShapeVisitor<T>" as ShapeVisitor
interface DocumentRepository
class SvgFileRepository
REPL --> CommandDispatcher
CommandDispatcher --> EditorSession
EditorSession *-- History
History o-- Command
EditorSession --> Document
EditorSession --> ShapeFactory
EditorSession --> DocumentRepository
SvgFileRepository ..|> DocumentRepository
Document *-- ShapeCollection
Group *-- ShapeCollection
Group --|> Shape
ShapeCollection o-- Shape
Shape --> ShapeVisitor : accept
Document ..> TreeChange : 规划结构修改
@enduml
```

```plantuml
@startuml
actor User
participant REPL
participant CommandDispatcher as CLI
participant EditorSession as Session
participant CommandHistory as History
participant SetCommand
participant Shape
participant EditResultFormatter as Format
User -> REPL : set r fill red
REPL -> CLI : dispatch(line)
CLI -> Session : attributeKind(id, attr)
Session -> Session : findById(id)
Session -> Shape : attributeKind(attr)
Shape --> Session : string
Session --> CLI : string
CLI -> Session : set(id, attr, value)
Session -> Session : findById(id)
Session -> History : execute(SetCommand)
History -> SetCommand : execute()
SetCommand -> Shape : saveState()
SetCommand -> Shape : set(attr, value)
Shape --> SetCommand : 修改成功
SetCommand -> Shape : attributeValue(attr)
SetCommand --> History : EditResult
note right of History : 执行成功后调整 undo/redo 栈
History --> Session : EditResult
Session --> CLI : EditResult
CLI -> Format : format(result)
Format --> CLI : 命令反馈
CLI --> REPL : 命令反馈
REPL --> User : 写入 stdout
@enduml
```

当前相关实现与保留条件：

| 路径 | Phase 1 实现及对下一步的影响 |
| --- | --- |
| `ShapeFactory`、`SvgParser`、`ShapeVisitor` | 工厂定义六种类型。解析器复用参数定义且只认识具体容器，序列化、显示和反馈使用封闭访问者接口。图形扩展要用贯穿创建、读回、序列化和展示的测试验证。 |
| `Document`、`ShapeCollection`、`TreeChange` | 现有树以节点身份维护关系，先验证投影结构再提交批量变更。父子约束应覆盖直接挂接及批量编辑，历史继续保留原节点对象。 |
| `CommandDispatcher`、`HelpFormatter` | 分发表和帮助文案分别固定。参数校验与文档是否已初始化的先后顺序对用户可见，迁移时需保留。 |
| `SetCommand`、`CommandHistory` | 旧图形先验证再执行，历史在成功后调整。插件可能部分修改后抛错，恢复值和引用需要由新事务契约保证。 |
| `EditorSession`、`SvgFileRepository` | 文件读取成功才替换文档，保存成功才更新路径和历史屏障。dirty 基线更新应发生在成功事件之后。 |
| `TreeFormatter` | 根行、子树标题行及递归节点行有各自路径。追加标签时需覆盖这三类调用，同时保留原来的对齐方式。 |

## Phase 2 演进记录

CLI 的扩展契约与调用位置见 [扩展点清单](cli-framework.md)。box 的读回保护和 dirty 标记规则分别记录在 [box ADR](adr/0004-box-read-and-protection.md) 和 [dirty ADR](adr/0005-modified-star.md)。

### VSCode 扩展

扩展 workspace 调用 VSCode API 和通用 XML 解析器。CLI 的四层边界与扩展彼此独立。

```plantuml
@startuml
interface FileDecorationProvider
interface DocumentSymbolProvider
class SvgFileDecorationProvider
class SvgDocumentSymbolProvider
class SvgOutlineParser
class SaxesParser
class "activate(context)" as Activate
SvgFileDecorationProvider ..|> FileDecorationProvider
SvgDocumentSymbolProvider ..|> DocumentSymbolProvider
Activate ..> SvgFileDecorationProvider : 注册装饰
Activate ..> SvgDocumentSymbolProvider : 注册符号
SvgDocumentSymbolProvider *-- SvgOutlineParser
SvgOutlineParser ..> SaxesParser : 每次解析创建
@enduml
```

```plantuml
@startuml
participant "VSCode 宿主" as Host
participant activate as Activate
participant SvgFileDecorationProvider as Badge
participant "workspace.fs" as FS
participant SvgDocumentSymbolProvider as Symbols
participant SvgOutlineParser as Parser
Host -> Activate : onStartupFinished
Activate -> Host : registerFileDecorationProvider(Badge)
Activate -> Host : registerDocumentSymbolProvider(selector, Symbols)
group Explorer 请求装饰
  Host -> Badge : provideFileDecoration(uri, token)
  opt 是 SVG 后缀且未取消
    Badge -> FS : stat(uri)
    FS --> Badge : 文件类型或错误
  end
  Badge --> Host : 可选 FileDecoration
end
group Outline 请求当前符号
  Host -> Symbols : provideDocumentSymbols(document, token)
  Symbols -> Parser : parse(document.getText())
  alt XML 完整且根为 SVG
    Parser --> Symbols : 节点和源码偏移
    Symbols --> Host : DocumentSymbol[]，包含选择范围
  else XML 不完整或非 SVG
    Parser --> Symbols : 空列表
    Symbols --> Host : 空列表
  end
end
@enduml
```

### CLI 图形扩展

宿主提供默认注册集合。应用层和 SVG 读取共享同一个注册表；输出模块消费公共领域模型的只读数据。

```plantuml
@startuml
interface ShapeProvider
class ShapeFactory
class BuiltinShapeProvider
class EditorSession
class SvgParser
class SvgSerializer
abstract class Shape
abstract class ContainerShape
class ShapeCollection
class TreeFormatter
ShapeFactory o-- ShapeProvider : 注册
BuiltinShapeProvider ..|> ShapeProvider
ShapeProvider ..> Shape : 创建或读回
ContainerShape --|> Shape
ContainerShape *-- ShapeCollection
ShapeCollection ..> ContainerShape : 校验候选子节点
EditorSession --> ShapeFactory
SvgParser --> ShapeFactory
SvgSerializer ..> Shape : 只读数据
TreeFormatter ..> Shape : 只读数据
@enduml
```

```plantuml
@startuml
participant SvgParser as Parser
participant ShapeFactory as Factory
participant ShapeProvider as Provider
participant ContainerShape as Container
participant ShapeCollection as Model
Parser -> Factory : readSvg(input, readStyles)
Factory -> Factory : 按标签和 data-kind 查找，或使用默认标签映射
alt 自定义读回
  Factory -> Provider : read(input)
else 依据参数方案读回
  Factory -> Provider : create(id, parameters, createShape)
end
Provider --> Factory : 未挂接的 Shape
opt 容器
  Factory -> Parser : input.readChildren()
  Parser --> Factory : 已解析子树
  Factory -> Container : replaceChildren(children)
  Container -> Model : 验证候选树并挂接
  Model -> Container : validateChildren(proposed)
end
Factory --> Parser : 已构造的子树
@enduml
```

### CLI 注册与装配

```plantuml
@startuml
package Host {
  [main]
  [PluginManager]
  [ConfigLoader]
  [默认装配] as BuiltinAssembly
}
package Presentation {
  [CommandDispatcher]
  [CommandRegistry]
  [TreeFormatter]
}
package Application {
  [EditorSession]
  [AttributeRegistry]
  [TreeDecoratorRegistry]
}
package Domain {
  [ShapeFactory]
}
package Infrastructure {
  [SvgParser]
}
[main] --> [ConfigLoader]
[main] --> [PluginManager]
[main] --> BuiltinAssembly
[ConfigLoader] --> [PluginManager]
BuiltinAssembly --> [CommandRegistry]
BuiltinAssembly --> [ShapeFactory]
[PluginManager] --> [CommandRegistry]
[PluginManager] --> [AttributeRegistry]
[PluginManager] --> [TreeDecoratorRegistry]
[PluginManager] --> [ShapeFactory]
[CommandDispatcher] --> [CommandRegistry]
[TreeFormatter] --> [TreeDecoratorRegistry]
[EditorSession] --> [AttributeRegistry]
[EditorSession] --> [TreeDecoratorRegistry]
[EditorSession] --> [ShapeFactory]
[SvgParser] --> [ShapeFactory]
package "公开扩展契约" {
  [Plugin API]
}
package "插件实现" {
  [内置图形与命令]
  [stats / dir]
  [box]
  [modified-star]
}
BuiltinAssembly --> [内置图形与命令] : 构造并注册
[PluginManager] ..> [Plugin API] : 激活接口
[内置图形与命令] ..> [CommandRegistry] : 注册内置命令
[stats / dir] ..> [Plugin API]
[box] ..> [Plugin API]
[modified-star] ..> [Plugin API]
@enduml
```

```plantuml
@startuml
participant "代码或配置入口" as Host
participant PluginManager as Manager
participant Plugin
participant "暂存注册表" as Draft
participant "生效注册表" as Live
Host -> Manager : activate(manifest, instance, options)
Manager -> Draft : 复制已发布贡献
Manager -> Plugin : activate(context, options)
Plugin -> Draft : 通过 context 注册
Manager -> Draft : 比较四类实际新增名称与清单
alt 全部通过
  Manager -> Live : 一次发布
else 激活、注册或清单失败
  Manager --> Host : 诊断，丢弃暂存表
end
@enduml
```
