# Twin 运行态（Twin Runtime）架构设计与分步开发计划

> 本文档定义 **AI-harns-twin 编辑态（Twin Studio）与轻量运行态（`harns-twin-runtime`）物理分离** 的完整技术方案与分阶段实施计划。涵盖前后端独立工程结构、`.twinpkg` 在线/离线统一发布包契约、SQLite/MySQL 双驱动自适应存储、多场景按 `sceneId` 平级共享与公共数据源/数据集幂等合并策略、一场景多发布链接（公开 / `accessToken` + 源 IP 白名单 + 独立反控开关 + 原生 `iframe` 直嵌）以及 7 个可独立验收的开发阶段。

---

## 1. 总体定位与核心设计决策

### 1.1 核心架构定型表

| 维度 | 设计定案 | 说明 |
|---|---|---|
| **前后端物理拆分** | **编辑态**：`cmd/harns-twin-studio` (`:32400`) + `ui/twin/apps/studio`<br>**运行态**：`cmd/harns-twin-runtime` (`:32410`) + `ui/twin/apps/runtime` | 编辑态与运行态编译产物与发布包目录分别统一命名为 `harns-twin-studio` 与 `harns-twin-runtime`；运行态彻底剔除画布设计器、属性检查器、资源库编辑器、数据建模器与 AI 助手等重型模块 |
| **2D/3D 渲染与交互同源复用** | 抽取公共运行内核包 **`ui/twin/packages/scene-runtime`**（`@twin-studio/scene-runtime`），由 `apps/studio` 预览态与 `apps/runtime` 运行态共同挂载 | **纯无损平移复用（零语义改动）**：不修改现有编辑态任何属性面板、事件定义、数据绑定结构与计算逻辑，仅将画布预览舞台与运行期调度代码平移提炼至 `@twin-studio/scene-runtime`，通过极薄的 `SceneRuntimeAdapter` 区分后端接口路径；**一处修改，`studio` 预览与 `runtime` 运行态 100% 同步生效** |
| **存储引擎自适应** | 标准 `*sql.DB` 双驱动可配：<br>1. **`sqlite`**（默认，`modernc.org/sqlite` 纯 Go 无 CGO）<br>2. **`mysql`**（平台同级部署切换） | 边缘态（与 `harnsGateway` 同机/工控机）单二进制零外部数据库依赖即可运行；平台态（与 `harnsIot` 同级）可无缝接入平台 MySQL（及可选 Redis）；热点策略与场景快照常驻 Go 内存缓存 |
| **运行态后台范围** | 仅保留 **2 个管理板块**：<br>1. **场景运行管理**（导入包、场景列表、多链接策略、已导入数据源连接地址覆盖）<br>2. **用户管理**（复用 `pkg/twin/user`，默认内置管理员 `admin / harns@iot`） | **不包含**资源管理、**不包含**数据管理（禁止在运行态新建/删除数据集或修改查询模型）；直接访问根路径 `/` 自动跳转 `/admin`（未登录跳 `/login`） |
| **发布入口与默认链接** | **仅在编辑态场景列表页提供发布入口**；导入/发布后**默认不自动生成链接（0 条）** | 编辑态只在场景列表卡片（`ScenesPage.tsx`）提供「发布 / 导出离线包」，画布编辑器内不设发布按钮；推送或导入到运行态后统一由管理员在运行态后台手动点击「新建发布链接」生成 URL 与策略；对外访问地址前缀 `server.public-url` 统一在运行态配置 |
| **多链接与权限归属** | **统一在运行态配置**（一场景多链接） | 每条发布链接独立设置：名称、鉴权方式（`public` / `accessToken`）、源 IP/CIDR 白名单、**是否允许设备反控（`allowControl`）**、有效期、启停状态 |
| **鉴权与 `iframe` 嵌入** | 仅 **2 种鉴权**（`公开访问`、`accessToken`）+ **源 IP 白名单**；**默认统一支持 `iframe` 嵌套**；鉴权不通过**直接展示拒绝页** | 不做第三方预签名改造；`accessToken` 链接生成 `/runtime/<code>?token=trk_xxx`（兼支持请求头 `X-Access-Token`），可直接贴入 Harns IoT 的 `iframe`，首屏换票后自动清理地址栏敏感参数并支持 URL Query 注入业务变量；缺失/错误 Token、过期、停用或 IP 不符一律**直接展示纯净拒绝访问页**（不弹口令框、不跳后台登录页） |
| **在线与离线双模式** | 统一使用 **`.twinpkg` 自包含发布包（ZIP）** | **离线模式**：编辑态场景列表导出 `.twinpkg` → 运行态后台上传导入；<br>**在线模式**：编辑态场景列表点击「发布」→ 后端打包 `.twinpkg` 自动通过 HTTP 推送至目标运行态导入接口；<br>**密钥安全红线**：`harnsGateway` 反控所需的 RSA 私钥文件**绝不打进 `.twinpkg`**，统一在运行态 `etc/harns-twin-runtime/config.yaml` 中本地配置私钥路径 |
| **跨场景跳转与公共资源共享** | **场景按 `sceneId` 平级共享落库（方案 A）** + 数据源/数据集按 **ULID 主键幂等 Upsert** + **引用计数回收** | 1. **跨场景跳转/弹窗（`switchPage` / `openDialog`）**：编辑态发布场景 A 时可选「同时携带关联跳转场景（自动 BFS 提取 B、C，防循环）」；导入后 A、B、C 均按各自 `sceneId` 平级 Upsert 落入 `runtime_scene`——后续若只修改了公共弹窗 C，**只需单独重新发布 C**，所有引用 C 的主场景立即热更新生效；访客通过 `/runtime/<A的code>` 访问时，运行态基于场景引用图放行 A 可达链上的 B、C 并全程沿用 A 链接的鉴权与反控策略；<br>2. **数据源/数据集去重**：多个场景共用同一 `datasourceId` / `datasetId` 只落库 **1 条记录**，运行期共享同一内存连接池与实时流；导入新包按编辑态 `updatedAt` 更新最新配置并热重建连接池（防旧包倒退），现场手动覆盖过的连接（`local_override=1`）默认受保护（可勾选强制覆盖）；<br>3. **静态文件与图标**：静态文件按内容 `SHA256` 去重落盘；自定义图标/面板按场景单元内联固化；删除场景时校验引用关系并仅回收零引用的孤儿数据与文件 |
| **本期反控支持范围** | 按当前已实现的反控类型落地 | 支持 **`harnsGateway` 点位反控**、**`HTTP` 数据集调用** 与 **`WebSocket` 场景连接下发**（架构按通用 `datasetId` 白名单设计，后续扩展其他类型可直接复用） |

---

### 1.2 系统拓扑与运行链路

```mermaid
flowchart LR
  subgraph Studio["编辑态 Twin Studio (cmd/harns-twin-studio :32400)"]
    SUI["apps/studio 场景列表页<br/>(ScenesPage 发布/导出)"]
    SAPI["pkg/twin (场景/资源/数据/AI)"]
    SBND["pkg/twin/bundle 打包器"]
    SUI --> SAPI --> SBND
  end

  PKG[".twinpkg 自包含发布包<br/>(manifest + scenes/*.json +<br/>datasources + datasets + files)"]
  SBND -- "离线导出下载" --> PKG
  PKG -- "离线上传导入" --> RADM
  SBND -- "在线一键发布<br/>POST /api/rt-admin/v1/bundles/import<br/>(X-Deploy-Token)" --> RADM

  subgraph Runtime["轻量运行态 Harns Twin Runtime (cmd/harns-twin-runtime :32410)"]
    RADM["管理端 API (/api/rt-admin/v1)<br/>场景包管理 · 手动生成多链接 · 用户管理"]
    RPUB["访客大屏 API (/api/rt/v1)<br/>IP守卫 · 换票鉴权 · 可达场景图与白名单 · WS反控拦截"]
    RCACHE["进程内热点缓存<br/>(场景快照 + 引用可达图 + 链接策略)"]
    RDB[("SQLite (边缘默认)<br/>或 MySQL (平台同级)")]
    RPOOL["共享连接池 & 多路复用流 + 本地网关私钥签发<br/>(pkg/twin/datasource + dataset + hgtoken)"]
    RUI_ADM["apps/runtime (/admin 运维台)"]
    RUI_VIEW["apps/runtime (/runtime/:code 纯净大屏 / 拒绝页)"]

    RADM --> RDB
    RADM --> RCACHE
    RUI_ADM --> RADM
    RUI_VIEW --> RPUB
    RPUB --> RCACHE
    RPUB --> RPOOL
  end

  IOT["Harns IoT / 大屏电视 / 工控机浏览器"] -- "直接访问或 iframe 嵌套<br/>/runtime/:code(?token=...&deviceKey=...)" --> RUI_VIEW
```

