# SVG Editor · Lab1 Phase 2

Phase 2 先实现 VSCode 的 SVG 文件标记和原生大纲，再把 Phase 1 的 SVG CLI 重构为可扩展框架。CLI 默认提供原有命令和六种图形。启用可选插件后，可以统计图形、查看工作目录、创建复合图形 `box`，并在结构树中显示类型与未保存变化。[实验说明](../requirements/phase_cli_2.md)

## 1. 安装与运行

在仓库根目录使用 Node.js 24.x 和 npm。

```sh
npm ci
npm run cli                                # Phase 1 默认能力
npm run cli -- --config plugins.config.json # 启用 Phase 2 插件
```

`npm run cli` 会先构建 CLI 和 CLI 插件，再进入 REPL。交互时输入 `help` 查看已注册的命令，用 EOF 退出。构建完成后也可直接运行 `node dist/main.js`，便于从文件重放命令。VSCode 扩展有独立的构建入口，见下一节。

启用 Phase 2 插件后，可以用下面的会话快速检查交互。`dir` 会列出启动目录的子项，`stats` 会统计两个叶子和一个容器，`tree` 会在新建的 box 行显示 `(box) *`。

```text
dir
init 800 600
create box n1 120 100 160 60 "开始"
stats
tree
```

## 2. VSCode 扩展

### 安装与演示

源码位于 `extensions/vscode-svg/`，构建后用桌面 VSCode 启动 Extension Development Host。示例目录同时包含 SVG 文件、普通文本文件和后缀为 `.svg` 的目录。[示例 SVG](../extensions/vscode-svg/example/example.svg) · [扩展源码](../extensions/vscode-svg/src)

```sh
npm run build -w svg-file-tools
code --extensionDevelopmentPath="$PWD/extensions/vscode-svg" "$PWD/extensions/vscode-svg/example"
```

若 macOS 没有安装 `code` 命令，可用 `/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code`。在开发宿主的 Explorer 中，只有 `example.svg` 显示 `[]`。打开文件时选择 **Reopen Editor With → Text Editor**，展开原生 **Outline**，点击 `rect#start` 定位到第 4 行。将 ID 改为 `updated` 可观察未保存的编辑立即反映到大纲。临时删掉闭合标签后，大纲清空，恢复正确 XML 后重新显示。[启动与实机验证说明](phase2/vscode-verification.md)

![开发宿主中的 Explorer 标记，只有 example.svg 带有方括号](phase2/screenshots/vscode-badge.png)

