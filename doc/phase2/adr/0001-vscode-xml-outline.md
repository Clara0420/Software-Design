# ADR 0001 · VSCode Outline 使用独立 XML 解析

- 状态：已采用
- 范围：Phase 2 A.2

VSCode 需要把当前编辑缓冲区中的通用 SVG XML 树映射到可以跳转的 `DocumentSymbol`。CLI 的 XML 解析服务于编辑器模型，读取范围受图形注册限制，要求画布宽高，必要时补 ID，且不存储源码位置。把通用解析、源码位置和临时无效文档都加进 CLI 读回，会扩大受保护的 Phase 1 行为边界。

扩展在独立 workspace 中使用 `saxes` 的公开标签事件和 UTF-16 `position`。扩展自己的解析类构造临时层级树，文档符号提供者执行 VSCode 位置转换。语法不完整时丢弃整次解析结果；修复后的缓冲区由下一次原生符号请求重新解析。两个解析器各自只负责对应的入口，扩展依赖仅在自己的 workspace 声明。其第三方声明检查的兼容选项也限于扩展 workspace。

代价是增加 `saxes` 和它的传递依赖。收益是大纲可显示 CLI 尚不支持的 XML 元素，保留无 ID 情形，并准确映射完整元素范围和标签选择范围。验证使用真实 VSCode 文档符号命令，覆盖嵌套、无 ID、名字空间、实体、注释、CDATA、跨行标签、未保存编辑、异常和恢复。解析器的公开事件契约参见 [saxes 源码文档](https://github.com/lddubeau/saxes)。