---

## 2. 仓库目录与模块规划

严格遵循根目录 `AGENTS.md` 与 `docs/twin/AGENTS.md` 的分层红线，不引入任何新第三方依赖（复用 `go.mod` 已有的 `modernc.org/sqlite`、`go-sql-driver/mysql`、`gin`、`jwt/v5`、`gorilla/websocket`）：

```text
AI-harns-platform/
├── cmd/
│   ├── twin/                           # [已有] 编辑态服务端入口（补充在线发布目标配置项）
│   └── harns-twin-runtime/             # [新增] 独立运行态服务端入口（编译二进制名 harns-twin-runtime）
│       ├── main.go
│       ├── app/server.go               # Cobra 启动、目录初始化、优雅退出
│       ├── config/config.go            # SQLite / MySQL (+ 可选 Redis) 初始化、网关私钥加载与自动建表迁移
│       └── options/options.go          # 运行态配置项与 CLI flags（默认端口 32410、public-url、harns-gateway 私钥）
├── etc/
│   ├── twin/
│   │   ├── config.yaml                 # [修改] 增加 runtime 在线发布目标地址与 deploy-token 配置
│   │   └── config.package.yaml         # [修改] 同步增加 runtime 配置段
│   └── harns-twin-runtime/             # [新增] 运行态配置模板
│       ├── config.yaml                 # 本地开发配置（含 server.public-url、harns-gateway.api-private-key-file）
│       └── config.package.yaml         # 打包发布默认配置（默认 storage.driver: sqlite）
├── pkg/
│   ├── twin/
│   │   ├── bundle/                     # [新增] .twinpkg 依赖扫描、打包导出与校验解析（编辑态与运行态共用模型）
│   │   │   ├── spec.go                 # Manifest、BundleSceneUnit、ControlTarget、FileMapping 等结构定义
│   │   │   ├── scanner.go              # 按 sceneId 独立扫描每个场景及可选 BFS 关联场景、图标/面板、文件、数据集与反控白名单
│   │   │   ├── writer.go               # 生成 .twinpkg ZIP 流与 SHA256 校验清单（严格剔除网关私钥文件）
│   │   │   └── reader.go               # 解析并校验 .twinpkg ZIP 流（防 ZipSlip、校验 SHA256 与体积上限）
│   │   ├── publish/                    # [新增] 编辑态导出 .twinpkg 与在线推送到 harns-twin-runtime 的客户端及 Handler
│   │   ├── user/                       # [微调] SQL 兼容 SQLite 与 MySQL
│   │   ├── auth/                       # [微调] 抽出 SessionStore 接口（支持 Redis 实现 + 内存/SQLite 实现）
│   │   ├── datasource/                 # [微调] 支持 EvictDatasourcePool(datasourceID) 供导入更新数据源时热重建连接池
│   │   └── dataset/                    # [微调] 兼容 SQLite 存储并导出受白名单约束的查询、流订阅与反控钩子
│   └── twinruntime/                    # [新增] 运行态核心业务包
│       ├── migrate/                    # 内嵌 SQLite / MySQL 建表迁移与默认 admin / harns@iot 账号初始化
│       ├── store/                      # 运行态存储层（runtime_scene、runtime_scene_dep、runtime_publish_link、datasource 覆盖）
│       ├── cache/                      # 热点发布链接策略、场景快照与场景引用可达闭包内存缓存 + 访问计数 30s 批量刷盘
│       ├── importer/                   # .twinpkg 事务导入器（场景/数据源/数据集平级 ULID Upsert、updatedAt 比较、localOverride 保护、CAS 文件落盘、孤儿 GC）
│       ├── guard/                      # 源 IP / CIDR 白名单校验器、AccessToken 校验器、X-Runtime-Token JWT 签发与续期
│       ├── adminapi/                   # /api/rt-admin/v1 管理端 Handler（包导入、场景管理、手动新建/管理多链接、连接地址覆盖）
│       ├── publicapi/                  # /api/rt/v1 访客端 Handler（meta、bootstrap、refresh、bundle、reachable scene、dataset execute、WS stream、files）
│       └── web/server.go               # Gin 路由装配、根路径跳转 /admin、iframe 头处理、apps/runtime/dist SPA 静态托管
├── ui/twin/
│   ├── packages/
│   │   ├── schema/                     # [已有] 场景与资源模型定义
│   │   ├── engine-2d/                  # [已有] 2D 画布渲染引擎（Viewport2D）
│   │   ├── engine-3d/                  # [已有] 3D 画布渲染引擎（Viewport3D）
│   │   └── scene-runtime/              # [新增] 2D/3D 预览与运行态公共播放内核（@twin-studio/scene-runtime）
│   │       ├── package.json
│   │       ├── tsconfig.json
│   │       └── src/
│   │           ├── index.ts
│   │           ├── adapter.ts          # SceneRuntimeAdapter 接口（解耦 studio /api/v1 与 runtime /api/rt/v1）
│   │           ├── ScenePlayer.tsx     # 统一 2D/3D 预览/运行画布容器（自适应缩放、Viewport2D/3D、弹窗与二次确认浮层）
│   │           ├── event-runtime.ts    # 统一 2D/3D 交互事件与 20+ 动作执行器（切换场景、弹窗、反控、动画、面板、3D 漫游/视角等）
│   │           ├── data-coordinator.ts # 统一数据集轮询、实时 WS 流订阅、Harns IoT 设备订阅与连接脚本(open/message/close)调度
│   │           └── StageFrame.tsx      # 统一分辨率自适应缩放舞台（原 PreviewStageFrame 提炼）
│   ├── apps/
│   │   ├── studio/                     # [修改] 预览态改为复用 @twin-studio/scene-runtime；仅在 ScenesPage.tsx 增加「发布 / 导出离线包」弹窗
│   │   └── runtime/                    # [新增] 独立轻量运行态前端（@twin-studio/runtime，dev 端口 5176）
│   │       ├── index.html
│   │       ├── package.json
│   │       ├── tsconfig.json
│   │       ├── vite.config.ts
│   │       └── src/
│   │           ├── main.tsx
│   │           ├── App.tsx             # 轻量路由分发：/ -> /admin，/runtime/:publishCode -> Viewer，/login & /admin/* -> 运维台
│   │           ├── api/                # runtime-public-api.ts、runtime-stream.ts、runtime-admin-api.ts
│   │           ├── viewer/             # RuntimeViewerPage.tsx（注入 RuntimeAdapter 直接挂载 <ScenePlayer />）、RuntimeAccessDenied.tsx（直接拒绝页）
│   │           └── admin/              # LoginPage、SceneManagePage、PublishLinksDrawer、ImportBundleModal、DatasourceOverrideModal、UsersPage
└── hack/
    ├── lib/golang.sh                   # [修改] HARNSGATEWAY_SERVER_TARGETS 增加 cmd/harns-twin-runtime
    └── make-rules/
        ├── package.sh                  # [修改] 增加 harns-twin-runtime 二进制、etc/harns-twin-runtime 与 apps/runtime/dist 打包
        └── release.sh                  # [修改] 多平台构建发布包同步包含 harns-twin-runtime
```

---

## 3. `.twinpkg` 统一发布包详细规范（方案 A：场景按 `sceneId` 平级单元化）

### 3.1 压缩包目录结构（ZIP 标准格式）

采用**按 `sceneId` 平级独立单元**打包结构：无论单发某一个公共弹窗场景 C，还是发布主场景 A 时勾选「同时携带关联跳转场景（B、C）」，包内每个场景都是结构完全对称的 `scenes/<sceneId>.json`，导入运行态后按各自 `sceneId` 平级落入 `runtime_scene` 表：

```text
<scene-code-or-id>-v<version>.twinpkg
├── manifest.json                 # 发布包元信息、入口场景 ID、包含的场景摘要列表与文件完整性校验表
├── scenes/                       # 包内包含的 1..N 个平级场景单元（每个场景自带内联资源与直接依赖清单）
│   ├── <entrySceneId>.json       # BundleSceneUnit（本次点击发布的主目标场景）
│   └── <relatedSceneId>.json     # [可选] 勾选「同时携带关联跳转场景」时 BFS 自动提取的关联场景单元
├── datasources.json              # 包内所有场景绑定的数据源列表 Datasource[]（带 updatedAt，绝不含网关 RSA 私钥文件）
├── datasets.json                 # 包内所有场景绑定的数据集列表 Dataset[]（带 updatedAt）
└── files/                        # 包内所有场景与内联图标引用的静态文件（按内容 SHA256 命名）
    └── <sha256>.<ext>            # 如 a94a8fe5...ccb19.glb、f1d2d2f9...e320.png
```

