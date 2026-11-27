# SVG File Tools

在 VSCode Explorer 中为 SVG 文件显示 `[]`。用仓库的 [演示目录](example) 可以同时查看 `example.svg`、普通文件 `plain.txt` 和目录 `folder.svg`。

在仓库根目录用 Node 24 和 npm 安装并构建：

```sh
npm ci
npm run build -w svg-file-tools
```

使用支持扩展调试的桌面 VSCode 打开 Extension Development Host：

```sh
code --extensionDevelopmentPath="$PWD/extensions/vscode-svg" "$PWD/extensions/vscode-svg/example"
```

若 macOS 尚未设置 `code` 命令，可用 `/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code` 代替。普通开发窗口里的扩展和设置可能也出现在开发宿主，复现实验时可给宿主指定独立的 `--user-data-dir` 和 `--extensions-dir`。

文件标记的宿主测试会复制演示目录并使用独立临时配置。在 macOS 默认位置以外安装 VSCode 时，将 `VSCODE_EXECUTABLE` 指向桌面可执行文件：

```sh
npm run test:host -w svg-file-tools -- badge
```

## Explorer 文件标记

扩展在 `onStartupFinished` 激活，向 `window.registerFileDecorationProvider` 注册一个 `SvgFileDecorationProvider` 并把注册句柄交给扩展的订阅集合。VSCode 负责文件树、渲染和回调时机。提供者检查后缀，用 `workspace.fs.stat` 确认资源是文件，再返回不向父目录传播的 `FileDecoration`。后缀匹配忽略大小写。文件系统查询失败或请求取消时返回无装饰。

这与 Decorator 模式共有为已有对象附加表现的目的。经典 Decorator 包装组件并实现同一组件接口。这里原文件 URI 与 Explorer 项都归 VSCode 所有，扩展返回一份额外的显示数据，VSCode 把它和原项组合。Adapter 的对应关系在提供者的接口边界：VSCode 通过 `FileDecorationProvider` 传入 URI 与取消令牌，提供者把文件名和 `FileStat` 转换成宿主能显示的 `FileDecoration`。文件系统访问由 VSCode 的统一接口提供，扩展只依赖该接口和装饰接口。

手工验收时展开 Explorer，确认只有 `example.svg` 右侧出现 `[]`。宿主测试另外核对缺失 URI、取消、文件内容字节一致和父目录不传播。接口参见 [VSCode 扩展 API](https://code.visualstudio.com/api/references/vscode-api#FileDecorationProvider)。

## 原生 Outline

在开发宿主里把 `example.svg` 打开为文本，展开 Explorer 下方的 **Outline**。如已安装预览扩展，可以通过 **Reopen Editor With… → Text Editor** 打开源码。大纲包含 `svg → g#flow → g#node → rect#start / text`，也能显示 CLI 模型未支持的 `path#edge`。点 `rect#start` 会定位到第 4 行。将 ID 从 `start` 改成 `updated`，无需保存就会更新对应节点。临时删掉一个闭合标签，大纲清空；恢复正确 XML 后重新显示。

`SvgDocumentSymbolProvider` 按 SVG 文件路径注册。VSCode 决定何时为 Outline 请求符号、刷新和导航。提供者每次读取当前 `TextDocument` 文本，由 `SvgOutlineParser` 使用 `saxes` 解析生成层级和源码偏移。提供者用 `positionAt` 把 UTF-16 偏移转换成编辑器位置。符号的 `range` 覆盖整个元素，`selectionRange` 指向开始标签的名称。XML 不完整时返回空列表，后续请求会重新解析当前内容。扩展从未据此修改源文件。

Phase 1 的解析器适合 CLI 的受限读回。它要求画布尺寸，只接受已登记形状，还会给无 ID 元素分配 ID，且不保留源码位置。领域模型是可编辑 SVG 树，既不能保留任意 XML 元素，也不适合提供行列信息。已有遍历可作为层级遍历的参考，但针对 CLI 图形类型与格式化器，无法直接消费本扩展的 XML 层级。扩展以独立 XML 解析实现这个边界，具体取舍见 [ADR](../../doc/phase2/adr/0001-vscode-xml-outline.md)。

```sh
npm run test:host -w svg-file-tools -- outline
```

测试从真实宿主的 [文档符号命令](https://code.visualstudio.com/api/references/commands) 获取原生大纲所用的数据，并核对源位置。基线观察、异常输入及恢复结果见[验收记录](../../doc/phase2/vscode-verification.md)。
