# 2D 场景画布知识库

## 适用范围
- 工业组态 / 数据大屏 2D 场景画布，对应 `scene.mode === "2d"`、`scene.canvas2d`（`canvas2dConfigSchema`）与 `scene.document`（节点/图层）。
- 场景节点使用 `Node2D` 组件定义，与图标/面板编辑器共用基础组件 schema；差异见“与图标编辑器、3D 场景的差异”。
- 本知识库同时作为 AI 生成 2D 场景配置的依据：属性名、事件、动作、绑定、动画字段均以仓库 schema/运行时为准，不虚构字段。

## 文档章节
| 文件 | 内容 |
|---|---|
| `canvas/properties.json` | 画布属性 `canvas2d.*`（宽高、背景、全屏、缩放平移、网格、指导线、过滤函数）及事件字段 |
| `canvas/events.json` | 场景事件（enter/leave/bgClick/bgDbClick/keyboard）、全局节点事件、节点交互事件、订阅事件、定时器事件、多屏联动事件、动作通用字段 |
| `canvas/layers.json` | 业务图层 `document.layers[]` 字段与使用规则 |
| `common/node-base.json` | Node2D 核心字段与高频几何/管线/样式/绑定/事件/动画字段 |
| `common/transform.json` | 坐标、宽高、锚点、缩放旋转、裁切、布局、染色、编辑与交互开关 |
| `common/label.json` | 组件附加文本标签（`label*`） |
| `common/note.json` | 组件批注气泡（`note*`） |
| `common/shadow.json` | 外/内阴影（`shadow*`） |
| `common/selected.json` | 编辑态选中轮廓/光晕样式（`select*`） |
| `common/binding.json` | 数据绑定 `bindingSlotSchema`：普通数据集 / Harns IoT 物模型（均 `sourceType=dataset`）、字段映射、流订阅、资源实例绑定与 `attr`/`code` 独立说明 |
| `common/events.json` | 节点交互事件触发映射、组件子事件、全局节点事件映射、动作存储 |
| `common/action-types.json` | 23 种事件动作类型及历史别名、效果、关键字段、示例 |
| `common/animation.json` | 节点动画 `NodeAnimation` 字段、10 种动画类型、触发条件与示例 |
| `common/scripting.json` | 低代码脚本上下文、可用对象、事件/绑定脚本入口 |
| `examples.json` | 完整 2D 组态场景、数据大屏场景与常用片段示例 |
| `components/basic/*.json` | 基础组件（24 个） |
| `components/data/*.json` | 数据组件（23 个） |
| `components/function/*.json` | 功能组件（43 个） |
| `components/chart/*.json` | 图表组件（32 个） |
| `../actions/actions.schema.json`、`../actions/examples.json` | AI 可输出的画布/图标 actions 协议 |

## 画布与节点模型
- 坐标系：`canvas2d.width/height`（逻辑像素，默认 1920×1080）定义画布；节点 `x/y` 为逻辑坐标，视觉左/上边界 = `x - width * anchorX`、`y - height * anchorY`。旋转/缩放中心由 `anchorX/anchorY` 决定（0=左/上，0.5=居中，1=右/下）。
- `scene.document` 包含 `nodes: Node2D[]` 与 `layers: Layer[]`；节点通过 `layerId` 归属业务图层，通过 `parentId` 归属组合/层级父节点。
- 画布级配置全部位于 `scene.canvas2d`；文档级节点与图层位于 `scene.document`；不要混淆 `canvas2d.nodeEvents`（全局节点事件）与 `node.interactiveActions`（节点自身事件）。
- 节点类型（部分）：`rect/round-rect/circle/ellipse/polygon/triangle/star/arc/line/dash-line/pipe2d/text/image/symbol/resource-instance/group2d/embed-view`（以组件知识文件中的 `type` 为准）。组件专属属性见 `components/` 下对应 JSON；公共属性见 `common/`。
- 业务图层：`document.layers[]` 提供 `id/name/visible/locked/selectable/movable/editable/color`；节点 `layerId` 指向图层。`layerControl` 动作可按图层名称/ID 显隐或切换。