### 3.2 `manifest.json` 与 `scenes/<sceneId>.json` 结构定义

**`manifest.json`**：

```json
{
  "formatVersion": "1.0",
  "packageId": "01JQX8...",
  "builtAt": "2026-12-29T03:00:00Z",
  "builtBy": "admin",
  "releaseVersion": "v1",
  "releaseNote": "初始化1号制冷站及关联详情弹窗",
  "credentialsIncluded": true,
  "includeRelatedScenes": true,
  "entrySceneId": "01JQX1...",
  "scenes": [
    {
      "id": "01JQX1...",
      "name": "1号制冷站组态监控",
      "category": "scada",
      "mode": "2d",
      "nodeCount": 128,
      "updatedAt": "2026-12-29T02:58:00Z",
      "archivePath": "scenes/01JQX1....json"
    },
    {
      "id": "01JQX2...",
      "name": "冷水机组详情弹窗",
      "category": "scada",
      "mode": "2d",
      "nodeCount": 36,
      "updatedAt": "2026-12-29T02:40:00Z",
      "archivePath": "scenes/01JQX2....json"
    }
  ],
  "datasourceIds": ["01JQX5..."],
  "datasetIds": ["01JQX6...", "01JQX7..."],
  "fileMappings": [
    {
      "originalUrl": "/api/v1/files/assets/01JQX9.glb",
      "archivePath": "files/a94a8fe5ccb19ba61c4c0873d391e987982fbbd3.glb",
      "sha256": "a94a8fe5ccb19ba61c4c0873d391e987982fbbd3",
      "ext": ".glb",
      "size": 4521984
    }
  ],
  "checksums": {
    "scenes/01JQX1....json": "sha256:...",
    "scenes/01JQX2....json": "sha256:...",
    "datasources.json": "sha256:...",
    "datasets.json": "sha256:..."
  }
}
```

**`scenes/<sceneId>.json`（`BundleSceneUnit`）**：

```json
{
  "id": "01JQX1...",
  "name": "1号制冷站组态监控",
  "description": "制冷站主画面",
  "category": "scada",
  "mode": "2d",
  "thumbnailUrl": "/api/rt/v1/files/f1d2d2f9...e320.png",
  "updatedAt": "2026-12-29T02:58:00Z",
  "scene": { "...": "固化且已重写内部文件 URL 后的 SceneDocument JSON" },
  "resources": [
    { "...": "该场景直接或嵌套使用到的自定义图标(symbol)与面板(panel) ResourceAsset" }
  ],
  "referencedSceneIds": ["01JQX2..."],
  "allowedDatasetIds": ["01JQX6..."],
  "allowedControlTargets": [
    {
      "datasetId": "01JQX6...",
      "transport": "harnsGateway",
      "variables": ["chiller_1_switch"],
      "allowAllVariables": false
    }
  ],
  "fileKeys": ["a94a8fe5ccb19ba61c4c0873d391e987982fbbd3.glb", "f1d2d2f9...e320.png"]
}
```

### 3.3 依赖自动扫描规则（`pkg/twin/bundle/scanner.go`）

1. **直接跨场景引用提取（`referencedSceneIds`）**：
   - 对任一 `SceneDocument`，扫描节点 `interactiveActions`、画布全局事件中动作类型为 `switchPage`（兼容 `switchScene`）、`openDialog` 引用的 `targetSceneId`（若填的是场景名则在编辑态打包时解析归一化为确定的场景 ULID `id`），记录到该场景单元的 `referencedSceneIds`。
   - 当用户勾选 `includeRelatedScenes = true`（默认开启）时，打包器从 `entrySceneId` 出发做有向图 BFS（维护 `visitedScenes` 安全处理 `A <-> B` 双向跳转环），把所有可达关联场景各自构建为独立的 `BundleSceneUnit` 放入 `scenes/`。
   - 当用户取消勾选 `includeRelatedScenes = false`（例如仅单独热更新公共弹窗 C）时，`scenes/` 仅打包 `C.json` 一个单元，体积最小、秒级推送。
2. **场景级内联自定义资源提取（`resources`）**：
   - 扫描该场景所有 2D/3D 节点中 `type === 'resource-instance'`（`resourceAssetId`）、面板控制 `panel` 引用、3D 复合模型引用，将该场景用到的 `ResourceAsset` 递归收集进该 `BundleSceneUnit.resources`。
3. **场景级数据集白名单提取（`allowedDatasetIds`）**：
   - 节点级 `node.bindings[]`、`node.chartData.bindingSlot` 中 `datasetConfig.items[].datasetId`、`dataPointConfig.datasetId`；
   - 场景级连接 `scene.connections[]` 绑定的 `datasetId`；
   - 交互动作 `interfaceControl` / `issuingControl` 引用的 `datasetId`。
4. **场景级反控目标白名单提取（`allowedControlTargets`）**：
   - 扫描该场景交互动作中 `type === 'issuingControl'`（本期支持 `harnsGateway`、`http`、`ws`）绑定的 `datasetId` 与目标变量/点位名（若由转换脚本或自定义参数动态指定则标记该 `datasetId` 下 `allowAllVariables: true`，仍严格锁定在该 `datasetId` 内）。
5. **数据源汇总提取**：
   - 汇总包内全部 `BundleSceneUnit.allowedDatasetIds` 反查对应的 `datasourceId`，写入 `datasources.json`（离线导出弹窗支持勾选项「包含数据源连接凭证」，默认开启；取消勾选则将 `password/token/secret` 字段置空脱敏导出；**`harns-gateway` 系统级 RSA 私钥从不进入包内**）。
6. **静态文件提取与路径重写**：
   - 扫描各场景背景图、缩略图、节点 `imageUrl`/`modelUrl`/`hdrUrl`/`audioUrl`、样式背景图中指向 `/api/v1/files/...` 的本地文件，计算内容 `SHA256` 写入 `files/<sha256>.<ext>`，并在各 `BundleSceneUnit` 的快照中将 URL 重写为运行态只读路径 `/api/rt/v1/files/<sha256>.<ext>`，同时将该场景用到的文件名记入 `BundleSceneUnit.fileKeys` 以支撑精确按场景引用计数回收。

### 3.4 多场景导入幂等合并、关联场景热更新与数据源覆盖算法（`pkg/twinruntime/importer`）

当运行态导入一个 `.twinpkg`（含可选参数 `forceOverrideDatasources bool`，默认 `false`）时，在单个数据库事务中执行：

1. **静态文件 CAS 落盘**：遍历 `files/<sha256>.<ext>`，若运行态 `file-dir/<sha256>.<ext>` 已存在且大小匹配则直接跳过（多场景共用同一 3D 模型/底图零重复占用），否则原子写入临时文件后 `os.Rename` 落盘。
2. **数据源（`datasource`）合并规则**：
   - 若 `id` 在运行态不存在：直接插入，置 `local_override = 0`，`source_updated_at = pkgDs.UpdatedAt`。
   - 若 `id` 已存在：
     - 若 `existing.LocalOverride == 1 && !forceOverrideDatasources`：**保持运行态现场修改过的 `config`（IP/端口/密码）不变**，仅更新名称/备注；
     - 否则比较时间戳：仅当 `pkgDs.UpdatedAt >= existing.SourceUpdatedAt`（或 `forceOverrideDatasources == true`）时，用包内新配置更新 `datasource`（若包为脱敏包 `credentialsIncluded == false` 且旧记录已有密码，则保留旧密码字段），置 `local_override = 0`，并在事务提交后调用 **`datasource.EvictDatasourcePool(ds.ID)` 热关闭旧连接池、按新配置重建**；
     - 若 `pkgDs.UpdatedAt < existing.SourceUpdatedAt`：忽略旧包中的过期数据源配置，防止历史旧包倒退覆盖新配置。
3. **数据集（`dataset`）合并规则**：
   - 按 `id` 唯一主键 Upsert：不存在则插入；已存在且 `pkgDataset.UpdatedAt >= existing.SourceUpdatedAt` 时更新 `query_config`、`fields_schema`、`refresh_interval_ms` 等定义（所有共用该 `datasetId` 的场景自动受益并共享同一条流订阅）。
