# Phase 2 需求追踪矩阵

编号来自 [Phase 2 课程要求](../../requirements/phase_cli_2.md)。各阶段完成时填入实际实现的文件与函数、测试名或实机证据、验证结果及相关提交。表中「待实现」后的测试是计划，只有执行过的项目才能标记通过。最终全量测试、回放和宿主验证的结果见 [终验截图](delivery.md#最终运行验收)。

| ID | 要求 | 实现或交付证据 | 测试或验收 | 结果 |
| --- | --- | --- | --- | --- |
| P1-REG | Phase 1 命令、状态、错误、SVG、历史兼容 | 原四层源码和 [`final` 回放基准](../transcript/README.md) | 原有 156 个测试与 [§6 逐字节回放](../../tests/integration/phase1-regression.test.ts) | 关闭可选插件的基础回放与 `final` 的终端输出及 SVG 逐字节匹配 |
| A.1 | 仅 SVG 文件有 Explorer 的 `[]` 装饰，文件不变 | [SvgFileDecorationProvider.provideFileDecoration](../../extensions/vscode-svg/src/SvgFileDecorationProvider.ts)；[activate](../../extensions/vscode-svg/src/extension.ts) | [真实宿主测试](../../extensions/vscode-svg/test/host/badge.ts)：文件、目录、缺失、取消及字节不变 | 宿主测试通过，[实机截图](screenshots/vscode-badge.png)已核对 |
| A.2a | 原生 Outline 显示根、嵌套和叶，有 ID 时显示 `标签#id`，支持定位 | [SvgDocumentSymbolProvider.provideDocumentSymbols](../../extensions/vscode-svg/src/SvgDocumentSymbolProvider.ts)；[原生基线](vscode-verification.md) | [outline 宿主测试](../../extensions/vscode-svg/test/host/outline.ts) 验证层级、无 ID、标签选择和元素范围 | 宿主测试通过，[定位截图](screenshots/vacode-outline.png)已核对 |
| A.2b | 编辑后更新；XML 不完整不崩溃 | [SvgOutlineParser.parse](../../extensions/vscode-svg/src/SvgOutlineParser.ts)；提供者读取当前文档 | [outline 宿主测试](../../extensions/vscode-svg/test/host/outline.ts) 在同一未保存文档中编辑、损坏和修复 | 宿主测试通过 |
| A.3 | 扩展源码、启动步骤、样例及截图；注册回调、Decorator/Adapter、CLI 复用分析 | [扩展 README、示例与运行方式](../../extensions/vscode-svg/README.md)；[解析 ADR](adr/0001-vscode-xml-outline.md)；[验收记录](vscode-verification.md) | 真实宿主数据与设计复核，补拍 Explorer 和 Outline | 源码、样例、说明、两张截图及宿主测试已齐备 |
| 1-S | ShapeProvider 负责创建和读回；六种旧图形注册；图形自由接入 | [ShapeProvider 实现清单](shape-providers.md) | [测试提供者](../../tests/integration/shape-provider.test.ts) 覆盖注册、创建、显示、读回、缺省和容器约束；Phase 1 回归核对默认装配 | 图形提供者测试与默认装配回归通过 |
| 1-C | CLI Command 注册、分发、可扩展 help | [命令注册表与默认命令](cli-framework.md) | 插件命令启用前后、help、参数校验和 redo 保留 | 命令注册、分发和原有历史回归通过 |
| 1-T | TreeDecorator 追加行尾标签 | [树标签契约与渲染入口](cli-framework.md) | 根、子树、普通节点行及冻结基线；逐字节回归 | 标签注册与无标签基线回归通过 |
| 1-A | AttributeHandler 注册、调用和默认处理 | [属性注册与事务](cli-framework.md) | 重复联合键、失败回滚、原对象、整步撤销重做和 fallback | 属性派发、缺省处理及事务测试通过 |
| 1-D | 四个内核接口或抽象类，类式插件，公开依赖边界和默认装配 | [扩展入口与宿主装配](cli-framework.md) | 默认能力及公开依赖边界 | 静态依赖边界已核对，默认装配回归通过 |
| 1-Doc | 扩展点清单列出职责、调用文件/函数、实现、禁用行为和异常 | [扩展点清单](cli-framework.md) | 核对调用点和默认/报错行为 | 框架清单已更新 |
| 2.1 | stats 深度优先，首次出现顺序，按叶/容器计数，不进历史 | [stats](../../plugins/stats/README.md) | [统计用例](../../tests/integration/stats-plugin.test.ts)、[双装配回放](../../tests/integration/command-plugins.test.ts) | 独立统计测试与命令回放通过 |
| 2.2 | dir 语法、实际 cwd、直接项、隐藏项、稳定排序与输出；空目录和错误可恢复 | [dir](../../plugins/dir/README.md) | [替身和真实临时目录](../../tests/integration/dir-plugin.test.ts) | 替身及真实目录适配器测试通过 |
| 2.3 | 两个独立命令包分别启停；dir 适配器、真实 FS、无文档和状态保护 | [独立命令插件及装配](command-plugins.md) | [双装配回放与只读状态](../../tests/integration/command-plugins.test.ts)，接入差异另查 Git | 启停、文档和历史状态保护及双装配回放通过 |
| 3.2–3.3 | 属性命中优先、冲突规则和公开契约 | [属性事务 ADR](adr/0002-attribute-transaction.md)；`EditorSession.attributeKind/set` | 失败不 fallback，重复联合键不覆盖；ADR 记录目标访问与事务 | 冲突拒绝和原属性规则回退测试通过 |
| 3.4 | 单次 set 是一个撤销单元；部分修改后回滚文档和历史 | [属性事务实现](../../src/application/commands/SetPluginAttributeCommand.ts)；[框架测试](../../tests/integration/plugin-framework.test.ts)；[box 测试](../../tests/integration/box-plugin.test.ts) | 多对象成功与部分失败，验证对象引用和 undo/redo；box 两属性分别撤销重做 | 单步撤销重做及部分写入失败后的回滚测试通过 |
| 4-C | box 复合创建、派生 ID、嵌套、移动、删除、拒绝解组 | [BoxShape / BoxProvider](../../plugins/box/README.md) | [独立 box 会话](../../tests/integration/box-plugin.test.ts)覆盖构造、嵌套、派生冲突和结构保护 | box 创建、结构保护和嵌套测试通过 |
| 4-IO | box SVG 往返；缺插件降级；损坏 box 或重复 ID 原子拒绝 | [读回 ADR](adr/0004-box-read-and-protection.md) | [箱体往返、普通分组退化和损坏拒绝](../../tests/integration/box-plugin.test.ts) | 读回、降级与原子拒绝测试通过 |
| 4-Git | box 接入不改内核或既有插件 | [A/B 接入边界](box-assembly.md) | 同父差异和 §6.1 双回放脚本 | A/B 已提交，同父与零侵入差异已核对 |
| 5 | 两标签并存、实例状态、按注册序；dirty 内容比较和祖先传播 | [modified-star](../../plugins/modified-star/README.md)；[dirty ADR](adr/0005-modified-star.md) | [状态机和双装配用例](../../tests/integration/modified-star.test.ts) | 标签并存与 dirty 状态机测试通过 |
| 6-Load | A/B 共用注册、清单及回滚；动态加载、路径、启停、options | [共享装配和配置](cli-framework.md) | [框架用例](../../tests/integration/plugin-framework.test.ts)覆盖两种入口、options 和相对路径、包名 | 双装配路径、选项和解析测试通过 |
| 6-Errors | 四类明确报错，重复、非法配置、模块求值和依赖失败；撤销后继续 | [PluginManager 与配置加载](cli-framework.md) | [真实 CLI 进程用例](../../tests/integration/plugin-framework.test.ts)覆盖六条诊断和失败后继续 | 加载失败的诊断、回滚与继续加载测试通过 |
| 6-Diff | A 仅一个旧顶层装配源码有修改；B 的已有运行源码无变化 | [box 接入提交](box-assembly.md)，A `8389563`、B `d2e6a73` | 核实注册入口与路径，记录同父 A/B 的全量及限定 diff | 验证同父 `4b851a0`；A 只改 `src/main.ts`，B 无已有运行源码改动 |
| 6-Bytes | A/B 三组回放逐字节一致，禁用可选插件对照 final | [三组逐字节回放](../transcript/verify-phase2.sh)，[基础预期](../transcript/README.md) | §6 基础、§6.1 版本 B 和新增命令，固定同一 cwd 并将日志写到 cwd 外 | 主线三组 CLI 回放逐字节匹配 |
| 7-Docs | README、装配/模式、前后 PlantUML、≥3 ADR、AI 检查证据 | [交付入口](../README.md)、[架构](architecture.md)、[复核](review.md)、五条 ADR | 核对文档与最终代码及演示一致 | 已核对架构渲染图、两张实机截图与终验结果链接 |
| 7-Metrics | 首次指标随框架；脚本按 `final` 与 `p2` 生成行数、文件职责与复杂度增量 | [脚本](../../docs/metrics/report.mjs)、[框架报告](../../docs/metrics/framework.md)、[最终源码报告](../../docs/metrics/p2.md) | 打标后核对源码并重新生成，逐行比较报告正文 | 仓库已包含两份报告，`p2` 复算待打标后执行 |
| 7-Git | 六个过程节点；同一远程仓库；最终标签 `p2` | [过程提交与验收顺序](delivery.md) | 核对提交节点、演示分支、远程和旧标签位置 | 本地已有前序过程提交，最终提交和发布待执行 |