## 属性文档约定
- 所有属性文档字段：`json`（配置路径）、`type`、`default`/`options`/`min`/`max`/`unit`、`purpose`（作用/效果）、`usage`（何时及如何配置）、`example`（完整可合并 JSON 片段）。
- 组件文件包含：`properties`（顶层专属属性）、`widgetConfig`（复杂配置对象）、可选 `chartData`、`dataBinding`、`events`、`animations`、`examples`；`commonPropertyGroups` 指向公共属性分组，组件内不重复展开。
- `canvas/properties.json` 的 `eventFields` 列出画布事件容器字段；具体事件触发、参数、效果与示例见 `canvas/events.json`。

## 事件系统
### 场景事件（canvas2d.sceneEvents / sceneEventActions）
- `enter`：进入页面/场景初始化，执行初始化变量、默认面板、数据查询。
- `leave`：离开场景前清理，停止定时器/连接/数据流。
- `bgClick`：预览/运行态单击画布空白背景（未命中节点）；延迟 300ms 触发，300ms 内双击则取消。
- `bgDbClick`：预览/运行态双击空白背景；立即触发并取消挂起的 bgClick。
- `keyboard`：预览/运行态键盘事件；动作必须配置与当前组合键匹配的 `keybinding`（如 `Escape`、`Ctrl+K`）才执行，兼容脚本每次 keydown 执行并可用第 5 参数 `event` 分支。
- 节点/背景单击事件均延迟 300ms；300ms 内发生双击会取消挂起的单击并只触发双击事件（300ms 单击延迟时序）。
- 脚本存 `canvas2d.sceneEvents[key]`，动作存 `canvas2d.sceneEventActions[key] = Canvas2DEventAction[]`；两者可同时配置。
- 场景事件脚本签名固定为 `(rt, view, dm, json, event)`；切页/返回时旧场景定时器与多屏监听停止，新场景重建后执行 `enter`。

### 全局节点事件（canvas2d.nodeEvents / nodeEventActions）
- 键：`clickData`、`doubleClickData`、`enterData`、`leaveData`、`dataSelect`、`dataRemoveSelect`、`dataPropertyChange`；脚本签名 `(rt, view, data, event)`，动作存 `canvas2d.nodeEventActions`。
- 对画布所有节点生效，不绑定具体节点；`clickData/doubleClickData/enterData/leaveData` 要求 `node.interactive !== false`，`dataPropertyChange` 不依赖 `interactive`，节点值/属性变化即触发（可用动作条件过滤）。

### 节点自身交互事件（node.interactiveActions）
- 触发映射：`click→onClick`、`dblclick→onDoubleClick`、`mouseenter→onEnter`、`mouseleave→onLeave`、`mousedown→onDown`、`mouseup→onUp`、`contextmenu→onContextMenu`、`mousemove→onMove`、`hover→onHover`、`beginDrag→onBeginDrag`、`endDrag→onEndDrag`、`drag→onDrag`、`scroll→onScroll`、`addSelect→onAddSelect`、`removeSelect→onRemovedSelect`、`valueChange→onValueChange`。
- 存储：`node.interactiveActions[actionKey] = Canvas2DEventAction[]`。
- 组件子事件：`clickData/doubleClickData/enterData/leaveData/selectionChange/clear/scrollToTop/scrollToBottom/expand/collapse/clickCell/clickHead/clickButton`，例如表格 `clickCell` 打开设备面板。

### 订阅事件（canvas2d.notifierEvents）
- 字段：`id/name/topic/script/actions`；由 `notifierFire` 动作或脚本 `rt.fireEvent('notifierFire', view, { notifierName, notifierParams })` 派发；`eventName` 与 `topic`/`name` 匹配。`rt.sendMessage(connectionName, params)` 改为向场景连接发送消息，不再派发 notifier。
- 适合跨组件松耦合通信，如告警派发、选中设备广播。

### 定时器事件（canvas2d.timerEvents）
- 字段：`id/name/mode=interval|duration/delayMs/intervalMs/loop/script/actions`。
- `delayMs` 为首次执行前延时（0 立即执行）；`loop=false` 只执行一次；`loop=true` 时 `interval` 按固定间隔循环，`duration` 每次执行后按 `intervalMs` 递归执行；用于定时刷新接口、轮播、模拟数据。

### 多屏联动事件（canvas2d.multiScreenEvents）
- 字段：`id/name/script/actions`；由 `multiScreenEventFire` 动作或脚本 `rt.fireMultiScreen(eventName, params)` 派发。
- 按事件名称匹配对屏事件；派发时把 `{ value, ts, key, valueType }` 写入同源 localStorage 共享消息通道，其他同源屏幕通过 storage 事件接收并匹配同名 `name`。不使用 `targetScreen`/`channel`；目标屏幕由事件名控制。