4. **平级场景单元合并（`runtime_scene`）**：
   - 遍历包内 `scenes/*.json` 中的每个 `BundleSceneUnit`：
     - 对于本次明确发布的入口场景（`unit.ID == manifest.EntrySceneId`）：直接按 `id` Upsert 更新 `runtime_scene`（更新 `scene_json`、`resources_json`、`referenced_scene_ids`、`allowed_dataset_ids`、`allowed_control_targets`、`release_version`、`source_updated_at`）；
     - 对于顺带打包进来的关联场景（`unit.ID != manifest.EntrySceneId`）：若运行态尚不存在该场景，或 `unit.UpdatedAt >= existing.SourceUpdatedAt`，则同步 Upsert 更新；若运行态中该关联场景已经是单独热更新过的更新版本（`existing.SourceUpdatedAt > unit.UpdatedAt`），则**保留运行态更新的版本不被旧快照回退**！
   - **默认不自动生成链接，且无损保留已有链接**：首次导入的场景在 `runtime_publish_link` 中默认 **0 条链接**（由管理员在运行态后台手动点击生成）；已存在场景升级重发时，原有全部 `runtime_publish_link` 的 `publish_code`、`access_token`、IP 白名单和反控开关**原封不动保留**。
5. **重建场景级依赖图（`runtime_scene_dep`）与刷新可达缓存**：
   - 对本次实际插入或更新的每个 `unit.ID`，先删除其旧的 `runtime_scene_dep` 行，再批量写入：
     - 跨场景引用：`(unit.ID, 'scene', targetSceneId)`
     - 数据源引用：`(unit.ID, 'datasource', dsId)`
     - 数据集引用：`(unit.ID, 'dataset', datasetId)`
     - 物理文件引用：`(unit.ID, 'file', fileKey)`
   - 事务提交后调用 `RuntimeCache.ReloadSceneGraph()` 重算内存中的场景可达闭包（`ReachableScenes`）与合并白名单！
   - **局部热更新效果**：当公共弹窗 `C` 新增了一个数据集 `D_new` 并单独发布 `C` 到运行态后，`RuntimeCache` 重算得出 `A -> C` 可达，通过 `/runtime/<A的链接>` 打开大屏并点开弹窗 `C` 时，前端拉取到最新 `C`，且 `A` 会话的有效白名单自动动态包含 `D_new`，无需重发 `A`！

---

## 4. 运行态数据库设计（SQLite & MySQL 双驱动统一 DDL）

### 4.1 双驱动工程约定

- **SQLite 初始化参数**（`cmd/harns-twin-runtime/config`）：
  打开 `modernc.org/sqlite` 后立即执行：
  ```sql
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA busy_timeout = 5000;
  PRAGMA foreign_keys = ON;
  ```
  配合进程内 `RuntimeCache` 实现运行期大屏访问 **0 磁盘读阻塞**。
- **SQL 编写红线**：所有运行态 Store 统一使用 `?` 占位符，JSON 列在 SQLite 与 MySQL 中统一按 `TEXT` / `LONGTEXT` 存取（在 Go 层 `json.Marshal/Unmarshal`），时间统一存 UTC `DATETIME` / RFC3339，主键统一 `VARCHAR(64)`（ULID），Upsert 按驱动封装辅助函数（MySQL `ON DUPLICATE KEY UPDATE` / SQLite `ON CONFLICT(id) DO UPDATE`）。

### 4.2 核心表结构清单

1. **`users` 表**：直接复用 `pkg/twin/user` 表结构，首次启动自动播种与编辑态一致的默认管理员账号 `admin / harns@iot`。
2. **`runtime_session` 表**（未配置 Redis 时作为管理后台用户登录会话存储）：
   - `session_id VARCHAR(64) PRIMARY KEY`、`user_id VARCHAR(64)`、`user_name VARCHAR(64)`、`ip VARCHAR(64)`、`user_agent VARCHAR(255)`、`expires_at DATETIME`、`created_at DATETIME`。
3. **`datasource` 表**（在编辑态 `datasource` 表基础上增加 2 个运行态同步控制列）：
   - 原有列：`id`, `name`, `code`, `type`, `db_type`, `status`, `config`, `last_connect_status`, `last_connect_error`, `last_connect_time`, `description`, `created_by`, `updated_by`, `created_at`, `updated_at`
   - 新增列：
     - `local_override TINYINT NOT NULL DEFAULT 0`（`1` 表示运维在运行态手动修改过现场连接参数，导入新包时默认保护）
     - `source_updated_at DATETIME NULL`（记录来自编辑态包的原始更新时间，用于新旧判断）
4. **`dataset` 表**：与编辑态 `dataset` 表一致，额外增加 `source_updated_at DATETIME NULL`。
5. **`runtime_scene` 表**（平级共享的运行态场景快照表）：
   | 字段 | 类型 | 说明 |
   |---|---|---|
   | `id` | `VARCHAR(64)` PK | 场景 ULID（与编辑态 `scene.id` 一致） |
   | `category` | `VARCHAR(16)` | `dashboard` / `scada` / `scene3d` |
   | `name` | `VARCHAR(128)` | 场景名称 |
   | `description` | `TEXT` | 场景说明 |
   | `mode` | `VARCHAR(16)` | `2d` / `3d` |
   | `release_version` | `VARCHAR(32)` | 最近发布版本号（如 `v1`, `v2`） |
   | `release_note` | `VARCHAR(512)` | 发布备注 |
   | `package_id` | `VARCHAR(64)` | 最近一次更新该场景的 `.twinpkg` 包 ID |
   | `thumbnail_url` | `MEDIUMTEXT` | 封面缩略图（Base64 或 `/api/rt/v1/files/...`） |
   | `scene_json` | `LONGTEXT` | 场景固化 `SceneDocument` JSON |
   | `resources_json` | `LONGTEXT` | 该场景内联自定义图标/面板数组 JSON（`ResourceAsset[]`） |
   | `referenced_scene_ids` | `TEXT` | JSON 字符串数组，该场景直接跳转/弹窗引用的目标 `sceneId` 列表 |
   | `allowed_dataset_ids` | `TEXT` | JSON 字符串数组，该场景自身绑定的数据集白名单 |
   | `allowed_control_targets` | `TEXT` | JSON 数组，该场景自身包含的反控数据集与点位白名单 |
   | `status` | `TINYINT` | `1=上线运行`, `0=整场景停用下线` |
   | `source_updated_at` | `DATETIME` | 编辑态该场景的 `updatedAt` |
   | `imported_by` | `VARCHAR(64)` | 导入操作人（或 `online-deploy`） |
   | `imported_at` | `DATETIME` | 最近导入时间 |
6. **`runtime_scene_dep` 表**（跨场景引用图与公共资源引用计数表）：
   | 字段 | 类型 | 说明 |
   |---|---|---|
   | `scene_id` | `VARCHAR(64)` | 引用方 `runtime_scene.id` |
   | `dep_type` | `VARCHAR(16)` | `'scene'` \| `'datasource'` \| `'dataset'` \| `'file'` |
   | `dep_id` | `VARCHAR(128)` | 被引用的 `runtime_scene.id` / `datasource.id` / `dataset.id` / `<sha256>.<ext>` |
   | 联合主键 | `(scene_id, dep_type, dep_id)` | 另建索引 `idx_dep_target (dep_type, dep_id)`：删场景时既可校验是否有其他主场景正在引用该子场景（`dep_type='scene'`），又可 O(1) 判断公共数据源/数据集/文件是否已零引用可回收 |
7. **`runtime_publish_link` 表**（一场景多发布链接与独立权限/反控策略表）：
   | 字段 | 类型 | 说明 |
   |---|---|---|
   | `id` | `VARCHAR(64)` PK | 链接记录 ULID |
   | `scene_id` | `VARCHAR(64)` | 入口场景 `runtime_scene.id`（建索引 `idx_link_scene`） |
   | `name` | `VARCHAR(128)` | 链接用途名称（如「车间大屏只读」「中控台带反控」「Harns IoT 嵌套」） |
   | `publish_code` | `VARCHAR(32)` UNIQUE | 对外短链标识（如 `p_8fK3mX9qL2nR4vW7`，16~20 位高熵 Base62） |
   | `auth_mode` | `VARCHAR(16)` | `'public'`（公开访问） \| `'accessToken'`（Token 校验） |
   | `access_token` | `VARCHAR(128)` | `auth_mode='accessToken'` 时的访问令牌（如 `trk_<32位随机串>`，支持复制完整 URL 与一键重置） |
   | `ip_whitelist` | `TEXT` | 逗号或换行分隔的源 IP / CIDR 列表（如 `192.168.1.0/24, 10.0.0.8`；空串表示不限 IP） |
   | `allow_control` | `TINYINT` | `0=禁止反控（纯只读）`，`1=允许反控下发` |
   | `expires_at` | `DATETIME NULL` | 过期时间（`NULL` 表示永久有效） |
   | `enabled` | `TINYINT` | `1=启用`，`0=停用` |
   | `policy_version` | `BIGINT` | 每次修改鉴权方式、重置 Token、改 IP 白名单、改反控开关或停用时 `+1`，使已签发的旧会话令牌立即失效 |
   | `visit_count` | `BIGINT` | 累计访问次数（内存累加定时刷盘） |
   | `last_visit_at` | `DATETIME NULL` | 最近访问时间 |
   | `last_visit_ip` | `VARCHAR(64)` | 最近访问客户端源 IP |
   | `created_by` / `updated_by` | `VARCHAR(64)` | 审计字段 |
   | `created_at` / `updated_at` | `DATETIME` | 时间戳 |

