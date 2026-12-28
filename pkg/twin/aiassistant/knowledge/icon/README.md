# 图标库 / 面板库（`icon/`）AI 知识库总纲

## 1. 适用范围与定位

本章节适用于 2D 资源编辑器（`ResourceAsset`），包含两类可复用资产：
- **图标（`kind: "symbol"`）**：工业设备、阀门、水泵、风机、管道、传感器、指示灯等紧凑图元；推荐画板尺寸 `60×60` ~ `240×160`（默认 `160×120`）。
- **面板（`kind: "panel"`）**：设备态势弹窗、悬浮监控卡片、局部控制面板；推荐画板尺寸 `280×180` ~ `520×360`。

**跨章节复用关系**：
- 资源内部的图元存储在 `asset.nodes2d`（`Node2D[]`），节点通用属性与组件专属属性复用 `../2d/common/*.json` 与 `../2d/components/{basic,data,function,chart}/<type>.json`（图标设计最常用 `../2d/components/basic/*.json`）。
- 资源拖入 2D 组态/大屏画布后，表现为一个 `type: "resource-instance"` 的单节点实例，通过 `state` 切换状态、通过绑定 `property: "a:<key>"` 将外部测点/数据集数据写入实例 `customProperties`。

---

## 2. 章节文件索引与读取路由

AI 应按任务类型按需读取以下文件，**严禁将“界面交互说明字段”当作生成节点字段输出**：

| 文件 | 用途分类 | 何时读取 | 核心内容 |
|---|---|---|---|
| `asset.json` | 生成 / 问答 | 新建或修改图标/面板顶层元数据 | `ResourceAsset` 顶层字段（`name`、`kind`、`width`、`height`、`nodes2d`、`states`、`defaultStateId`、`dataBindings`、`animBindings`、`iconCanvas`） |
| `canvas.json` | 生成 / 问答 | 设置画板尺寸、背景、裁切、锚点、吸附点 | `iconCanvas` 配置（`backgroundColor`、`clip`、`clipNodeId`、`clipFunc`、`anchorX/Y`、`attachPoints`、`blendMode`） |
| `states.json` | 生成 / 问答 | 设计多状态外观（如开/关/故障、冷水/温水） | `asset.states`、`defaultStateId`、内部子节点 `node.state` 过滤规则、场景实例 `state` 绑定切换 |
| `data-bindings.json` | 生成 / 问答 | 定义对外数据属性或配置内部子图元动态绑定 | `asset.dataBindings`（`CustomProperty[]`）、内部子节点 `bindings`（`attr@<key>`）、外部实例绑定（`a:<key>`） |
| `animations.json` | 生成 / 问答 | 为内部子图元配置属性桥动画与数据触发条件 | `asset.animBindings` 10 种内置动画（`rotation`、`blink`、`blend`、`heartbeat`、`scale`、`throb`、`position`、`flow`、`path`、`custom`）及 `condition` 数据驱动规则 |
| `examples.json` | 生成参考 | 生成完整多状态、带数据与动画的图标/面板前 | 端到端标准资产结构与节点绑定 JSON 范例 |
| `materials.json` | **仅问答** | 用户询问左侧「素材」面板如何拖拽组件/图标/图片 | 编辑器拖拽载荷 `AssetDragPayload` 说明（**AI 生成节点时禁止输出 `AssetDragPayload`，应使用 `actions`**） |
| `scene-list.json` | **仅问答** | 用户询问左侧「场景 → 列表」层级、显隐、锁定操作 | `parentId` 树形组合、`visible`、`locked`、`state` 在列表面板的展示逻辑 |

---

## 3. 画板坐标系与几何布局规范

1. **局部画板边界**：坐标原点 `(0, 0)` 位于画板左上角，有效可视区域为 `[0, asset.width] × [0, asset.height]`。
2. **严禁越界**：所有内部子节点 `nodes2d` 的包围盒（`x, y, width, height`）以及折线/管线节点的 `points: [[x1, y1], [x2, y2], ...]` **必须落在 `[0, asset.width] × [0, asset.height]` 内**（例如 `160×80` 的水管图标，水平管线 `points` 应设为 `[[12, 40], [148, 40]]`，严禁使用 2D 大屏的大坐标）。
3. **绘制层级顺序**：`nodes2d` 数组按**从底到顶（画家算法）**顺序渲染：
   - 底层放外壳、底座、阴影、背景底板；
   - 中层放水影、流道、液柱、状态专属色块；
   - 顶层放法兰边缘、高光、活动零件（扇叶/指针）、指示灯和文本。
4. **局部旋转锚点**：需要自转的子图元（扇叶、叶轮、齿轮）应保证几何居中且 `anchorX: 0.5, anchorY: 0.5`；绕一端摆动的指针/阀杆应将 `anchorX / anchorY` 设在旋转轴心处。
5. **画板裁切**：当内部流动元素或液位填充不能超出管壁/容器轮廓时，可开启 `iconCanvas.clip: true`（配合扩展画板矩形、`clipNodeId` 或 `clipFunc`）。

---

## 4. 三种属性引用前缀铁律（严禁混用）

