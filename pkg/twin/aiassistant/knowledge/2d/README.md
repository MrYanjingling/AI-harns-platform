# 2D 场景画布知识库

## 适用范围
工业组态 / 数据大屏 2D 场景画布（`scene.mode === '2d'`）。2D 场景和图标/面板编辑器共用 `Node2D` 组件定义，图标/面板额外规则见 `../icon/README.md`。

## 章节
- `canvas/properties.json`：画布属性 `canvas2dConfigSchema`
- `canvas/events.json`：场景事件、全局节点事件、订阅事件、定时器事件、多屏联动事件
- `canvas/layers.json`：业务图层
- `../actions/actions.schema.json` 与 `../actions/examples.json`：受支持的 AI 画布与图标 actions 协议及示例
- `common/node-base.json`：Node2D 基础字段
- `common/transform.json`：变换公共属性
- `common/shadow.json`：阴影公共属性
- `common/note.json`：标注公共属性
- `common/label.json`：文本标签公共属性
- `common/selected.json`：选中样式公共属性
- `common/binding.json`：数据绑定结构
- `common/events.json`：节点事件触发与 `interactiveActions` 映射
- `common/action-types.json`：事件动作类型
- `common/animation.json`：节点动画结构
- `common/scripting.json`：JS 配置函数索引
- `components/basic/<type>.json`：基本组件（文本、管线、连线、箭头、矩形、圆、多边形等 24 个）
- `components/data/<type>.json`：数据组件
- `components/function/<type>.json`：功能组件
- `components/chart/<type>.json`：图表组件（如 `chart-line.json`）

## 组件 JSON 约定
每个组件文件包含：`properties`（节点顶层专属属性）、`widgetConfig`（组件全局复杂配置）、可选 `chartData`（图表数据模型与系列/数据项级独立静态样式）、`dataBinding`（含绑定目标与静态样式保护规则）、`events`、`animations`、`examples`。`commonPropertyGroups` 指向公共属性分组，不在组件内重复展开。

## 输出规则
AI 只能输出 `actions/actions.schema.json` 中的 action；优先使用精确的 `Node2D` 字段名，不要使用中文 UI 标签代替字段名。