---

## 5. 接口契约、配置规范与安全校验流水线

> 统一响应体遵循全仓规范：成功 `{"code": 200, "message": "success", "data": ...}`，失败返回对应 HTTP 状态码与业务错误码。

### 5.1 运行态核心配置（`etc/harns-twin-runtime/config.yaml`）

```yaml
server:
  host: "0.0.0.0"
  port: 32410
  # 对外生成完整发布链接 URL 时的前缀（留空则管理端前端默认按当前浏览器访问 Origin 拼接）
  public-url: ""
  file-dir: "file/harns-twin-runtime"
  front-dir: ""

storage:
  # 默认 sqlite（边缘单二进制零外部依赖）；平台同级部署可切换为 mysql
  driver: "sqlite"
  sqlite-path: "data/harns-twin-runtime/runtime.db"

mysql:
  host: "127.0.0.1"
  port: 3306
  user: "root"
  password: ""
  database: "harns_twin_runtime"

security:
  jwt-secret: ""
  # 供编辑态在线一键发布推送 .twinpkg 认证的部署令牌（留空则禁用免登录远程部署推送，仅允许运行态管理员登录上传）
  deploy-token: ""
  trusted-proxies:
    - "127.0.0.1"
    - "::1"

# 网关数据源反控与同步所需的本地 RSA 私钥（绝不随 .twinpkg 分发，由运行态本地配置）
harns-gateway:
  api-private-key-file: "keys/api-token/api-token-private.pem"
  token-issuer: "harns-twin-runtime"
  token-ttl-minutes: 10
```

### 5.2 源 IP 提取、`iframe` 直嵌与拒绝页规范

1. **真实源 IP 防伪造提取**：
   - Gin 引擎调用 `router.SetTrustedProxies(cfg.Security.TrustedProxies)`，统一通过 `c.ClientIP()` 获取客户端 IP：只有请求直接来自受信任反代时才解析 `X-Forwarded-For` / `X-Real-IP`，杜绝外部客户端伪造请求头绕过 `ip_whitelist`。
   - `guard.MatchIPWhitelist(clientIP, whitelist)` 原生支持 IPv4/IPv6 单地址（`192.168.1.10`）与 CIDR 网段（`192.168.1.0/24`）。
2. **原生 `iframe` 直嵌支持**：
   - 运行态 `/runtime/:publishCode` 与 `/api/rt/v1/*` **不设置** `X-Frame-Options: DENY/SAMEORIGIN`，默认允许被 Harns IoT 或外部大屏门户通过 `<iframe src="...">` 直接嵌套。
   - **URL 访问格式**：
     - 公开链接：`<public-url-or-origin>/runtime/p_8fK3mX9qL2nR`
     - `accessToken` 链接：`<public-url-or-origin>/runtime/p_3nQ7v4bT9mK2?token=trk_xxxxxxxx`
     - 传业务上下文变量（可选）：直接追加 Query 参数，如 `&deviceKey=chiller-01&zone=A栋`（运行态前端自动将除 `token` 外的 Query 参数注入场景全局变量）。
3. **鉴权失败直接展示拒绝页**：
   - 访问 `/runtime/:publishCode` 时，若链接不存在、未启用、已过期、IP 未命中白名单、`authMode == "accessToken"` 但 URL 未携带 `?token=` 或 Token 不匹配，前端**一律直接渲染纯净的运行态访问拒绝页（`RuntimeAccessDenied`）**，不弹口令输入框，也不跳转 `/login` 管理后台登录页。

### 5.3 运行态访客端大屏接口（`/api/rt/v1/*`）

与管理后台物理隔离，**绝不读取管理端 Cookie/Authorization**，专用请求头 `X-Runtime-Token: <runtimeJwt>`：

1. **`POST /api/rt/v1/bootstrap`**（首屏一步校验并换发短期运行态会话令牌）
   - 入参：`{ "publishCode": "p_3nQ7...", "token": "trk_..." }`（也可通过 Header `X-Access-Token` 传 `token`）。
   - 校验流水线：
     1. 链接是否存在且 `link.enabled == 1`；
     2. 入口场景 `entryScene.status == 1`；
     3. 未超 `link.expires_at`；
     4. `c.ClientIP()` 命中 `link.ip_whitelist`；
     5. 若 `link.authMode == "accessToken"`，`token` 非空且通过 `subtle.ConstantTimeCompare` 常量时间比对（不通过直接返回 `403`）。
   - 签发短期 `runtimeToken`（JWT，默认有效期 2 小时），Claims 包含：`{ linkId, publishCode, entrySceneId, policyVersion, allowControl }`。
   - 异步累加该链接 `visit_count`、记录 `last_visit_at` 与 `last_visit_ip`。
   - 前端拿到 `runtimeToken` 保存在当前 Tab 内存中，并立即调用 `window.history.replaceState` 清除浏览器地址栏中的 `token=...` 参数。
2. **`POST /api/rt/v1/refresh`**（大屏 7×24h 常开静默续期，前端每 90 分钟自动调用）
   - 校验当前 `X-Runtime-Token` 未过期，且内存中该链接仍处于 `enabled == 1`、未到期、`policyVersion` 一致、`c.ClientIP()` 仍命中 `ip_whitelist` → 签发新的 `runtimeToken`。
   - *即时吊销效果*：一旦管理员在后台重置了 Token、改了 IP 白名单、关了反控开关或停用了链接，`policyVersion` 递增，所有已打开页面的后续 API 请求与 WS 消息立刻在内存校验层被拦截断开并切至拒绝页！
3. **`GET /api/rt/v1/bundle`**（拉取入口场景包）
   - 鉴权：`RuntimeGuard` 中间件（验 `X-Runtime-Token` + `policyVersion` + 实时 `ip_whitelist`）。
   - 返回入口场景 `entrySceneId` 的 `{ scene, resources, referencedSceneIds, reachableScenesMeta, allowControl }`（支持基于 `packageId + sourceUpdatedAt` 的 `ETag`）。
4. **`GET /api/rt/v1/scenes/:targetSceneId`**（按需加载跨场景跳转 `switchPage` / 弹窗 `openDialog` 目标场景）
   - 鉴权：`RuntimeGuard` 中间件 + **可达图边界校验：`targetSceneId` 必须属于 `RuntimeCache.ReachableSceneIDs(claims.entrySceneId)` 且 `targetScene.status == 1`**（防止通过 A 的链接越权拉取与 A 毫无引用关系的未授权场景 X），否则返回 `403 Forbidden`。
   - 返回运行态 `runtime_scene` 中最新版本的 `{ scene, resources, referencedSceneIds }`（单独热更新公共弹窗 C 后无需重发 A 即刻生效），整个跳转/弹窗会话继续保持在当前 `/runtime/:publishCode` 下并继承该链接的 `allowControl` 与鉴权策略。
5. **`POST /api/rt/v1/datasets/:datasetId/execute`**（运行态拉取型数据集执行，同时承载 `HTTP` 反控数据集执行）
   - 鉴权：`RuntimeGuard` 中间件 + **强制可达白名单检查：`datasetId ∈ EffectiveAllowedDatasets(claims.entrySceneId)`**（即入口场景及所有可达关联场景的数据集白名单并集）；若该请求来自反控动作或该数据集属于反控目标且 `claims.allowControl == false`（通过请求标记与反控目标识别校验），只读链接一律拦截返回 `403 Forbidden`。
