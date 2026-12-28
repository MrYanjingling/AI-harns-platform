# AI-harns-twin 知识库总览

本目录是 Twin AI 助手的运行时知识源，随二进制一起打包。AI 助手根据用户问题和当前编辑模式读取对应章节，生成 `actions`，由前端校验并修改画布。

## 顶层章节与模式路由

AI 助手必须先根据前端上下文 `context.editorMode` 选择主章节，再按需查阅跨章节复用定义：

| `editorMode` | 主章节 | 目录 | 说明 |
|---|---|---|---|
| `2d` | 2D 场景画布 | `2d/` | 2D 场景/组态/大屏画布的属性、公共属性、组件、数据绑定、事件、动作和动画 |
| `3d` | 3D 场景画布 | `3d/` | 3D 场景/环境/节点/材质/相机/灯光/事件和动画 |
| `icon` | 图标库 / 面板库 | `icon/` | 图标库 `symbol` 与面板库 `panel` 的资源编辑器、`iconCanvas`、多状态、数据属性和内置动画（内部子图元复用 `2d/common/` 与 `2d/components/`） |
| 扩展模块 | 未来特性库 | 后续追加 | 新功能模块按相同目录规则追加顶层章节 |

## 通用规则

1. **ID 引用规则**：修改或删除已有节点/资源时，必须使用上下文中的真实 `id`，严禁猜测或覆盖资产顶层 `id`；在同一批新建结构内部存在交叉引用时（如 `defaultStateId` 指向新建 `states[].id`、`animBindings[].rotationAttr` 等属性 key 指向 `dataBindings[].key`、或 `parentId` 指向同批新建子节点），可使用语义清晰的本地唯一标识保持引用闭合。
2. **外部资源 ID 严禁编造**：数据集（`datasetId`）、数据源（`datasourceId`）、外部资源资产（`assetId` / `fileId`）只能使用上下文中真实存在的 ID。
3. **动作协议白名单**：AI 只能输出 `actions/actions.schema.json` 中定义的 `op` 与英文 Schema 字段名，禁止用中文 UI 标签代替 JSON 字段名，也不允许直接输出裸的可执行 JavaScript。
4. **先确认后执行**：修改画布或图标资产时输出完整 `actions`，由前端展示操作摘要经用户确认后执行。
5. **坐标系规范**：2D 与图标画板坐标单位均为 `px`，原点 `(0, 0)` 在左上角；图标/面板内部子图元坐标必须落在 `[0, asset.width] × [0, asset.height]` 画板范围内。
6. **颜色规范**：颜色统一使用合法 CSS 颜色字符串，例如 `#38bdf8`、`#ef4444`、`rgba(56, 189, 248, 0.25)`。
7. **2D 组件定义单一事实源**：2D 场景画布与图标库/面板库共享 `Node2D` 组件定义，具体组件字段以 `2d/components/{basic,data,function,chart}/<type>.json` 与 `2d/common/*.json` 为准，不在其他章节重复定义。
8. **3D 跨层引用边界**：3D 画布可引用 2D 组件、2D 图表、图标和面板；2D 与图标内部定义以 `2d/` 和 `icon/` 为准，`3d/` 只描述 3D 空间挂载与 3D 渲染专属字段。

## AI 输出协议

```json
{
  "reply": "给用户的说明",
  "actions": [
    { "op": "addNode", "node": { "type": "text", "name": "标题", "x": 100, "y": 80 } }
  ]
}
```

- `reply`：对用户可见的文字说明
- `actions`：可选，画布操作数组，格式见 `actions/actions.schema.json`
- `assets` / `svg`：可选，后端生成的图片或 SVG 资源
- 需要图片编辑时可以在模型输出中提供 `imageEdit`，由后端调用图片编辑模型

## 目录索引

- `2d/README.md`：2D 章节索引
- `2d/canvas/properties.json`：2D 画布属性
- `2d/canvas/events.json`：2D 画布事件（场景事件、全局节点事件、订阅/定时器/多屏事件）
- `2d/common/node-base.json`：Node2D 基础字段
- `2d/common/binding.json`：数据绑定结构
- `2d/common/events.json`：节点事件触发与 interactiveActions 映射
- `2d/common/action-types.json`：事件动作类型列表
- `2d/common/animation.json`：节点动画结构
- `2d/components/{basic,data,function,chart}/`：按基本/数据/功能/图表四类分目录存放，每个 2D 组件一个 JSON
- `3d/README.md`：3D 章节索引
- `icon/README.md`：图标库/面板库章节总纲（坐标系、三种属性前缀、多状态与动画/管线流动选型规范）
- `icon/asset.json`：图标/面板 `ResourceAsset` 顶层字段
- `icon/canvas.json`：图标/面板 `iconCanvas` 画板配置
- `icon/states.json`：多状态 `states` 与子节点 `node.state` 过滤规则
- `icon/data-bindings.json`：对外数据属性 `dataBindings` 与内外部绑定结构
- `icon/animations.json`：内置动画 `animBindings` 与 `condition` 数据驱动规则
- `icon/examples.json`：图标与面板完整资产及绑定示例
- `icon/materials.json`、`icon/scene-list.json`：编辑器素材与场景列表界面问答说明
- `actions/actions.schema.json`：AI 可输出 action 协议
- `actions/examples.json`：AI action 输出示例
- `manifest.json`：机器可读文件索引
