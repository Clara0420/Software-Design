# Phase 2 需求追踪矩阵

编号来自 [Phase 2 课程要求](../../requirements/phase_cli_2.md)。各阶段完成时填入实际实现的文件与函数、测试名或实机证据、验证结果及相关提交。表中「待实现」后的测试是计划，只有执行过的项目才能标记通过。

| ID | 要求 | 实现或交付证据 | 测试或验收 | 结果 |
| --- | --- | --- | --- | --- |
| P1-REG | Phase 1 命令、状态、错误、SVG、历史兼容 | 原四层源码和 [`final` 回放基准](../transcript/README.md) | 原有 156 个测试与 [§6 逐字节回放](../../tests/integration/phase1-regression.test.ts) | 基线通过：类型检查、构建、157 个测试，以及与独立构建的 `final` 比对；关闭可选插件的回归留待框架节点 |
| A.1 | 仅 SVG 文件有 Explorer 的 `[]` 装饰，文件不变 | [SvgFileDecorationProvider.provideFileDecoration](../../extensions/vscode-svg/src/SvgFileDecorationProvider.ts)；[activate](../../extensions/vscode-svg/src/extension.ts) | [真实宿主测试](../../extensions/vscode-svg/test/host/badge.ts)：文件、目录、缺失、取消及字节不变 | VSCode 1.148.0 宿主测试通过；Explorer 截图待验收 |
| A.2a | 原生 Outline 显示根、嵌套和叶，有 ID 时显示 `标签#id`，支持定位 | [SvgDocumentSymbolProvider.provideDocumentSymbols](../../extensions/vscode-svg/src/SvgDocumentSymbolProvider.ts)；[原生基线](vscode-verification.md) | [outline 宿主测试](../../extensions/vscode-svg/test/host/outline.ts) 验证层级、无 ID、标签选择和元素范围 | 宿主测试通过；点击定位截图待验收 |
| A.2b | 编辑后更新；XML 不完整不崩溃 | [SvgOutlineParser.parse](../../extensions/vscode-svg/src/SvgOutlineParser.ts)；提供者读取当前文档 | [outline 宿主测试](../../extensions/vscode-svg/test/host/outline.ts) 在同一未保存文档中编辑、损坏和修复 | 宿主测试通过 |
| A.3 | 扩展源码、启动步骤、样例及截图；注册回调、Decorator/Adapter、CLI 复用分析 | [扩展 README、示例与运行方式](../../extensions/vscode-svg/README.md)；[解析 ADR](adr/0001-vscode-xml-outline.md)；[验收记录](vscode-verification.md) | 真实宿主数据与设计复核，补拍 Explorer 和 Outline | 源码、样例、说明和宿主测试已核对；截图待验收 |
| 1-S | ShapeProvider 负责创建和读回；六种旧图形注册；图形自由接入 | [ShapeProvider 实现清单](shape-providers.md) | [测试提供者](../../tests/integration/shape-provider.test.ts) 覆盖注册、创建、显示、读回、缺省和容器约束；Phase 1 回归核对默认装配 | 实现完成；等待用户运行测试 |
| 1-C | CLI Command 注册、分发、可扩展 help | [命令注册表与默认命令](cli-framework.md) | 插件命令启用前后、help、参数校验和 redo 保留 | 实现完成，待运行测试 |
| 1-T | TreeDecorator 追加行尾标签 | [树标签契约与渲染入口](cli-framework.md) | 根、子树、普通节点行及冻结基线；逐字节回归 | 实现完成，待运行测试 |
| 1-A | AttributeHandler 注册、调用和默认处理 | [属性注册与事务](cli-framework.md) | 重复联合键、失败回滚、原对象、整步撤销重做和 fallback | 实现完成，待运行测试 |
| 1-D | 四个内核接口或抽象类，类式插件，公开依赖边界和默认装配 | [扩展入口与宿主装配](cli-framework.md) | 默认能力及公开依赖边界 | 静态核对完成，待运行测试 |
| 1-Doc | 扩展点清单列出职责、调用文件/函数、实现、禁用行为和异常 | [扩展点清单](cli-framework.md) | 核对调用点和默认/报错行为 | 框架清单已更新 |
| 2.1 | stats 深度优先，首次出现顺序，按叶/容器计数，不进历史 | [stats](../../plugins/stats/README.md) | [统计用例](../../tests/integration/stats-plugin.test.ts)、[双装配回放](../../tests/integration/command-plugins.test.ts) | 实现完成，待用户运行测试 |
| 2.2 | dir 语法、实际 cwd、直接项、隐藏项、稳定排序与输出；空目录和错误可恢复 | [dir](../../plugins/dir/README.md) | [替身和真实临时目录](../../tests/integration/dir-plugin.test.ts) | 实现完成，待用户运行测试 |
| 2.3 | 两个独立命令包分别启停；dir 适配器、真实 FS、无文档和状态保护 | [独立命令插件及装配](command-plugins.md) | [双装配回放与只读状态](../../tests/integration/command-plugins.test.ts)，接入差异另查 Git | 实现完成，待用户运行测试 |
| 3.2–3.3 | 属性命中优先、冲突规则和公开契约 | 待实现 | 失败不 fallback，重复联合键不覆盖；ADR 记录目标访问与事务 | 待验收 |
| 3.4 | 单次 set 是一个撤销单元；部分修改后回滚文档和历史 | 待实现 | 多对象成功与部分失败，验证对象引用和 undo/redo；box 两属性分别撤销重做 | 待验收 |
| 4-C | box 复合创建、派生 ID、嵌套、移动、删除、拒绝解组 | [BoxShape / BoxProvider](../../plugins/box/README.md) | [独立 box 会话](../../tests/integration/box-plugin.test.ts)覆盖构造、嵌套、派生冲突和结构保护 | 实现完成，待运行测试 |
| 4-IO | box SVG 往返；缺插件降级；损坏 box 或重复 ID 原子拒绝 | [读回 ADR](adr/0004-box-read-and-protection.md) | [箱体往返、普通分组退化和损坏拒绝](../../tests/integration/box-plugin.test.ts) | 实现完成，待运行测试 |
| 4-Git | box 接入不改内核或既有插件 | [A/B 接入边界](box-assembly.md) | 同父差异和 §6.1 双回放脚本 | 两套差异已准备，待用户落库与运行 |
| 5 | 两标签并存、实例状态、按注册序；dirty 内容比较和祖先传播 | [modified-star](../../plugins/modified-star/README.md)；[dirty ADR](adr/0005-modified-star.md) | [状态机和双装配用例](../../tests/integration/modified-star.test.ts) | 实现完成，待用户运行测试 |
| 6-Load | A/B 共用注册、清单及回滚；动态加载、路径、启停、options | [共享装配和配置](cli-framework.md) | [框架用例](../../tests/integration/plugin-framework.test.ts)覆盖两种入口、options 和相对路径、包名 | 实现完成，待运行测试 |
| 6-Errors | 四类明确报错，重复、非法配置、模块求值和依赖失败；撤销后继续 | [PluginManager 与配置加载](cli-framework.md) | [真实 CLI 进程用例](../../tests/integration/plugin-framework.test.ts)覆盖六条诊断和失败后继续 | 实现完成，待运行测试 |
| 6-Diff | A 仅一个旧顶层装配源码有修改；B 的已有运行源码无变化 | 待实现 | 核实注册入口与路径，记录同父 A/B 的全量及限定 diff | 待验收 |
| 6-Bytes | A/B 三组回放逐字节一致，禁用可选插件对照 final | [基础回放材料](../transcript/README.md)，其余待实现 | §6 基础、§6.1 版本 B 和新增命令，固定同一 cwd 并将日志写到 cwd 外 | Phase 1 基线已捕获；A/B 待验收 |
| 7-Docs | README、装配/模式、前后 PlantUML、≥3 ADR、AI 检查证据 | [架构基线](architecture.md)、[复核记录](review.md)，Phase 2 设计随阶段补充 | 核对文档与最终代码及演示一致 | 基线文档完成；其余待验收 |
| 7-Metrics | 首次指标随框架；脚本按 `final` 与 `p2` 生成行数、文件职责与复杂度增量 | [Git 历史指标脚本](../../docs/metrics/report.mjs) | 校验分类、CLI/VSCode 分离及目标提交 | 脚本在 final 对当前 HEAD 已试跑；框架正式报告待提交后生成 |
| 7-Git | 六个过程节点；同一远程仓库；最终标签 `p2` | 待实施 | 核对提交节点、演示分支、远程和旧标签位置 | 待验收 |