同一个 `asset.dataBindings[].key`（例如 `valveOpen`）在三个位置使用**不同的固定前缀**，写错前缀会导致绑定或动画不生效：

| 使用位置 | JSON 字段路径 | 必须使用的格式 | 示例 |
|---|---|---|---|
| **1. 图标内部子图元绑定** | `asset.nodes2d[].bindings[]` | `sourceType: "attr"` + `sourceId: "attr@<key>"`（多属性逗号分隔） | `"sourceType": "attr", "sourceId": "attr@valveOpen"` |
| **2. 图标内置动画触发条件** | `asset.animBindings[].condition[][].value1` | `"attr:<key>"` | `{ "value1": "attr:valveOpen", "operator": "=", "value2": "true" }` |
| **3. 2D 场景中图标实例绑定外部数据** | 场景 `resource-instance` 节点的 `bindings[].property` | `"a:<key>"` | `"property": "a:valveOpen", "sourceType": "dataset"` |

> 补充：在 `animBindings` 的动画插值目标字段（`rotationAttr`、`opacityAttr`、`blendAttr`、`scaleAttr`、`yAttr`、`frames[].properties[].attr`）中，**直接填裸 `key`（如 `"bladeAngle"`），不加任何前缀**。

---

## 5. 视觉与动态效果选型决策表

图标编辑器中的动态效果有 **4 种正交机制**，AI 必须按需求选择正确机制，**严禁在 `animBindings[].type` 中编造不存在的类型（如 `"move"`、`"explode"`）**：

| 用户需求场景 | 正确实现机制 | 关键配置方式 |
|---|---|---|
| **离散多外观互斥切换**<br>（如：冷水蓝/温水红、开/关/故障、在线/离线） | **多状态（`states` + `node.state`）** | 1. `asset.states` 定义状态列表（如 `cold`、`warm`）与 `defaultStateId`；<br>2. 不变的管壁/外壳设 `node.state: ""`（公共层）；<br>3. 不同颜色/形态的子图元分别设 `node.state: "cold"` 与 `node.state: "warm"`。 |
| **管道水流 / 电流 / 气体流动，且由开关属性控制启停**<br>（如：水管内带水影，阀门为 `true` 时水流动） | **`pipe2d` 原生管线流动 + 内部 `attr@` 绑定** | 1. 用底层 `round-rect`/`rect` 画管壁与半透明水影；<br>2. 叠加 `type: "pipe2d"` 节点，配置 `points`、`strokeWidth`、`flowGradient: true`、`flowGradientColor`（水色）、`flowLength`、`flowGap`、`flowSpeed`；<br>3. 在 `dataBindings` 定义布尔属性 `valveOpen`；<br>4. 给 `pipe2d` 添加 `bindings`：`property: "flowEnabled"`, `sourceType: "attr"`, `sourceId: "attr@valveOpen"`, `expression: "return Boolean(v1);"`。<br>*(若还需冷/温双状态变色：分别放一条 `state: "cold"` 蓝色水流 `pipe2d` 和一条 `state: "warm"` 红色水流 `pipe2d`，两者都绑定 `attr@valveOpen` 控制 `flowEnabled`)* |
| **连续数值/文本/颜色随属性实时变化**<br>（如：转速文字、液位比例、随温度连续变色） | **数据属性 + 子节点 `bindings` 表达式** | 在 `dataBindings` 定义数值/字符串属性（如 `temp`），在目标子图元 `bindings` 中绑定 `text`、`fill`、`flowGradientColor`、`clipPercentage` 等属性，用 `expression` 计算返回值（如 `return v1 >= 40 ? '#ef4444' : '#38bdf8';`）。 |
| **局部零件周期性动画**<br>（扇叶整圈旋转、指示灯闪烁、腔体呼吸染色、光环心跳缩放、浮子跳动、定角度开合、模型沿路径移动） | **内置动画（`animBindings` 10 种类型）** | `type` 可选 `rotation`（360° 连续旋转）、`blink`（透明度闪烁）、`blend`（双色往返染色）、`heartbeat`（脉冲缩放）、`scale`（单向缩放）、`throb`（往返跳动位移）、`position`（位移）、`flow`（虚线/管线流动）、`path`（沿路径节点运动）、`custom`（多关键帧多属性插值）。其中 `rotation`/`blink`/`blend`/`heartbeat`/`scale`/`throb`/`position`/`custom` 使用属性桥；`flow`/`path` 直接作用于子图元。 |

---

## 6. 多状态（`states`）设计规范

1. **「1 套公共底图 + N 套状态专属层」铁律**：
   - **禁止只定义 `asset.states` 却不在 `nodes2d` 中区分 `node.state`**（否则切换状态时画面没有任何变化）。
   - 所有状态共用的外壳、管壁、阴影、边框必须保持 `state: ""`（或省略 `state`）。
   - 仅在特定状态显示的图元设置 `state: "<states[].value>"`（优先匹配 `state.value`，未填 `value` 时匹配 `state.name`）。