6. **`GET /api/rt/v1/stream?rt=<runtimeToken>`**（运行态多路复用实时 WebSocket）
   - 建连校验 `rt`、`policyVersion` 与 `c.ClientIP()` `ip_whitelist`。
   - 上行客户端发 `subscribe` 时：**逐个校验 `datasetId ∈ EffectiveAllowedDatasets(claims.entrySceneId)`**，越权订阅直接拒绝。
   - 上行客户端发 `control`（`harnsGateway` 点位反控 / `ws` 场景连接发送消息）时：**双重硬校验**：
     1. 当前链接 `link.allowControl == true`（只读链接一律拒绝）；
     2. 目标 `datasetId`（及变量名）命中 `EffectiveControlTargets(claims.entrySceneId)`。
7. **`GET /api/rt/v1/files/*filepath`**（静态图片/3D 模型/音视频只读文件流）
   - 仅从运行态 `file-dir` 只读输出 `<sha256>.<ext>`，带强缓存头 `Cache-Control: public, max-age=31536000, immutable`。

### 5.4 运行态管理端接口（`/api/rt-admin/v1/*`）

由运行态用户登录 JWT（`Authorization: Bearer <adminJwt>`）保护；其中 `POST /bundles/import` 同时支持编辑态在线发布携带的 `X-Deploy-Token`：

- **公共系统配置摘要**：
  - `GET /api/rt-admin/v1/system/info`（返回 `publicUrl` 等前端拼接复制链接所需的非敏感信息）
- **认证与用户管理**：
  - `POST /api/rt-admin/v1/auth/login`、`POST /logout`、`GET /me`
  - `GET|POST /api/rt-admin/v1/users`、`GET|PUT|DELETE /users/:id`、`PATCH /users/:id/status`、`PUT /users/:id/password`
- **发布包导入与场景管理**：
  - `POST /api/rt-admin/v1/bundles/import`（`multipart/form-data`: `file` 为 `.twinpkg`，`forceOverrideDatasources=true|false`；**导入后不自动创建发布链接**，返回本次导入/更新的 `entrySceneId`、`importedScenes[]`、`datasourcesSummary`）
  - `GET /api/rt-admin/v1/scenes`（分页/关键字/分类查询已导入场景列表，附带链接数量、被哪些场景引用/引用了哪些场景摘要、数据源健康状态）
  - `GET /api/rt-admin/v1/scenes/:id`（场景详情、关联跳转场景列表、依赖的数据源列表及该场景下的发布链接列表）
  - `PATCH /api/rt-admin/v1/scenes/:id/status`（整场景上线/下线）
  - `DELETE /api/rt-admin/v1/scenes/:id`（删除场景：若仍有其他场景在 `runtime_scene_dep` 中引用该场景，默认返回业务错误提示哪些场景引用了它，需传 `?force=true` 才强制删除；删除后自动按 `runtime_scene_dep` 清理零引用的孤儿数据源、数据集与物理文件）
- **一场景多发布链接管理（手动点击生成）**：
  - `GET /api/rt-admin/v1/scenes/:id/links`
  - `POST /api/rt-admin/v1/scenes/:id/links`（管理员手动点击「新建发布链接」触发：传入 `name`, `authMode`, `ipWhitelist`, `allowControl`, `expiresAt`；生成唯一 `publish_code`，若 `authMode='accessToken'` 自动生成 `trk_...`）
  - `PUT /api/rt-admin/v1/links/:linkId`（修改链接策略，自动递增 `policy_version`）
  - `PATCH /api/rt-admin/v1/links/:linkId/status`（单条链接启用/停用，递增 `policy_version`）
  - `POST /api/rt-admin/v1/links/:linkId/reset-token`（一键重新生成 `accessToken`，递增 `policy_version`，旧 Token 立即作废）
  - `DELETE /api/rt-admin/v1/links/:linkId`
- **已导入数据源现场连接覆盖（极简运维能力，无新建/删除）**：
  - `GET /api/rt-admin/v1/scenes/:id/datasources`（查看该场景及可达子场景依赖的数据源脱敏连接信息与 `localOverride` 状态）
  - `PUT /api/rt-admin/v1/datasources/:dsId/connection`（修改现场 IP/端口/账号密码，置 `local_override = 1` 并立即热重建连接池）
  - `POST /api/rt-admin/v1/datasources/:dsId/test`（现场连通性测试）
  - `DELETE /api/rt-admin/v1/datasources/:dsId/override`（解除 `local_override = 0` 锁定，允许下次导入包时跟随包内配置）

### 5.5 编辑态场景列表新增导出与在线发布接口（`cmd/harns-twin-studio` `/api/v1/scenes/:id/*`）

> 仅挂载于编辑态**场景列表页**（`ScenesPage.tsx` 场景卡片菜单），画布编辑器内部无发布入口。

1. **`GET /api/v1/scenes/:id/publish-preview`**（打开发布弹窗时预扫描依赖摘要）
   - 返回该场景关联引用的跳转/弹窗场景列表 `relatedScenes[]`、数据源列表 `datasources[]`、数据集数量等，供用户在弹窗中确认是否勾选「同时携带关联跳转场景」。
2. **`POST /api/v1/scenes/:id/export-bundle`**（离线模式导出）
   - 入参：`{ "includeRelatedScenes": true, "includeCredentials": true, "releaseVersion": "v1", "releaseNote": "" }`
   - 响应：`Content-Type: application/zip`，`Content-Disposition: attachment; filename="<sceneName>-<releaseVersion>.twinpkg"`。
3. **`POST /api/v1/scenes/:id/publish`**（在线模式推送到运行态）
   - 入参：`{ "runtimeUrl": "", "includeRelatedScenes": true, "forceOverrideDatasources": false, "releaseVersion": "v1", "releaseNote": "" }`（`runtimeUrl` 留空时默认使用编辑态 `etc/harns-twin-studio/config.yaml` 中配置的 `runtime.endpoint` 与 `runtime.deploy-token`）。
   - 流程：编辑态后端内存中生成 `.twinpkg` → `POST <runtimeUrl>/api/rt-admin/v1/bundles/import` → 返回 `{ entrySceneId, importedScenes, runtimeAdminUrl }`，弹窗提示“已成功同步至运行态，请前往运行态后台创建或管理发布链接”并提供「打开运行态管理台」快捷按钮。

---

## 6. 分步开发计划（Phase 1 ~ Phase 7）

整个工程拆分为 **7 个边界清晰、可逐步编译测试验收的阶段**，按依赖顺序自底向上推进：

---

### Phase 1：底层复用层双驱动兼容改造与 `.twinpkg` 打包/解包引擎

- **阶段目标**：在不破坏现有编辑态 `cmd/harns-twin-studio` 任何功能的前提下，完成底层共享包的 SQLite/MySQL 兼容微调，并实现支持**方案 A（按 `sceneId` 平级场景单元）**的 `.twinpkg` 依赖扫描、打包写出与安全读取解析。
- **涉及文件**：
  - 修改 `pkg/twin/user/store.go`：检查并消除 MySQL 专有语法，确保在 SQLite 与 MySQL 下均可通过测试。
  - 修改 `pkg/twin/auth/auth.go`：将 Redis 会话存取抽象为 `SessionStore` 接口（提供 `RedisSessionStore` 与基于 SQL/内存的 `LocalSessionStore` 两种实现，编辑态继续走 Redis，运行态无 Redis 时零依赖运行）。
  - 修改 `pkg/twin/datasource/`：导出 `EvictDatasourcePool(datasourceID string)`，支持配置变更时热关闭旧连接池；兼容 SQLite 存储 `datasource` 表。
  - 修改 `pkg/twin/dataset/`：兼容 SQLite 存储 `dataset` 表。
  - 新增 `pkg/twin/bundle/{spec.go,scanner.go,writer.go,reader.go,bundle_test.go}`。
- **核心实现要点**：
  - `scanner.go` 按平级 `BundleSceneUnit` 独立提取每个场景的内联自定义图标/面板、绑定数据集、反控目标（`harnsGateway`、`http`、`ws`）、直接引用场景 `referencedSceneIds` 与静态文件列表 `fileKeys`，支持 `includeRelatedScenes=true|false` 及 `A <-> B` 循环跳转防死循环 BFS；绝不打包系统级网关私钥文件。
  - `reader.go` 增加安全防护：单包总解压上限校验、路径穿越（ZipSlip `..`）拦截、文件 `SHA256` 完整性校验。
- **阶段验收标准**：
  - `go test -vet=off ./pkg/twin/...` 全绿；
  - 单测构造包含 `主场景 A <-> 子场景 B` + `公共弹窗 C` + 自定义图标 + 2 个数据集（含 1 个反控动作）+ 本地图片的场景集，分别测试 `includeRelatedScenes=true`（产出 3 个平级 `BundleSceneUnit`）与单独打包 `C`（`includeRelatedScenes=false`，仅产出 `C` 1 个单元），断言白名单、文件路径重写与 `SHA256` 100% 一致。

