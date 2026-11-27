# stats

按当前画布的子节点顺序深度优先统计。叶子按类型首次出现顺序输出，所有容器单独计数，SVG 根不计入。命令只读文档快照，不进入编辑历史。参数多于零时报 `usage: stats`。

从仓库根启动时可用 `npm run cli -- --commands stats`。也可以在配置的 `plugins` 数组中指定 `{"module":"@svgframe/plugin-stats"}`，再用 `--config <文件>` 启动。同一入口实例通过命令扩展点注册。
