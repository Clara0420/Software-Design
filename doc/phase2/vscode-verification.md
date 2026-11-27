# VSCode 实践验收

使用 VSCode 1.148.0（macOS ARM64），临时用户配置、空的用户扩展目录和演示文件副本。宿主测试通过官方的 `--extensionDevelopmentPath`、`--extensionTestsPath` 运行。从无本扩展的宿主调用 `vscode.executeDocumentSymbolProvider` 时，样例 SVG 的语言是 `xml`，返回 0 个符号。该命令读取的是原生 Outline 所用的符号数据。

| 验证项 | 已运行证据 | 结果 |
| --- | --- | --- |
| Explorer 标记 | [badge 宿主测试](../../extensions/vscode-svg/test/host/badge.ts)；先测未实现标记，再测实现 | 扩展启动激活，SVG 返回 `[]`，普通文件、同后缀目录、缺失资源及已取消查询均无标记，文件字节不变，标记不传播。[Explorer 实机截图](screenshots/vscode-badge.png)。 |
| Outline 结构与定位 | [outline 宿主测试](../../extensions/vscode-svg/test/host/outline.ts) 调用注册后的原生符号接口 | 根、组、子组、任意 SVG 叶元素和无 ID 节点都可见于符号数据；`rect#start` 选择范围是第 4 行的 `rect`，元素范围覆盖完整标签。[Outline 定位实机截图](screenshots/vacode-outline.png)。 |
| 内容变化与容错 | 同一个宿主测试在未保存文档上执行 WorkspaceEdit，再查询原生符号接口 | ID 立即变化；错配标签、不完整 XML 和非 SVG 根返回空列表；修复后恢复，跨行位置、实体和无文件写入通过。 |

用户提供的开发宿主截图中，Explorer 的 `example.svg` 显示 `[]`，`plain.txt` 和 `folder.svg` 没有该标记。切换到 Text Editor 后，原生 Outline 展示嵌套结构，所选 `rect#start` 对应第 4 行源码。编辑更新、XML 暂时无效及恢复由上表的宿主测试覆盖。复现见[启动步骤](../../extensions/vscode-svg/README.md)。