---

### Phase 2：`cmd/harns-twin-runtime` 独立进程骨架、SQLite/MySQL 双驱动存储与用户认证

- **阶段目标**：搭建独立的 `cmd/harns-twin-runtime` 服务端可执行程序，支持 `sqlite`（默认单二进制开箱即跑）与 `mysql` 双存储切换，加载本地 `harns-gateway` 私钥配置与 `server.public-url`，完成运行态自动建表迁移与管理后台登录/用户管理接口。
- **涉及文件**：
  - 新增 `cmd/harns-twin-runtime/{main.go,app/server.go,config/config.go,options/options.go}`
  - 新增 `etc/harns-twin-runtime/{config.yaml,config.package.yaml}`
  - 新增 `pkg/twinruntime/migrate/{migrate.go,sql_sqlite.go,sql_mysql.go}`
  - 新增 `pkg/twinruntime/store/{store.go,scene_store.go,link_store.go,dep_store.go,datasource_store.go}`
  - 新增 `pkg/twinruntime/cache/{cache.go,visit_flusher.go}`
- **核心实现要点**：
  - `etc/harns-twin-runtime/config.yaml` 默认监听 `32410`、`server.public-url: ""`、`storage.driver: sqlite`、`sqlite-path: data/harns-twin-runtime/runtime.db`、`file-dir: file/harns-twin-runtime`、包含 `security.deploy-token`、`security.trusted-proxies` 以及 `harns-gateway.api-private-key-file`。
  - 启动时自动建表并播种默认 `admin / harns@iot` 管理员；接入 `/healthz`、`/readyz`、`/api/rt-admin/v1/system/info` 以及 `/api/rt-admin/v1/auth/*`、`/api/rt-admin/v1/users/*`。
  - 实现 `RuntimeCache`（缓存链接策略、场景快照及基于 `referenced_scene_ids` 计算的**场景可达闭包图与动态合并白名单**）及每 30 秒批量刷写 `visit_count` 的后台协程。
- **阶段验收标准**：
  - 在不启动 MySQL、Redis、MinIO 的情况下，直接 `go run ./cmd/harns-twin-runtime` 即可在本地自动创建 `runtime.db` 启动并完成 `admin / harns@iot` 登录与用户增删改查；
  - 切换 `driver: mysql` 时同样通过 Store 层全部单测。

---

### Phase 3：运行态 `.twinpkg` 事务导入引擎、平级场景热更新、资源去重与多链接管理 API

- **阶段目标**：在运行态管理端实现 `.twinpkg` 导入合并、跨场景平级共享热更新、多场景公共数据源/数据集幂等共享、删场景引用保护与孤儿回收、手动新建多条发布链接 CRUD 与现场数据源连接覆盖接口。
- **涉及文件**：
  - 新增 `pkg/twinruntime/importer/{importer.go,gc.go,importer_test.go}`
  - 新增 `pkg/twinruntime/adminapi/{bundle_handler.go,scene_handler.go,link_handler.go,datasource_handler.go}`
- **核心实现要点**：
  - 严格落实第 3.4 节导入合并规则：
    1. **默认 0 链接**：导入新场景不自动创建任何发布链接，重发已有场景保留原有全部发布链接不变；
    2. **关联场景局部热更新**：先导入 `A (含子弹窗 C)`，随后单独修改 `C`（新增数据集 `D_new`）并单独导入 `C.twinpkg` → `runtime_scene` 中 `C` 更新为新版本，`A` 的可达数据集白名单自动包含 `D_new`；若之后有人误导了带旧版 `C` 的旧包，`C` 因 `source_updated_at` 更新而不被旧包回退；
    3. **数据源版本与现场覆盖保护**：新 `updatedAt` 更新数据源并触发 `EvictDatasourcePool`；旧包不倒退；`local_override = 1` 默认保留现场 IP，除非 `forceOverrideDatasources=true`；
    4. **删除保护与引用计数 GC**：删除正在被 `A` 引用的子场景 `C` 时默认拦截提示（除非 `force=true`）；删除 `A` 时保留仍被其他场景引用的数据源、数据集与文件，仅清理零引用孤儿资源。
- **阶段验收标准**：
  - 针对上述全部合并、热更新与 GC 边界编写表驱动单元测试（`importer_test.go`）并 100% 通过；
  - 管理端手动创建多链接、修改策略、启停、重置 `accessToken`（验证 `policy_version` 自增）与数据源连接测试接口全部调通。

---

### Phase 4：运行态访客大屏网关（源 IP 白名单、Token 换票、可达场景加载与反控硬拦截）

- **阶段目标**：实现物理隔离的 `/api/rt/v1/*` 访客运行态接口组与多路复用 WebSocket 流，焊死安全边界。
- **涉及文件**：
  - 新增 `pkg/twinruntime/guard/{ip_guard.go,token_guard.go,guard_test.go}`
  - 新增 `pkg/twinruntime/publicapi/{bootstrap_handler.go,bundle_handler.go,scene_handler.go,dataset_handler.go,stream_handler.go,file_handler.go}`
  - 新增 `pkg/twinruntime/web/server.go`
- **核心实现要点**：
  - 实现 `bootstrap`（缺失或错误 Token 直接 `403`）→ `refresh` 换票链路与 `X-Runtime-Token` 中间件。
  - 源 IP/CIDR 实时校验：每次 HTTP 请求与 WS 建连均核对 `c.ClientIP()` 与内存缓存中最新的 `link.ip_whitelist` 及 `link.policy_version`。
  - 实现 `GET /api/rt/v1/scenes/:targetSceneId`：严格校验 `targetSceneId ∈ ReachableSceneIDs(entrySceneId)`，阻断跨未关联场景越权访问。
  - 数据集执行与 WS 订阅强制校验 `datasetId ∈ EffectiveAllowedDatasets(entrySceneId)`。
  - 反控硬拦截：WS 下行 `control`（`harnsGateway` 点位反控 / `ws` 连接下发）及 `HTTP` 反控动作请求强制校验 `link.allowControl == true` 且命中 `EffectiveControlTargets(entrySceneId)`；只读链接一律返回 `403` 阻断。
  - 根路径 `/` 重定向至 `/admin`；响应头确保允许 `iframe` 正常嵌套加载。
- **阶段验收标准**：
  - 单测覆盖：公开链接、无 Token/错误 Token 直接 `403`、重置 Token 后旧会话立即失效、IP 命中/未命中 CIDR 白名单、可达子场景允许加载 vs 未关联场景 `403`、越权查询非白名单 `datasetId` 拦截、同一场景下只读链接与可反控链接的双链接对照反控测试全部通过。

---

### Phase 5：抽取公共运行内核 `@twin-studio/scene-runtime` & 落地 `ui/twin/apps/runtime` 访客运行页（`/runtime/:publishCode`）

- **阶段目标**：将 `apps/studio` 现有的 2D/3D 预览渲染、交互事件执行、连接脚本处理、实时流/轮询协调与弹窗浮层抽取为公共包 `ui/twin/packages/scene-runtime`（`@twin-studio/scene-runtime`），让 `apps/studio` 预览态与 `apps/runtime` 访客运行页共用**完全同一套 `<ScenePlayer />` 内核**，保证两端 2D/3D 渲染与交互 100% 一致，未来改一处两端同步生效。
- **涉及文件**：
  - 新增 `ui/twin/packages/scene-runtime/{package.json,tsconfig.json,src/index.ts,src/adapter.ts,src/StageFrame.tsx,src/event-runtime.ts,src/data-coordinator.ts,src/ScenePlayer.tsx}`
  - 重构 `ui/twin/apps/studio/src/{App.tsx,store/canvas2d-event-runtime.ts,store/connection-handlers.ts,store/studio-store.ts,components/PreviewControls.tsx}`：将预览态核心渲染与运行时迁入 `@twin-studio/scene-runtime` 并由 `studio` 通过 `StudioPreviewAdapter` 接入，保持 `studio` 原有全部单测与预览调试栏功能不变
  - 新增 `ui/twin/apps/runtime/{package.json,tsconfig.json,vite.config.ts,index.html}`
  - 新增 `ui/twin/apps/runtime/src/{main.tsx,App.tsx,styles/globals.css}`
  - 新增 `ui/twin/apps/runtime/src/api/{runtime-public-api.ts,runtime-stream.ts}`
  - 新增 `ui/twin/apps/runtime/src/viewer/{RuntimeViewerPage.tsx,RuntimeAccessDenied.tsx}`