### 动作（Canvas2DEventAction）
- 23 种 canonical 类型：`customEvent`、`execScript`、`switchPage`、`openDialog`、`openLink`、`updateProjectConfig`、`switchPageDevice`、`dataControl`、`layerControl`、`videoControl`、`audioControl`、`animControl`、`seriesAnimControl`、`issuingControl`、`actionControl`、`graphControl`、`flowControl`、`queryControl`、`variableControl`、`notifierFire`、`multiScreenEventFire`、`showMessage`、`showPanel2d`。
- 兼容别名：`nodeControl→dataControl`、`apiCall→queryControl`、`fireEvent→notifierFire`。
- 通用字段：`id/type/label/conditionType/conditionFunc/keybinding/dbCheck/dbCheckTitle/dbCheckMessage/targetNodeId/targetSceneId/url/message/eventName/propertyKey/propertyValue/visibleAction/script/params`；每个动作的效果、关键字段与示例见 `common/action-types.json`。
- `dbCheck=true` 时动作执行前弹出二次确认；敏感控制（如 `issuingControl`）建议开启。

## 数据绑定
- 节点绑定 `node.bindings: BindingSlot[]`，每项以 `id/property/sourceType/displayLabel` 为核心；外部数据源固定 `sourceType: "dataset"`，运行时读取 `datasetConfig.items[]`，`sourceId` 只是 UI 摘要（普通数据集 `datasetId.fieldKey`，Harns IoT `datasetId:deviceKey.fieldKey`）。`expression` 对 dataset 绑定不是取数来源，转换使用 `datasetConfig.transformEnabled/transformFunc`。
- Twin 外部数据源绑定只有两类：1) 普通数据集（`items[].datasourceType` 非 `harnsIot`，如 http/database/harnsGateway/websocket/mqtt/redis/kafka）；2) Harns IoT 物模型（`items[].datasourceType: "harnsIot"`，1 个 ThingModel 同步为 1 个数据集）。外部数据源只有 `dataset`（普通数据集）与 `dataset` + `harnsIot`（Harns IoT 物模型）两种。
- Harns IoT 绑定顺序保持当前 UI：先选数据集（产品/物模型 `datasetId`）→ 再选设备（`deviceKey`）→ 再选点位（`fieldKey`）。`deviceKey` 支持真实设备 key、`__all__`（全部设备列表/整表）、`{{currentDevice}}`（跟随页面变量）；流订阅由 `App.tsx` 收集 `datasetConfig.items[].deviceKey` 建立 WebSocket。
- `datasetConfig.transformEnabled/transformFunc` 的参数顺序为 `(rt, dm, data, result, v1, v2, ...)`；`rt` 当前为 `{}` 占位，`dm` 是 `datasetData`，`data` 是节点对象，`result` 是 targetData，`v1...` 是 `items[].variate` 对应值。`processorId` 当前 binding-eval 未消费；`judgeType/filterProperty/filterExpr` 仅为普通数组数据集 UI 过滤元数据，当前未参与前端绑定求值。
- 资产设计态内部属性绑定（`attr`/`property`，如 `sourceId: "attr@<key>"`、`expression: "return v1;"`）与脚本绑定（`code`）不属于外部数据源绑定，分别见 `binding.json` 的 `assetPropertyBinding` / `codeBinding`。
- 资源实例（`resource-instance`）：`property` 只支持 `a:<key>`（如 `a:temperature`）映射资产内部 customProperties；`attr@<key>` 只用于绑定 `sourceId` 的属性引用，不是资源实例 property 前缀。资源实例 dataset 绑定必须提供 `datasetConfig.items[]`；节点 `state` 表示当前激活状态（来自资产 `states`）。
- 只引用当前上下文真实存在的 `datasetId/deviceId/deviceKey/datasourceId/assetId`，不可编造；数据绑定只使用 `sourceType: "dataset"`，通过 `datasetConfig.items[].datasourceType` 区分普通数据集与 Harns IoT 物模型。
- 图标/面板资产内部绑定规则见 `../icon/data-bindings.json`；资源实例外部参数注入与图标内部属性读写语义不同。