![原生 Outline 中选中 rect#start，编辑器定位到第 4 行](phase2/screenshots/vacode-outline.png)

### 注册回调与模式分析

VSCode 负责激活扩展、管理 `TextDocument`、渲染 Explorer 和 Outline，以及处理选中符号后的跳转。`extension.ts` 的 `activate` 调用 `window.registerFileDecorationProvider` 和 `languages.registerDocumentSymbolProvider` 注册两个提供者，并把注册句柄交给宿主的订阅集合。Explorer 查询资源时，`SvgFileDecorationProvider` 检查后缀和 `workspace.fs.stat` 返回的文件类型，返回 `FileDecoration`。Outline 请求文档符号时，`SvgDocumentSymbolProvider` 读取当前缓冲区，由 `SvgOutlineParser` 构造元素层级，再用 `positionAt` 把名称和元素范围映射为 `DocumentSymbol`。[扩展入口](../extensions/vscode-svg/src/extension.ts)

文件标记与经典 Decorator 都为已有对象附加表现。经典 Decorator 持有原组件并实现同一接口，由包装对象转发调用。这里 Explorer 项仍由 VSCode 持有，宿主调用独立的 `FileDecorationProvider` 并把 `FileDecoration` 与原项组合显示，文件名和字节保持原样。从 Adapter 的角度看，`FileDecorationProvider` 是宿主所需的接口，提供者把资源 `Uri` 对应的文件名和 `FileStat` 转换为宿主所需的显示数据。适配发生在资源元数据到界面数据的边界，原 Explorer 项既不参与包装，也不改变自身接口。[文件装饰实现](../extensions/vscode-svg/src/SvgFileDecorationProvider.ts)

### Phase 1 代码复用评估

| Phase 1 模块 | 在 Outline 中的适用性 |
| --- | --- |
| `SvgParser` | 面向 CLI 读回，依赖画布尺寸及受支持图形，会补齐缺失 ID，解析结果缺少源码位置。Outline 要识别通用 SVG 元素并容忍编辑中暂时无效的缓冲区，因此用独立的 `saxes` 解析。 |
| `Document`、`Shape`、`Group` | 为唯一 ID、几何属性和编辑操作建模。大纲只需标签、可选 ID、子元素和源码范围，使用自己的轻量元素节点。 |
| `TreeFormatter` 的递归遍历 | 有序遍历容器与叶子的思路可以复用。原实现消费 CLI 图形并生成文本行，大纲需要递归构建 VSCode 的 `DocumentSymbol` 层级。 |

开发时先观察了未启用扩展的原生大纲，示例返回零个文档符号。宿主用例验证嵌套、无 ID 节点、定位、未保存编辑、不完整 XML 和修复后的恢复。[ADR 0001 · 独立 XML 解析](phase2/adr/0001-vscode-xml-outline.md) · [宿主测试证据](phase2/vscode-verification.md)

## 3. CLI 架构迭代

### 模块划分与职责

| 模块 | Phase 2 职责 |
| --- | --- |
| `src/presentation/` | 解析与分发 CLI 命令，从注册表生成帮助，格式化 `show` 和 `tree`。 |
| `src/application/` | 协调 `EditorSession`，通过 `CommandHistory` 执行和恢复编辑，管理属性处理器和树标签。 |
| `src/domain/` | 维护唯一文档树、ID 约束和图形行为，通过 `ShapeFactory` 查找提供者。 |
| `src/infrastructure/` | 实现 SVG 读写端口，使用同一个 `ShapeFactory` 读回图形。 |
| `src/main.ts`、`src/host/` | 组合四层、注册默认实现、解析配置、激活并校验插件。 |
| `src/plugins/`、`plugins/` | 内置图形提供者及独立插件包。内置 CLI 命令实现位于 `src/presentation/commands/`。 |

### 依赖方向（PlantUML 包图）

**Phase 1 · `final`**。`CommandDispatcher` 和 `HelpFormatter` 维护固定命令，`ShapeFactory` 知道六种具体图形，序列化与显示通过 `ShapeVisitor` 访问图形。四层由 `main.ts` 组装。

```plantuml
@startuml
skinparam componentStyle rectangle
component "main.ts" as Host
component "Presentation\nCommandDispatcher / HelpFormatter" as Presentation
component "Application\nEditorSession / CommandHistory" as Application
interface "DocumentRepository" as Repository
component "Domain\nDocument / ShapeFactory / ShapeVisitor" as Domain
component "Infrastructure\nSvgFileRepository / SvgParser / SvgSerializer" as Infrastructure
Host --> Presentation
Host --> Application
Host --> Infrastructure
Host --> Domain
Presentation --> Application : 执行命令
Presentation --> Domain : 格式化图形
Application --> Domain : 操作文档
Application --> Repository
Infrastructure ..|> Repository
Infrastructure --> Domain : 解析和序列化
@enduml
```
![Phase 1 模块依赖图](phase2/diagrams/phase-1-dependencies.svg)

**Phase 2**。命令分发和帮助共用注册表，创建与读回共用提供者，显示与保存消费图形的只读描述。属性处理和行尾标签分别在编辑与格式化入口挂接。插件依赖内核公开契约，代码和配置两条装配路径都由宿主管理。[详细类图与时序](phase2/architecture.md)

```plantuml
@startuml
skinparam componentStyle rectangle
component "Host\nmain.ts / loadPluginConfig / PluginManager" as Host
package Presentation {
  component "CommandRegistry / TreeFormatter" as CLI
  interface "CliCommand" as CommandContract
}
package Application {
  component "EditorSession / CommandHistory\nAttributeRegistry / TreeDecoratorRegistry" as Session
  interface "DocumentRepository" as Repository
  interface "TreeDecorator / AttributeHandler" as ApplicationContracts
}
package Domain {
  component "Document / ShapeFactory" as Model
  interface "ShapeProvider" as ShapeContract
}
component "Infrastructure\nSvgFileRepository / SvgParser / SvgSerializer" as Infrastructure
component "默认实现与可选插件" as Plugins
component "插件公共入口\nplugin-api.ts" as API
Host --> CLI
Host --> Session
Host --> Infrastructure
Host --> Model
Host --> Plugins : 装配与激活
Plugins ..> API : 使用公开契约
API ..> CommandContract : 导出
API ..> ApplicationContracts : 导出
API ..> ShapeContract : 导出
CLI --> Session : 编辑入口与树装饰
CLI --> Model : 只读描述
Session --> Model : 操作文档
Session --> Repository
Infrastructure ..|> Repository
Infrastructure --> Model : 通过工厂读回
CLI ..> CommandContract : 命令分发
CLI ..> ApplicationContracts : 追加树标签
Session ..> ApplicationContracts : 属性处理与基线
Model ..> ShapeContract : 构造与读回
@enduml
```
![Phase 2 模块依赖图](phase2/diagrams/phase-2-dependencies.svg)

`CommandHistory` 只在一次编辑成功后推进历史栈。`Document` 和 `ShapeCollection` 继续维护全局 ID、单父节点和候选树校验。`box` 通过 `ContainerShape` 复用 Composite 的递归移动能力，再声明自身的子节点约束。扩展发生在注册表与公开契约处，图形包和命令包可以独立新增。

## 4. 扩展点清单

| 接口与职责 | 内核调用位置 | 实现 | 禁用可选插件后的行为 |
| --- | --- | --- | --- |
| `ShapeProvider` 提供创建参数、构造与 SVG 读回 | `ShapeFactory.ts` 的 `create`、`readSvg`，分别由 `EditorSession.ts` 的 `create` 和 `SvgParser.ts` 的 `parse` 使用 | 六个 `BuiltinShapeProvider` 实例提供 `rect`、`circle`、`ellipse`、`line`、`text`、`g`，`BoxProvider` 提供 `box` | 继续支持六种内置图形。`create box` 报未知类型，带 box 标记的 `<g>` 降级为普通分组。 |
| `CliCommand` 提供一条 CLI 命令的执行、参数规则与帮助 | `CommandDispatcher.ts` 的 `dispatch` 调用 `execute`，`CommandRegistry.ts` 的 `helpLines` 调用 `help` | `BuiltinCommand`、`StatsCommand`、`DirCommand` | 原有命令与帮助保留。执行缺失的命令报 `error: unknown command: <name>`。 |
| `TreeDecorator` 给结构树的行尾追加标签 | `TreeFormatter.ts` 的 `decorate` 调用 `label`，`TreeDecoratorRegistry.ts` 的 `baseline` 通知基线变化 | `BoxTreeLabel`、`ModifiedStar` | 直接返回 Phase 1 格式的树行。 |
| `AttributeHandler` 定义特定图形属性的修改语义 | `EditorSession.ts` 的 `attributeKind`、`set` 查找处理器，`SetPluginAttributeCommand.ts` 的 `apply` 调用 `handler.apply` | `BoxAttributeHandler` 的 `box-fill`、`box-label` 两个实例 | 使用原来的属性规则，例如矩形的 `fill` 可设，`label` 报 `error: unknown attribute: label`。 |

课程中的命令扩展点在代码里叫 `CliCommand`，负责终端分发。编辑历史里的 `Command` 封装一次可撤销操作。四类扩展都从 `src/plugin-api.ts` 对外提供。[公开接口](../src/plugin-api.ts)

同类重名统一报告 `error: duplicate registration: <category>/<name>`。各扩展点还处理以下契约错误。

| 扩展点 | 违约时的行为 |
| --- | --- |
| `ShapeProvider` | 重复 SVG 映射报 `duplicate SVG shape mapping: <tag>[/<kind>]`。返回对象若不符合 ID、类型、SVG 标识或挂接约束，报 `invalid shape from provider: <type>`。 |
| `CliCommand` | `execute` 抛出的参数或运行错误以 `error: <reason>` 输出，REPL 继续接收命令。 |
| `TreeDecorator` | 非字符串或带换行的标签报 `invalid tree label: <name>`。基线回调异常单独报告 `error: tree decorator failed to update baseline: <name>`。 |
| `AttributeHandler` | 重复的图形类型与属性键也按重复注册拒绝。执行失败恢复已修改的对象，保留 undo/redo 历史，报告原错误。 |

## 5. 插件行为与设计决策

### 命令插件与目录适配器

`stats` 从画布子节点按文档顺序深度优先遍历，叶子按类型首次出现顺序计数，`g` 和 `box` 只计入容器数。`dir` 读取启动进程的工作目录，在初始化 SVG 之前也可用。它只列直接子项，包含隐藏项，目录在文件之前且组内按名称稳定排序。符号链接标为 `[LINK]` 且不跟随，其他特殊项标为 `[OTHER]`。两条命令都不写入编辑历史。[stats](../plugins/stats/README.md) · [dir](../plugins/dir/README.md)

`DirCommand` 是 Adapter 模式中的 Client。它调用 Target `DirectoryReader.list(path)`，接收统一的目录项。Adapter `NodeDirectoryReader` 把 Adaptee `fs.readdirSync` 和 `Dirent` 转为目录项，命令据此排序及格式化。两种装配都从同一插件入口构造这组对象。测试可注入 `DirectoryReader` 替身验证空目录、隐藏项、排序及失败，也可用真实适配器读取固定的临时目录。[目录适配器测试](../tests/integration/dir-plugin.test.ts)

### 属性事务与 box 读回

**属性契约（ADR 0002）**。处理器以稳定名称注册，派发使用 `(shapeType, attributeName)`，两种键都拒绝重复。处理器读取目标的只读视图，通过事务接口写入属性。框架在第一次写入对象前记录旧状态，成功时保存最终状态，整个 `set` 只入栈一次。修改中途失败时按相反顺序恢复原对象，undo/redo 栈保持原样。重做恢复最终快照。[属性事务 ADR](phase2/adr/0002-attribute-transaction.md)

**box 语义（ADR 0004）**。`create box n1 120 100 160 60 "开始"` 创建容器和两个子部件 `n1-rect`、`n1-label`。`set n1 fill #f5a623` 写入内部矩形，`set n1 label "开始处理"` 写入内部文字，两条命令各自可撤销和重做。结构校验拒绝 ID 冲突、直接删除或移走必要部件，并允许嵌套、整体移动或删除。保存为带 `data-kind="box"` 的 `<g>`。装有插件时，缺失或类型错误的必要部件使整个读入失败。关闭插件时按普通 `g` 读回，重复 ID 在两种情况下都拒绝。[box 读回与保护 ADR](phase2/adr/0004-box-read-and-protection.md)

### 树标签的 dirty 语义

**保存基线（ADR 0005）**。`modified-star` 比较当前内容与最近一次成功保存的基线。新建或读入文档时以初始内容建基线，新建节点当即标记，撤销回到保存状态时清除标记。子节点的变化会向祖先容器和画布行传播。基线与缓存由装饰器实例持有。渲染器按注册顺序拼接标签，根配置先装 box 再装 `modified-star`，所以变化中的 box 可显示为 `g#n1 (box) *`。[dirty 语义 ADR](phase2/adr/0005-modified-star.md)

## 6. 两种装配与加载契约

| 方式 | 接入方法 | 启动命令 |
| --- | --- | --- |
| A · 代码 | 在组合根 `src/main.ts` 的 `codePlugins` 登记包目录，重建后按 `--commands` 顺序选用。 | `npm run cli -- --commands stats,dir,box,modified-star` |
| B · 配置 | 安装插件并在 `plugins.config.json` 增加条目。加载器动态解析模块。 | `npm run cli -- --config plugins.config.json` |

下面的配置启用 `stats` 和 `box`，跳过 `dir`。`module` 可以是包名，也可以是相对于配置文件目录的路径。`enabled` 默认开启。可选的 `options` 接受 JSON 值，传入 `activate(context, options)`。代码方式通过传给 `PluginManager.activate` 的对象设置同一选项字段。仓库根配置的四个插件均未传入选项。

```json
{
  "plugins": [
    { "module": "@svgframe/plugin-stats" },
    { "module": "./plugins/dir", "enabled": false },
    { "module": "@svgframe/plugin-shape-box" }
  ]
}
```

插件模块默认导出带 `activate` 的对象，由各包 `package.json` 的 `contributes` 声明注册项。以 box 为例，`shapes` 声明 `box`，`attributes` 声明 `box-fill` 与 `box-label`，`decorators` 声明 `box-type-label`，缺省的 `commands` 视为空列表。[box 插件清单](../plugins/box/package.json) · [仓库根配置](../plugins.config.json)

**校验时机（ADR 0003）**。两条装配路径都交给 `PluginManager.activate`。宿主先复制四类注册表并运行插件激活，再按类别核对实际新增名称与清单。全部通过后一次发布，任一步失败都丢弃该插件的暂存贡献，保留先前插件并继续加载。顶层模块缺失、缺少默认导出、清单不匹配及激活失败各有独立诊断。模块求值与依赖失败归入加载失败，非法配置报 `error: invalid plugin config` 并启动默认能力。[注册校验 ADR](phase2/adr/0003-plugin-registration.md) · [具体错误测试](../tests/integration/plugin-framework.test.ts)

## 7. 验收与交付

```sh
npm test
bash doc/transcript/verify-phase2.sh
npm run test:host -w svg-file-tools -- badge
npm run test:host -w svg-file-tools -- outline
```

宿主测试需先完成第 2 节的扩展构建。CLI 回放覆盖 Phase 1 §6 基础会话、§6.1 的 box 版本 B，以及 `stats` 和 `dir`。每组在相同工作目录、插件顺序和输入下对比 A/B 的输出字节。基础会话关闭所有可选插件，并与从 `final` 捕获的终端输出和 SVG 比较。`dir` 的回放目录内容固定，日志写在目录外。[回放输入、预期和说明](transcript/README.md)

| 验收内容 | 仓库证据与状态 |
| --- | --- |
| VSCode 标记、定位、更新和容错 | 两张实机截图已核对，`badge` 和 `outline` 宿主用例均通过。 |
| CLI 回归、插件独立测试、加载失败和回滚 | 22 个测试文件、184 个测试全部通过。三组 CLI 回放逐字节匹配。[终验结果与截图](phase2/delivery.md#最终运行验收) |
| box 接入的零侵入差异 | A 为 `8389563`，在已有运行源码中仅修改 `src/main.ts`。B 为 `d2e6a73`，在新增插件后通过配置接入，已有运行源码差异为空。两者共享同一个父提交。 |
| `docs/metrics/` | 脚本从 Git 提取源码，按内核、装配处、插件统计行数与圈复杂度，列出文件职责。VSCode 单列。最终报告以 `aaf34e5` 为源码目标，待打 `p2` 后重算并核对正文。 |
| 过程与发布 | 保留框架、命令插件、box、标签等过程提交。收尾提交验收后在同一远程仓库发布 `p2`，保留 `final`。 |

协作复核中，SVG 文件标记增加了文件类型检查，以排除同后缀目录。命令回放基准保留 `final` 实际输出的 `updated back`，用于检测重构后的差异。加载事务增加了对被插件自行捕获的重复注册错误的检查，防止暂存贡献意外发布。[复核记录](phase2/review.md) · [需求追踪矩阵](phase2/traceability.md)

交付页记录终验结果，并给出提交、标签、指标核对和推送命令。box 的历史接入依据与回放步骤单独保留。[box A/B 差异与历史回放](phase2/box-assembly.md) · [指标生成说明](../docs/metrics/README.md) · [最终指标报告](../docs/metrics/p2.md) · [最终验收与发布](phase2/delivery.md)
