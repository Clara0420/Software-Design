# SVG Editor 代码指标

基准：`d5d4efb1915c362c2ab8035dd42115ada8830310`。目标：`444f76ffc1b35d9498fd760abdac45d014a9c67b`。

| 范围 | 旧行数 | 新行数 | 行数差 | 旧复杂度 | 新复杂度 | 复杂度差 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 内核 | 2128 | 1949 | -179 | 729 | 590 | -139 |
| 装配处 | 8 | 272 | 264 | 1 | 86 | 85 |
| 插件 | 0 | 594 | 594 | 0 | 255 | 255 |
| CLI 合计 | 2136 | 2815 | 679 | 730 | 931 | 201 |
| VSCode | 0 | 112 | 112 | 0 | 21 | 21 |

## 目标版本文件职责

| 分类 | 文件 | 职责 | 行数 | 复杂度 |
| --- | --- | --- | ---: | ---: |
| VSCode | `extensions/vscode-svg/src/SvgDocumentSymbolProvider.ts` | VSCode 提供者与解析 | 20 | 6 |
| VSCode | `extensions/vscode-svg/src/SvgFileDecorationProvider.ts` | VSCode 提供者与解析 | 20 | 6 |
| VSCode | `extensions/vscode-svg/src/SvgOutlineParser.ts` | VSCode 提供者与解析 | 59 | 8 |
| VSCode | `extensions/vscode-svg/src/extension.ts` | VSCode 提供者与解析 | 13 | 1 |
| 内核 | `src/application/CommandHistory.ts` | 应用操作、历史与扩展契约 | 46 | 8 |
| 内核 | `src/application/EditorSession.ts` | 应用操作、历史与扩展契约 | 175 | 41 |
| 内核 | `src/application/commands/AddToCommand.ts` | 应用操作、历史与扩展契约 | 28 | 6 |
| 内核 | `src/application/commands/Command.ts` | 应用操作、历史与扩展契约 | 4 | 0 |
| 内核 | `src/application/commands/CreateCommand.ts` | 应用操作、历史与扩展契约 | 25 | 5 |
| 内核 | `src/application/commands/DeleteCommand.ts` | 应用操作、历史与扩展契约 | 24 | 5 |
| 内核 | `src/application/commands/EditResult.ts` | 应用操作、历史与扩展契约 | 35 | 0 |
| 内核 | `src/application/commands/GroupCommand.ts` | 应用操作、历史与扩展契约 | 30 | 5 |
| 内核 | `src/application/commands/MoveCommand.ts` | 应用操作、历史与扩展契约 | 25 | 5 |
| 内核 | `src/application/commands/ReorderCommand.ts` | 应用操作、历史与扩展契约 | 28 | 6 |
| 内核 | `src/application/commands/ScaleCommand.ts` | 应用操作、历史与扩展契约 | 24 | 5 |
| 内核 | `src/application/commands/SetCommand.ts` | 应用操作、历史与扩展契约 | 24 | 5 |
| 内核 | `src/application/commands/SetPluginAttributeCommand.ts` | 应用操作、历史与扩展契约 | 76 | 31 |
| 内核 | `src/application/commands/UngroupCommand.ts` | 应用操作、历史与扩展契约 | 27 | 5 |
| 内核 | `src/application/extensions/AttributeHandler.ts` | 应用操作、历史与扩展契约 | 22 | 0 |
| 内核 | `src/application/extensions/AttributeRegistry.ts` | 应用操作、历史与扩展契约 | 23 | 4 |
| 内核 | `src/application/extensions/DocumentView.ts` | 应用操作、历史与扩展契约 | 39 | 2 |
| 内核 | `src/application/extensions/NamedRegistry.ts` | 应用操作、历史与扩展契约 | 18 | 8 |
| 内核 | `src/application/extensions/TreeDecorator.ts` | 应用操作、历史与扩展契约 | 14 | 0 |
| 内核 | `src/application/extensions/TreeDecoratorRegistry.ts` | 应用操作、历史与扩展契约 | 25 | 8 |
| 内核 | `src/application/ports/DocumentRepository.ts` | 应用操作、历史与扩展契约 | 12 | 0 |
| 内核 | `src/domain/ContainerShape.ts` | 领域模型与图形契约 | 47 | 27 |
| 内核 | `src/domain/Document.ts` | 领域模型与图形契约 | 131 | 50 |
| 内核 | `src/domain/Shape.ts` | 领域模型与图形契约 | 131 | 49 |
| 内核 | `src/domain/ShapeCollection.ts` | 领域模型与图形契约 | 117 | 47 |
| 内核 | `src/domain/ShapeDescription.ts` | 领域模型与图形契约 | 13 | 0 |
| 内核 | `src/domain/ShapeFactory.ts` | 领域模型与图形契约 | 129 | 56 |
| 内核 | `src/domain/ShapeProvider.ts` | 领域模型与图形契约 | 39 | 0 |
| 内核 | `src/domain/TreeChange.ts` | 领域模型与图形契约 | 39 | 12 |
| 内核 | `src/extensions/Plugin.ts` | 公共扩展接口 | 17 | 0 |
| 装配处 | `src/host/PluginManager.ts` | 启动装配与加载 | 106 | 29 |
| 装配处 | `src/host/PluginManifest.ts` | 启动装配与加载 | 36 | 17 |
| 装配处 | `src/host/createBuiltinCommandRegistry.ts` | 启动装配与加载 | 11 | 1 |
| 装配处 | `src/host/createBuiltinShapeFactory.ts` | 启动装配与加载 | 8 | 2 |
| 装配处 | `src/host/loadPluginConfig.ts` | 启动装配与加载 | 81 | 29 |
| 内核 | `src/infrastructure/SvgFileRepository.ts` | SVG 读写 | 35 | 8 |
| 内核 | `src/infrastructure/svg/SvgParser.ts` | SVG 读写 | 184 | 71 |
| 内核 | `src/infrastructure/svg/SvgSerializer.ts` | SVG 读写 | 46 | 17 |
| 装配处 | `src/main.ts` | 启动装配与加载 | 30 | 8 |
| 内核 | `src/plugin-api.ts` | 公共扩展接口 | 10 | 0 |
| 插件 | `src/plugins/builtin-shapes/BuiltinShapeProvider.ts` | 扩展实现 | 17 | 4 |
| 插件 | `src/plugins/builtin-shapes/Circle.ts` | 扩展实现 | 61 | 25 |
| 插件 | `src/plugins/builtin-shapes/Ellipse.ts` | 扩展实现 | 66 | 29 |
| 插件 | `src/plugins/builtin-shapes/Group.ts` | 扩展实现 | 8 | 3 |
| 插件 | `src/plugins/builtin-shapes/Line.ts` | 扩展实现 | 69 | 27 |
| 插件 | `src/plugins/builtin-shapes/Rectangle.ts` | 扩展实现 | 67 | 29 |
| 插件 | `src/plugins/builtin-shapes/TextShape.ts` | 扩展实现 | 60 | 24 |
| 插件 | `src/plugins/builtin-shapes/providers.ts` | 扩展实现 | 28 | 7 |
| 内核 | `src/presentation/cli/CliCommand.ts` | CLI 交互、注册与格式化 | 8 | 0 |
| 内核 | `src/presentation/cli/CommandDispatcher.ts` | CLI 交互、注册与格式化 | 17 | 4 |
| 内核 | `src/presentation/cli/CommandParser.ts` | CLI 交互、注册与格式化 | 59 | 22 |
| 内核 | `src/presentation/cli/CommandRegistry.ts` | CLI 交互、注册与格式化 | 13 | 4 |
| 内核 | `src/presentation/cli/REPL.ts` | CLI 交互、注册与格式化 | 28 | 8 |
| 插件 | `src/presentation/commands/BuiltinCommand.ts` | 扩展实现 | 16 | 4 |
| 插件 | `src/presentation/commands/BuiltinCommands.ts` | 扩展实现 | 202 | 103 |
| 内核 | `src/presentation/formatters/EditResultFormatter.ts` | CLI 交互、注册与格式化 | 42 | 21 |
| 内核 | `src/presentation/formatters/HelpFormatter.ts` | CLI 交互、注册与格式化 | 5 | 2 |
| 内核 | `src/presentation/formatters/ShowFormatter.ts` | CLI 交互、注册与格式化 | 20 | 8 |
| 内核 | `src/presentation/formatters/TreeFormatter.ts` | CLI 交互、注册与格式化 | 85 | 30 |
| 内核 | `src/presentation/formatters/shapeFormatting.ts` | CLI 交互、注册与格式化 | 10 | 5 |
