# dir

在仓库根目录运行 `npm run cli -- --commands dir`，或在配置中使用 `{"module":"@svgframe/plugin-dir"}`。可单独启用。无参数、未初始化文档也可用。读取目标始终是 CLI 进程当前目录，执行 `read` 或 `save` 不更换该目录。

`DirCommand` 是适配器模式的 Client，只理解 Target 接口 `DirectoryReader.list` 和标准化的目录项。Adapter `NodeDirectoryReader` 将 Adaptee（Node 的 `fs.readdirSync` 和 `Dirent`）转换成标准化结果。插件入口在两种装配中都构造相同命令和适配器。测试可替换接口以及当前目录取得方式。

只列直接子项，包含隐藏项。依次输出 `[DIR]`、`[FILE]`、`[LINK]` 和 `[OTHER]`，标记后两个空格，每组按名称 UTF-16 代码单元升序排列。符号链接不跟随。名称里的 CR/LF 以转义形式显示，以保持一项一行。空目录输出 `(empty directory)`，访问失败报告路径，后续命令可以继续执行。