## 动画
- 2D 场景节点动画：`node.animations: NodeAnimation[]`（`NodeAnimation` 定义与 `common/animation.json`）。
- 支持类型：`blink`、`blend`、`throb`、`heartbeat`、`rotation`、`scale`、`position`、`flow`、`path`、`custom`。
- 触发模式：`none`（静态/手动）、`auto`（预览自动）、`data`（按 `condition` 数据条件自动启停）；`condition` 为二维数组外层 OR 内层 AND，`value1` 可用 `attr:<key>` / `a:<key>` / `attr@<key>`。
- 动画输出桥字段：`rotationAttr/opacityAttr/scaleAttr/yAttr/blendAttr`（裸自定义属性 key），用于配合绑定让多个子图元同步/反向运动。
- 图标/面板内置动画配置在 `asset.animBindings`，必须通过 `rotationAttr/opacityAttr/blendAttr/scaleAttr/yAttr` 或 `frames[].properties[].attr` 写入资产属性，并由子图元用 `attr@<key>` 绑定响应；缺少属性桥或子图元绑定时动画不生效。2D 场景可通过 `animControl`/`seriesAnimControl` 控制节点动画，`animControl.params.animType` 支持 `global2d/data2d/clipAnim2d`。
- 管线水流/电流优先使用 `pipe2d` 原生 `flowEnabled` + `flowGradient*` 属性（并可按 `flowControl` 动作控制），不强依赖通用 `flow` 动画。

## 与图标编辑器、3D 场景的差异
| 维度 | 2D 场景 | 图标/面板资产 | 3D 场景 |
|---|---|---|---|
| 根文档 | `scene.canvas2d` + `scene.document` | `resourceAsset`（`asset.animBindings`、`states`） | 3D 场景节点/模型与 3D 配置 |
| 画布属性 | `canvas2d.width/height/backgroundColor/fullscreenable/zoomable/grid/alignmentGuides/componentStyle/bannerEnabled` 等 | 图标画板/场景列表/素材库字段见 `icon/*` | 3D 相机/环境/灯光等（见 `3d/README.md`） |
| 页面事件 | `canvas2d.sceneEvents/sceneEventActions` + `nodeEventActions` + `notifierEvents/timerEvents/multiScreenEvents` | 资产级交互/状态与画布动作，按 icon 知识 | 3D 场景交互/视角事件 |
| 节点绑定 | 外部数据源 `dataset`（普通数据集 / Harns IoT 物模型）；资源实例 `a:<key>`；内部属性/脚本绑定单独见 `attr`/`code` | 资产内部属性绑定 `attr:<key>` | 3D 节点属性/模型动画绑定 |
| 数据来源 | 数据集/设备/点位/低代码接口真实 ID | 资产属性与外部注入属性 | 3D 场景数据源绑定 |
| 状态与动画 | 节点 `state`；`node.animations` 10 类 | `states/defaultStateId/animBindings`；仅 5 类基础动画 + custom | 模型节点/动画控制器 |
| 水流/电流 | `pipe2d.flowEnabled/flowGradient/flowSpeed` 或 `flowControl` | 图标内部管线/动画按资源定义 | 3D 管线材质/动画 |
| 坐标系统 | 逻辑像素 2D 画布，默认 1920×1080 | 图标画板坐标（按资产尺寸） | 3D 世界坐标/相机投影 |

## 输出规则
- AI 仅输出 `actions/actions.schema.json` 定义的 actions；不要在普通对话中返回未受支持的 `switchPage` 等任意动作对象。
- 精确使用 `Node2D` 字段名，不用中文 UI 标签代替字段；属性示例必须合并进正确层级（`canvas2d.*`、`node.*`、`document.layers[]`）。
- 不要编造场景 ID、资产 ID、数据集/设备/数据源 ID；必须来自当前上下文；不填写不存在的动作参数或动画类型。
- 生成场景配置时优先用事件动作与绑定，不擅自生成可执行 JS 脚本；脚本仅在用户明确要求且模板/上下文允许时填写。
- 图标/面板资源统一用 `resource-instance` 节点引用，不把资产内部子节点展开复制到场景；面板悬浮用 `showPanel2d` 动作（`panel:"panel:<assetId>"` 或节点 ID）。
- 2D 组件公共属性（`label*/note*/shadow*/select*/transform`）不重复写进组件专属 properties，通过 `commonPropertyGroups` 关联即可。
- 文档仅记录属性 JSON、作用、用法与示例；不写入测试结论、验证过程或与属性配置无关的说明。