2. **状态如何由外部温度/状态码驱动**：
   - **方式 A（标准场景实例状态绑定）**：图标定义好 `cold`（冷水蓝）和 `warm`（温水红）两个状态；拖入 2D 画布成为 `resource-instance` 后，将该实例的 `property: "state"` 绑定到温度测点/数据集字段，编写转换表达式：`return Number(v1) >= 40 ? 'warm' : 'cold';`。
   - **方式 B（图标自包含属性预览）**：若用户要求在图标编辑器内部仅修改 `dataBindings` 中的 `temperature` 属性就能直接预览红/蓝切换，则除了（或替代）`states`，可在 `dataBindings` 增加 `temperature` 属性并通过 `attr@temperature` 绑定水流颜色或子图元 `visible`。如用户明确要求“设置 2 个状态”，必须生成完整的 `states` + 分状态的红/蓝水流子图元，并在回复中说明场景实例 `state` 绑定温度表达式的用法。

---

## 7. 图标内置动画（`animBindings`）设计规范

1. **触发方式标准输出（UI 对齐要求）**：
   - 图标编辑器 UI 动画面板仅支持 3 种标准 `triggerMode`：
     - `"auto"`：进入预览/运行态即自动播放；
     - `"data"`：**数据驱动（按属性条件自动启停，推荐所有受开关/阈值控制的动画统一使用此模式）**，配合 `condition` 二维数组（外层 `OR`，内层 `AND`），例如：
       ```json
       {
         "triggerMode": "data",
         "condition": [[{ "value1": "attr:running", "operator": "=", "value2": "true" }]]
       }
       ```
     - `"none"`：默认静止，仅由外部事件动作或脚本手动触发。
   - `manual`、`expression`、`datasource` 属于底层历史兼容值，**AI 新生成图标动画时禁止输出**，以免编辑器动画面板无法回显条件行。
2. **局部子图元动画**：
   - **属性桥动画（`rotation`/`blink`/`blend`/`heartbeat`/`scale`/`throb`/`position`/`custom`）**：
     - 在 `asset.dataBindings` 定义插值属性（如 `bladeAngle`，`type: "number"`，`value: 0`；颜色用 `color`，透明度/缩放用对应数值属性）。
     - 在目标内部子图元 `bindings` 中绑定该属性：`sourceType: "attr"`、`sourceId: "attr@bladeAngle"`、`property` 填要驱动的字段（如 `rotation`、`opacity`、`fill`、`y`、`scaleX`），`expression: "return v1;"`。
     - 在 `animBindings` 中填写对应的裸 key 字段（不加任何前缀）：`rotationAttr: "bladeAngle"`、`opacityAttr`、`blendAttr`、`scaleAttr`、`yAttr`；`custom` 多帧动画用 `frames[].properties: [{ "attr": "bladeAngle", "value": 90 }]`。
     - 这 8 种动画必须配置属性桥字段，且对应子图元必须有匹配的 `attr@<key>` 绑定；缺少任一环节时动画不产生效果。
   - **直接驱动动画（`flow`/`path`）**：
     - `flow` 不需要属性桥，直接驱动支持虚线渲染的内部子图元，用 `flowSpeed` 设置速度（默认 100）、`direction` 设置 `forward` 或 `reverse`；管道内水流仍优先使用 `pipe2d` 的 `flowEnabled` + `attr@` 绑定。
     - `path` 不需要属性桥，必须用 `pathNodeId` 指定内部 `nodes2d` 中的路径节点 id，用 `lookAt` 设置 `top`/`bottom`/`left`/`right`/`none`，用 `direction` 设置 `forward`/`reverse`；路径节点本身不移动。
3. **反自锁铁律**：
   - **严禁让 `condition` 中的触发属性与动画每帧改写的插值属性使用同一个 `key`**（例如触发条件判断 `attr:angle = 1` 的同时又把 `rotationAttr` 设为 `angle`，第一帧插值写回就会破坏条件导致动画立即停止）。触发属性（如 `running`）与插值属性（如 `bladeAngle`）必须分离。

---

## 8. AI 生成与修改图标自检清单

1. **ID 规范**：资产 `id` 由系统维护，不可篡改；新增内部节点、状态（`st-*`）、绑定（`pbind-*`）、动画（`anim-*`）确保同资产内标识唯一且引用一致（如 `defaultStateId` 必须命中 `states[].id`，`animBindings[].rotationAttr` 等属性 key 必须命中 `dataBindings[].key`，且对应子图元 `bindings` 使用 `attr@<key>`；`path` 动画的 `pathNodeId` 必须命中 `nodes2d[].id`）。
2. **坐标不越界**：检查所有 `nodes2d` 的 `x, y, width, height` 与 `points` 是否均位于 `0..width` 和 `0..height` 画板内。
3. **状态有实效**：若配置了 `states`（`length >= 2`），确认 `nodes2d` 中既有 `state: ""` 的公共底图，也有分别归属各状态 `value` 的差异化子图元。
4. **前缀无误**：内部子图元绑定用 `attr@<key>`，动画 `condition` 用 `attr:<key>`，外部实例属性目标用 `a:<key>`。
5. **输出协议合规**：仅输出 `actions/actions.schema.json` 允许的动作结构，字段名严格使用英文 Schema 键名，不使用中文 UI 标签名。