- **核心实现要点**：
  - **同源渲染与交互**：`@twin-studio/scene-runtime` 统一封装 `Viewport2D` / `Viewport3D` 预览态全部 props 映射（含图标动画、节点动画 `runtimeNodeAnims`、乐观更新 `optimisticNodePatches`、2D 运行面板 `runtimePanels2D`、3D 漫游/第一人称/书签/关键帧动画、`openDialog` 子场景/面板/URL 弹窗浮层、反控二次确认弹窗 `RuntimeConfirmModal` 与分辨率自适应 `StageFrame`），**零引入**任何编辑态侧边栏、属性检查器或 AI 组件。
  - **薄适配器隔离后端差异（`SceneRuntimeAdapter`）**：
    - `loadScene(sceneId)`：`studio` 调编辑态场景详情，运行态调 `GET /api/rt/v1/scenes/:targetSceneId`；
    - `executeDataset(datasetId, params)` & `stream`：`studio` 调 `/api/v1/datasets/*` 与 `/api/v1/ws/datasets`，运行态调 `/api/rt/v1/datasets/:id/execute` 与 `/api/rt/v1/stream?rt=...`；
    - `allowControl`：`studio` 预览态恒为 `true`，运行态注入当前发布链接的 `link.allowControl`（为 `false` 时统一拦截 `harnsGateway` / `http` / `ws` 反控动作并轻提示只读）。
  - **访客页加载与鉴权流**：
    1. 解析路径 `/runtime/:publishCode` 及 URL Query（若带 `?token=trk_xxx` 提取传入 `bootstrap`，其余参数如 `deviceKey`、`zone` 作为 `initialVariables` 传入 `<ScenePlayer />`）；
    2. 若 `bootstrap` 返回鉴权拒绝（无 Token / Token 错误 / 链接过期 / 停用 / IP 不在白名单 / 场景下线），**直接渲染纯净的 `RuntimeAccessDenied` 拒绝访问页**；运行期间若 `refresh` 或 WS 因管理员停用/改策略被踢下线，同样即时切换至拒绝访问页；
    3. `bootstrap` 成功后立即调用 `history.replaceState` 移除地址栏中的 `token` 参数（保留其他业务 Query 参数），启动 90 分钟定时 `refresh`；
    4. 拉取 `/api/rt/v1/bundle` 后直接挂载公共 `<ScenePlayer />`，在直连与 `iframe` 嵌套环境下均自动铺满容器（`100vw × 100vh`，无滚动条，自适应缩放）。
- **阶段验收标准**：
  - `pnpm --filter @twin-studio/scene-runtime typecheck`、`pnpm --filter @twin-studio/studio test`、`pnpm --filter @twin-studio/studio build`、`pnpm --filter @twin-studio/runtime typecheck && pnpm --filter @twin-studio/runtime build` 全部通过；
  - 验证同一 2D / 3D 场景在 `studio` 点击「预览」与在 `runtime` 打开 `/runtime/:publishCode`（直连及 `iframe` 嵌套）渲染画面、动画、图表数据绑定、跨场景跳转/弹窗与反控行为 100% 一致，缺失/错误 Token 或 IP 不符直接显示拒绝页。

---

### Phase 6：运行态轻量前端 `ui/twin/apps/runtime` — 运维管理后台（`/admin`）

- **阶段目标**：完成运行态管理后台的「场景运行管理（导入包 + 手动生成多链接策略 + 数据源连接覆盖）」与「用户管理」两个模块。
- **涉及文件**：
  - 新增 `ui/twin/apps/runtime/src/api/runtime-admin-api.ts`
  - 新增 `ui/twin/apps/runtime/src/admin/LoginPage.tsx`
  - 新增 `ui/twin/apps/runtime/src/admin/RuntimeAdminLayout.tsx`（仅 2 个导航项：「场景运行」「用户管理」）
  - 新增 `ui/twin/apps/runtime/src/admin/scenes/SceneManagePage.tsx`
  - 新增 `ui/twin/apps/runtime/src/admin/scenes/ImportBundleModal.tsx`（拖拽上传 `.twinpkg` +「强制覆盖本地修改过的数据源连接」复选框）
  - 新增 `ui/twin/apps/runtime/src/admin/scenes/PublishLinksDrawer.tsx`（手动点击「新建发布链接」按钮创建链接：配置名称、`公开 / accessToken`、源 IP/CIDR 白名单、`允许设备反控` 开关、有效期；基于运行态配置的 `publicUrl` 或当前 `Origin` 一键复制完整访问 URL、重置 Token、启停/删除链接）
  - 新增 `ui/twin/apps/runtime/src/admin/scenes/DatasourceOverrideModal.tsx`（查看该场景及关联子场景依赖的数据源，支持修改现场 IP/端口/凭证并一键测试连通性）
  - 新增 `ui/twin/apps/runtime/src/admin/users/UsersPage.tsx`（用户增删改、启停用、重置密码）
- **阶段验收标准**：
  - 1440×900 浏览器核验布局无溢出、无控制台报错；无数据时遵循规范居中显示「空」；
  - 完整跑通：登录 `/admin` → 导入 `.twinpkg`（初始 0 条链接）→ 手动点击「新建发布链接」分别创建「只读公开链接」与「带 Token + IP 白名单 + 允许反控链接」→ 复制两条链接验证访问与反控权限差异。

---

### Phase 7：编辑态场景列表发布 / 离线导出对接 & 跨平台构建打包集成

- **阶段目标**：在编辑态场景列表页 `ScenesPage.tsx` 与 `cmd/harns-twin-studio` 接入「在线发布到运行态」与「导出离线 `.twinpkg` 包」，并将 `harns-twin-studio` 与 `harns-twin-runtime` 纳入全仓 `Makefile` / `package.sh` / `release.sh` 发布流水线。
- **涉及文件**：
  - 修改 `cmd/harns-twin-studio/options/options.go` 与 `etc/harns-twin-studio/{config.yaml,config.package.yaml}`：新增 `runtime` 配置节（`endpoint: "http://127.0.0.1:32410"`、`admin-url: ""`、`deploy-token: ""`）。
  - 新增 `pkg/twin/publish/{service.go,handler.go}` 并挂载到 `pkg/twin/web/server.go` 的 `/api/v1/scenes/:id/publish-preview`、`/api/v1/scenes/:id/export-bundle` 与 `/api/v1/scenes/:id/publish`。
  - 新增 `ui/twin/apps/studio/src/api/publish-api.ts` 与 `ui/twin/apps/studio/src/components/ScenePublishModal.tsx`；**仅在 `ScenesPage.tsx` 场景列表卡片操作菜单**中加入 **「发布」** 按钮（画布编辑器内不加）：弹窗展示自动识别到的关联跳转/弹窗场景清单（默认勾选「同时携带关联跳转场景」）、版本号（默认递增预填 `v1/v2...`）与备注，支持 Tab 1「在线推送至运行态」与 Tab 2「导出离线包 `.twinpkg`」；在线推送成功后提示前往运行态后台创建或管理发布链接。
  - 修改 `hack/lib/golang.sh`、`hack/make-rules/package.sh`、`hack/make-rules/release.sh`：编译 `cmd/harns-twin-runtime`、构建 `ui/twin/apps/runtime` 并打包进发布压缩包的 `harns-twin-runtime/` 目录（含 `bin/harns-twin-runtime`、`etc/config.yaml`、`front/`、`data/`、`file/`、`logs/`）。
- **全链路交付总验收清单**：
  1. `gofmt -l cmd pkg` 无输出；
  2. `go build ./...` 与 `go test -vet=off ./pkg/twin/... ./pkg/twinruntime/...` 全量通过；
  3. `cd ui/twin && pnpm --filter @twin-studio/studio test && pnpm --filter @twin-studio/studio build && pnpm --filter @twin-studio/runtime build` 全量通过；
  4. **在线发布 + 关联场景热更新验证**：编辑态场景列表发布主场景 A（携带弹窗 C）→ 运行态后台手动生成发布链接并打开验证 → 编辑态单独修改弹窗 C 并仅发布 C → 刷新运行态链接验证弹窗 C 立即热更新生效；
  5. **离线模式 + 双链接权限隔离验证**：编辑态列表导出 `.twinpkg` → 独立启动仅含 SQLite 与本地网关私钥配置的 `harns-twin-runtime` 上传导入 → 修改现场数据源连接测试通过 → 手动生成只读链接与带 Token 反控链接 → 浏览器直连、`iframe` 嵌套与无权限直接拒绝页全部验证通过。
