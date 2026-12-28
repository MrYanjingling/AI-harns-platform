# Twin 运行态（Twin Runtime）架构设计与分步开发计划

> 本文档定义 **AI-harns-twin 编辑态（Twin Studio）与轻量运行态（Twin Runtime）物理分离** 的完整技术方案与分阶段实施计划。涵盖前后端独立工程结构、`.twinpkg` 在线/离线统一发布包契约、SQLite/MySQL 双驱动自适应存储、多场景共享数据源/数据集幂等合并策略、一场景多发布链接（公开 / `accessToken` + 源 IP 白名单 + 独立反控开关 + 原生 `iframe` 直嵌）以及 7 个可独立验收的开发阶段。

---

## 1. 总体定位与核心设计决策

### 1.1 核心架构定型表

| 维度 | 设计定案 | 说明 |
|---|---|---|
| **前后端物理拆分** | **编辑态**：`cmd/twin` (`:32400`) + `ui/twin/apps/studio`<br>**运行态**：`cmd/twin-runtime` (`:32410`) + `ui/twin/apps/runtime` | 运行态拥有独立轻量前后端，彻底剔除画布设计器、属性检查器、资源库编辑器、数据建模器与 AI 助手等重型模块 |
| **存储引擎自适应** | 标准 `*sql.DB` 双驱动可配：<br>1. **`sqlite`**（默认，`modernc.org/sqlite` 纯 Go 无 CGO）<br>2. **`mysql`**（平台同级部署切换） | 边缘态（与 `harnsGateway` 同机/工控机）单二进制零外部数据库依赖即可运行；平台态（与 `harnsIot` 同级）可无缝接入平台 MySQL（及可选 Redis）；热点策略与场景快照常驻 Go 内存缓存 |
| **运行态后台范围** | 仅保留 **2 个管理板块**：<br>1. **场景运行管理**（导入包、场景列表、多链接策略、已导入数据源连接地址覆盖）<br>2. **用户管理**（复用 `pkg/twin/user`） | **不包含**资源管理、**不包含**数据管理（禁止在运行态新建/删除数据集或修改查询模型） |
| **多链接与权限归属** | **统一在运行态配置**（一场景多链接） | 每条发布链接独立设置：名称、鉴权方式（`public` / `accessToken`）、源 IP/CIDR 白名单、**是否允许设备反控（`allowControl`）**、有效期、启停状态 |
| **鉴权与 `iframe` 嵌入** | 仅 **2 种鉴权**（`公开访问`、`accessToken`）+ **源 IP 白名单**；**默认统一支持 `iframe` 嵌套** | 不做复杂的第三方预签名改造；`accessToken` 链接直接生成 `/r/<code>?token=trk_xxx`（兼支持请求头 `X-Access-Token`），可直接贴入 Harns IoT 的 `iframe`，首屏换票后自动清理地址栏敏感参数并支持 URL Query 注入业务变量（如 `&deviceKey=pump-01`） |
| **在线与离线双模式** | 统一使用 **`.twinpkg` 自包含发布包（ZIP）** | **离线模式**：编辑态导出 `.twinpkg` → 运行态后台上传导入；<br>**在线模式**：编辑态点击「发布」→ 后端打包 `.twinpkg` 自动通过 HTTP 推送至目标运行态导入接口 |
| **多场景共享资源策略** | 按全局唯一 **ULID 主键幂等 Upsert** + **引用计数回收** | 1. 多个场景引用同一 `datasourceId` / `datasetId` 只落库 **1 条记录**，运行期共享同一个内存连接池与上游订阅流；<br>2. 导入新包时默认按编辑态 `updatedAt` 更新为**最新配置**并热重建连接池（防旧包倒退）；若现场运维手动改写过连接地址（`local_override=1`），默认保护现场 IP 不被冲掉（可勾选强制覆盖）；<br>3. 静态文件按内容 `SHA256` 去重落盘；自定义图标/面板随场景快照内联固化；删除场景时按引用关系表仅清理零引用的孤儿数据与文件 |

---

### 1.2 系统拓扑与运行链路

```mermaid
flowchart LR
  subgraph Studio["编辑态 Twin Studio (cmd/twin :32400)"]
    SUI["apps/studio 设计器"]
    SAPI["pkg/twin (场景/资源/数据/AI)"]
    SBND["pkg/twin/bundle 打包器"]
    SUI --> SAPI --> SBND
  end

  PKG[".twinpkg 自包含发布包<br/>(manifest + scene + subScenes +<br/>resources + datasources + datasets + files)"]
  SBND -- "离线导出下载" --> PKG
  PKG -- "离线上传导入" --> RADM
  SBND -- "在线一键发布<br/>POST /api/rt-admin/v1/bundles/import<br/>(X-Deploy-Token)" --> RADM

  subgraph Runtime["轻量运行态 Twin Runtime (cmd/twin-runtime :32410)"]
    RADM["管理端 API (/api/rt-admin/v1)<br/>场景包管理 · 多链接策略 · 用户管理"]
    RPUB["访客大屏 API (/api/rt/v1)<br/>IP守卫 · 换票鉴权 · 白名单执行器 · WS反控拦截"]
    RCACHE["进程内热点缓存 (快照 + 链接策略)"]
    RDB[("SQLite (边缘默认)<br/>或 MySQL (平台同级)")]
    RPOOL["共享连接池 & 多路复用流<br/>(pkg/twin/datasource + dataset)"]
    RUI_ADM["apps/runtime (/admin 运维台)"]
    RUI_VIEW["apps/runtime (/r/:code 纯净大屏)"]

    RADM --> RDB
    RADM --> RCACHE
    RUI_ADM --> RADM
    RUI_VIEW --> RPUB
    RPUB --> RCACHE
    RPUB --> RPOOL
  end

  IOT["Harns IoT / 大屏电视 / 工控机浏览器"] -- "直接访问或 iframe 嵌套<br/>/r/:code(?token=...&deviceKey=...)" --> RUI_VIEW
```

---

## 2. 仓库目录与模块规划

严格遵循根目录 `AGENTS.md` 与 `docs/twin/AGENTS.md` 的分层红线，不引入任何新第三方依赖（复用 `go.mod` 已有的 `modernc.org/sqlite`、`go-sql-driver/mysql`、`gin`、`jwt/v5`、`gorilla/websocket`）：

```text
AI-harns-platform/
├── cmd/
│   ├── twin/                           # [已有] 编辑态服务端入口（补充在线发布配置项）
│   └── twin-runtime/                   # [新增] 独立运行态服务端入口
│       ├── main.go
│       ├── app/server.go               # Cobra 启动、目录初始化、优雅退出
│       ├── config/config.go            # SQLite / MySQL (+ 可选 Redis) 初始化与自动建表迁移
│       └── options/options.go          # 运行态配置项与 CLI flags（默认端口 32410）
├── etc/
│   ├── twin/config.yaml                # [修改] 增加 runtime-target 在线发布目标地址与 deploy-token 模板
│   └── twin-runtime/                   # [新增] 运行态配置模板
│       ├── config.yaml                 # 本地开发配置
│       └── config.package.yaml         # 打包发布默认配置（默认 driver: sqlite）
├── pkg/
│   ├── twin/
│   │   ├── bundle/                     # [新增] .twinpkg 依赖扫描、打包导出与校验解析（编辑态与运行态共用模型）
│   │   │   ├── spec.go                 # Manifest、BundleScene、BundleDatasource、ControlTarget 等结构定义
│   │   │   ├── scanner.go              # 递归扫描 SceneDocument 提取子场景、图标/面板、静态文件、数据集与反控白名单
│   │   │   ├── writer.go               # 生成 .twinpkg ZIP 流与 SHA256 校验清单
│   │   │   └── reader.go               # 解析并校验 .twinpkg ZIP 流（防 ZipSlip、校验 SHA256 与体积上限）
│   │   ├── publish/                    # [新增] 编辑态导出 .twinpkg 与在线推送到 twin-runtime 的客户端及 Handler
│   │   ├── user/                       # [微调] SQL 兼容 SQLite 与 MySQL（时间字段与布尔/分页兼容）
│   │   ├── auth/                       # [微调] 抽出 SessionStore 接口（支持 Redis 实现 + 内存/SQLite 实现）
│   │   ├── datasource/                 # [微调] 支持 EvictPool(datasourceID) 供导入更新数据源时热重建连接池
│   │   └── dataset/                    # [微调] 导出受白名单约束的查询与流订阅钩子，供运行态安全调用
│   └── twinruntime/                    # [新增] 运行态核心业务包
│       ├── migrate/                    # 内嵌 SQLite / MySQL 建表迁移与默认 admin 账号初始化
│       ├── store/                      # 运行态存储层（runtime_scene、runtime_scene_dep、runtime_publish_link、datasource 覆盖）
│       ├── cache/                      # 热点发布链接策略与场景快照内存缓存 + 访问计数 30s 异步批量落盘
│       ├── importer/                   # .twinpkg 事务导入器（ULID Upsert、updatedAt 比较、localOverride 保护、CAS 文件落盘、孤儿 GC）
│       ├── guard/                      # 源 IP / CIDR 白名单校验器、AccessToken 校验器、X-Runtime-Token JWT 签发与续期
│       ├── adminapi/                   # /api/rt-admin/v1 管理端 Handler（包导入、场景管理、多链接管理、连接地址覆盖）
│       ├── publicapi/                  # /api/rt/v1 访客端 Handler（meta、bootstrap、refresh、bundle、dataset execute、WS stream、files）
│       └── web/server.go               # Gin 路由装配、iframe CSP 头处理、apps/runtime/dist SPA 静态托管
├── ui/twin/
│   ├── apps/
│   │   ├── studio/                     # [修改] 顶部工具栏与场景卡片增加「发布 / 导出离线包」弹窗
│   │   └── runtime/                    # [新增] 独立轻量运行态前端（@twin-studio/runtime，dev 端口 5176）
│   │       ├── index.html
│   │       ├── package.json
│   │       ├── tsconfig.json
│   │       ├── vite.config.ts
│   │       └── src/
│   │           ├── main.tsx
│   │           ├── App.tsx             # 轻量路由分发：/r/:publishCode -> Viewer，/login & /admin/* -> 运维台
│   │           ├── api/                # runtime-public-api.ts、runtime-stream.ts、runtime-admin-api.ts
│   │           ├── viewer/             # RuntimeViewerPage.tsx（全屏 2D/3D 纯净运行画布、Token 换票、URL 变量注入）
│   │           └── admin/              # LoginPage、SceneManagePage、PublishLinksDrawer、ImportBundleModal、DatasourceOverrideModal、UsersPage
└── hack/
    ├── lib/golang.sh                   # [修改] sever_targets 增加 cmd/twin-runtime
    └── make-rules/
        ├── package.sh                  # [修改] 增加 twin-runtime 二进制、etc/twin-runtime 与 apps/runtime/dist 打包
        └── release.sh                  # [修改] 多平台构建发布包同步包含 twin-runtime
```

---

## 3. `.twinpkg` 统一发布包详细规范

### 3.1 压缩包目录结构（ZIP 标准格式）

```text
<scene-code-or-id>-v<version>.twinpkg
├── manifest.json                 # 发布包元信息、白名单权限边界与文件完整性校验表
├── scene.json                    # 主场景固化 SceneDocument JSON
├── sub_scenes/                   # 交互动作（切换场景 / 打开弹窗）递归引用到的子场景快照
│   └── <subSceneId>.json
├── resources.json                # 主/子场景用到的全部自定义图标(symbol)与面板(panel) ResourceAsset[]
├── datasources.json              # 主/子场景绑定的数据源列表 Datasource[]（带 updatedAt）
├── datasets.json                 # 主/子场景绑定的数据集列表 Dataset[]（带 updatedAt）
└── files/                        # 场景与图标引用的所有静态文件（按内容 SHA256 命名）
    └── <sha256>.<ext>            # 如 a94a8fe5...ccb19.glb、f1d2d2f9...e320.png
```

### 3.2 `manifest.json` 结构定义

```json
{
  "formatVersion": "1.0",
  "packageId": "01JQX8...",
  "builtAt": "2026-12-28T12:00:00Z",
  "builtBy": "admin",
  "credentialsIncluded": true,
  "scene": {
    "id": "01JQX1...",
    "name": "1号制冷站组态监控",
    "category": "scada",
    "mode": "2d",
    "version": "1.0.3",
    "nodeCount": 128,
    "updatedAt": "2026-12-28T11:58:00Z"
  },
  "subSceneIds": ["01JQX2..."],
  "resourceAssetIds": ["01JQX3...", "01JQX4..."],
  "datasourceIds": ["01JQX5..."],
  "allowedDatasetIds": ["01JQX6...", "01JQX7..."],
  "allowedControlTargets": [
    {
      "datasetId": "01JQX6...",
      "transport": "harnsGateway",
      "variables": ["chiller_1_switch", "valve_open"]
    }
  ],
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
    "scene.json": "sha256:...",
    "resources.json": "sha256:...",
    "datasources.json": "sha256:...",
    "datasets.json": "sha256:..."
  }
}
```

### 3.3 依赖自动扫描规则（`pkg/twin/bundle/scanner.go`）

打包器从主场景 `SceneDocument` 出发执行有向图 BFS 扫描（维护 `visitedScenes` 防止场景互相跳转死循环）：
1. **关联子场景提取**：扫描节点 `interactiveActions`、画布全局事件中动作类型为 `switchScene`、`openDialog`、`showPanel2d` 引用的 `sceneId`，递归加入 `sub_scenes/`。
2. **自定义资源提取**：扫描所有 2D/3D 节点中 `type === 'resource-instance'`（`resourceAssetId`）、面板弹窗引用 `panelAssetId`、3D 复合模型引用，将其 `ResourceAsset` JSON 收集进 `resources.json`，并继续扫描这些资产内部节点引用的图片与子资源。
3. **数据集白名单提取（`allowedDatasetIds`）**：
   - 节点级 `node.bindings[]`、`node.chartData.bindingSlot` 中 `datasetConfig.items[].datasetId`、`dataPointConfig.datasetId`；
   - 场景级连接 `scene.connections[]` 绑定的 `datasetId`；
   - 交互动作 `interfaceControl` / `issuingControl` 引用的 `datasetId`。
4. **反控目标白名单提取（`allowedControlTargets`）**：
   - 扫描全部交互动作中 `type === 'issuingControl'` 的 `datasetId` 与目标变量/点位名（若某动作由脚本动态传变量名，则标记该 `datasetId` 下 `allowAllVariables: true`，仍严格锁定在该 `datasetId` 范围内）。
5. **数据源提取**：根据 `allowedDatasetIds` 反查对应的全部 `datasourceId`，打入 `datasources.json`（离线导出弹窗提供勾选项「包含数据源连接密码」，默认开启；若取消勾选则将 `password/token/secret` 字段置空脱敏导出）。
6. **静态文件提取与路径重写**：扫描场景背景图、节点 `imageUrl`、`modelUrl`、`hdrUrl`、`audioUrl`、样式背景图中指向本服务 `/api/v1/files/...` 的文件，读取字节流计算 `SHA256` 写入 `files/<sha256>.<ext>`，并在打包后的场景/资源 JSON 快照中将内部 URL 统一归一化为运行态相对路径 `/api/rt/v1/files/<sha256>.<ext>`。

### 3.4 多场景导入幂等合并与数据源覆盖算法（`pkg/twinruntime/importer`）

当运行态导入一个 `.twinpkg`（含配置项 `forceOverrideDatasources bool`，默认 `false`）时，在单个数据库事务中执行：

1. **静态文件 CAS 落盘**：遍历 `files/<sha256>.<ext>`，若运行态 `file-dir/<sha256>.<ext>` 已存在且大小匹配则直接跳过（多场景共用同一 3D 模型/底图零重复占用），否则原子写入临时文件后 `os.Rename` 落盘。
2. **数据源（`datasource`）合并规则**：
   - 若 `id` 在运行态不存在：直接插入，置 `local_override = 0`，`source_updated_at = pkgDs.UpdatedAt`。
   - 若 `id` 已存在：
     - 若 `existing.LocalOverride == 1 && !forceOverrideDatasources`：**保持运行态现场修改过的 `config`（IP/端口/密码）不变**，仅更新名称/备注；
     - 否则比较时间戳：仅当 `pkgDs.UpdatedAt >= existing.SourceUpdatedAt`（或 `forceOverrideDatasources == true`）时，用包内新配置更新 `datasource`（若包为脱敏包 `credentialsIncluded == false` 且旧记录已有密码，则保留旧密码字段），置 `local_override = 0`，并在事务提交后调用 **`datasource.EvictPool(ds.ID)` 热关闭旧连接池、按新配置重建**！
     - 若 `pkgDs.UpdatedAt < existing.SourceUpdatedAt`：忽略旧包中的过期数据源配置，防止历史旧包倒退覆盖新配置。
3. **数据集（`dataset`）合并规则**：
   - 按 `id` 唯一主键 Upsert：不存在则插入；已存在且 `pkgDataset.UpdatedAt >= existing.SourceUpdatedAt` 时更新 `query_config`、`fields_schema`、`refresh_interval_ms` 等定义（所有共用该 `datasetId` 的场景自动受益并共享同一条流订阅）。
4. **场景快照与内联资源更新（`runtime_scene`）**：
   - 按 `scene.id` Upsert 更新场景主快照、`sub_scenes_json`、`resources_json`（自定义图标/面板随场景快照内联固化，不同场景之间的图标版本互不干扰）、`allowed_dataset_ids`、`allowed_control_targets` 与 `release_version`。
   - **保留已有发布链接**：`runtime_publish_link` 表按 `scene_id` 关联，导入新版本场景包**绝不删除或重置**已有发布链接的 `publish_code`、`access_token`、IP 白名单和反控开关！
5. **重建引用关系（`runtime_scene_dep`）**：
   - 先删除当前 `scene_id` 旧的依赖行，再批量写入本次新包的 `(scene_id, 'datasource'|'dataset'|'file', target_id)`，最后立即刷新运行态内存缓存 `RuntimeCache.InvalidateScene(sceneID)`。

---

## 4. 运行态数据库设计（SQLite & MySQL 双驱动统一 DDL）

### 4.1 双驱动工程约定

- **SQLite 初始化参数**（`cmd/twin-runtime/config`）：
  打开 `modernc.org/sqlite` 后立即执行：
  ```sql
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA busy_timeout = 5000;
  PRAGMA foreign_keys = ON;
  ```
  连接池设为读连接并发开放、写事务串行或由 `busy_timeout` 排队，配合进程内 `RuntimeCache` 实现运行期大屏访问 **0 磁盘读阻塞**。
- **SQL 编写红线**：所有运行态 Store 统一使用 `?` 占位符，JSON 列在 SQLite 与 MySQL 中统一按 `TEXT` / `LONGTEXT` 存取（在 Go 层 `json.Marshal/Unmarshal`），时间统一存 UTC `DATETIME` / RFC3339，主键统一 `VARCHAR(64)`（ULID），Upsert 按驱动封装小辅助函数（MySQL `ON DUPLICATE KEY UPDATE` / SQLite `ON CONFLICT(id) DO UPDATE`）。

### 4.2 核心表结构清单

1. **`users` 表**：直接复用 `pkg/twin/user` 表结构，首次启动自动注入默认管理员账号（可通过 `etc/twin-runtime/config.yaml` 配置初始密码，首次登录后改密）。
2. **`runtime_session` 表**（未配置 Redis 时作为管理后台用户登录会话存储）：
   - `session_id VARCHAR(64) PRIMARY KEY`、`user_id VARCHAR(64)`、`user_name VARCHAR(64)`、`ip VARCHAR(64)`、`user_agent VARCHAR(255)`、`expires_at DATETIME`、`created_at DATETIME`。
3. **`datasource` 表**（在编辑态 `datasource` 表基础上增加 2 个运行态同步控制列）：
   - 原有列：`id`, `name`, `code`, `type`, `db_type`, `status`, `config`, `last_connect_status`, `last_connect_error`, `last_connect_time`, `description`, `created_by`, `updated_by`, `created_at`, `updated_at`
   - 新增列：
     - `local_override TINYINT NOT NULL DEFAULT 0`（`1` 表示运维在运行态手动修改过现场连接参数，导入新包时默认保护）
     - `source_updated_at DATETIME NULL`（记录来自编辑态包的原始更新时间，用于新旧判断）
4. **`dataset` 表**：与编辑态 `dataset` 表一致，额外增加 `source_updated_at DATETIME NULL`。
5. **`runtime_scene` 表**（已导入的运行态场景快照表）：
   | 字段 | 类型 | 说明 |
   |---|---|---|
   | `id` | `VARCHAR(64)` PK | 场景 ULID（与编辑态 `scene.id` 一致） |
   | `category` | `VARCHAR(16)` | `dashboard` / `scada` / `scene3d` |
   | `name` | `VARCHAR(128)` | 场景名称 |
   | `description` | `TEXT` | 场景说明 |
   | `mode` | `VARCHAR(16)` | `2d` / `3d` |
   | `release_version` | `VARCHAR(32)` | 导入的发布版本号 |
   | `package_id` | `VARCHAR(64)` | 最近一次导入的 `.twinpkg` 包 ID |
   | `thumbnail_url` | `MEDIUMTEXT` | 封面缩略图（Base64 或 `/api/rt/v1/files/...`） |
   | `scene_json` | `LONGTEXT` | 主场景固化 `SceneDocument` JSON |
   | `sub_scenes_json` | `LONGTEXT` | 关联子场景 Map JSON（`Record<sceneId, SceneDocument>`） |
   | `resources_json` | `LONGTEXT` | 内联自定义图标/面板数组 JSON（`ResourceAsset[]`） |
   | `allowed_dataset_ids` | `TEXT` | JSON 字符串数组，运行态允许查询/订阅的数据集白名单 |
   | `allowed_control_targets` | `TEXT` | JSON 数组，运行态允许下发反控的数据集与点位白名单 |
   | `status` | `TINYINT` | `1=上线运行`, `0=整场景停用下线` |
   | `source_updated_at` | `DATETIME` | 编辑态场景更新时间 |
   | `imported_by` | `VARCHAR(64)` | 导入操作人（或 `online-deploy`） |
   | `imported_at` | `DATETIME` | 最近导入时间 |
6. **`runtime_scene_dep` 表**（多场景公共资源引用计数表）：
   | 字段 | 类型 | 说明 |
   |---|---|---|
   | `scene_id` | `VARCHAR(64)` | 关联 `runtime_scene.id` |
   | `dep_type` | `VARCHAR(16)` | `'datasource'` \| `'dataset'` \| `'file'` |
   | `dep_id` | `VARCHAR(128)` | `datasource.id` / `dataset.id` / `<sha256>.<ext>` |
   | 联合主键 | `(scene_id, dep_type, dep_id)` | 另建索引 `idx_dep_target (dep_type, dep_id)` 用于删场景时 O(1) 判断是否还有其他场景引用 |
7. **`runtime_publish_link` 表**（一场景多发布链接与独立权限/反控策略表）：
   | 字段 | 类型 | 说明 |
   |---|---|---|
   | `id` | `VARCHAR(64)` PK | 链接记录 ULID |
   | `scene_id` | `VARCHAR(64)` | 关联 `runtime_scene.id`（建索引 `idx_link_scene`） |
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

## 5. 接口契约与安全校验流水线

> 统一响应体遵循全仓规范：成功 `{"code": 200, "message": "success", "data": ...}`，失败返回对应 HTTP 状态码与业务错误码。

### 5.1 源 IP 提取与 `iframe` 访问规范

1. **真实源 IP 防伪造提取**：
   - `etc/twin-runtime/config.yaml` 提供 `security.trusted-proxies: ["127.0.0.1", "::1"]`（部署在 Nginx/Ingress 后时填入反代网段）。
   - Gin 引擎调用 `router.SetTrustedProxies(...)`，统一通过 `c.ClientIP()` 获取客户端 IP：只有请求直接来自受信任反代时才解析 `X-Forwarded-For` / `X-Real-IP`，杜绝外部客户端伪造请求头绕过 `ip_whitelist`！
   - `guard.MatchIPWhitelist(clientIP, whitelist)` 原生支持 IPv4/IPv6 单地址（`192.168.1.10`）与 CIDR 网段（`192.168.1.0/24`）。
2. **原生 `iframe` 直嵌支持**：
   - 运行态前端 `/r/:publishCode` 与 `/api/rt/v1/*` **不设置** `X-Frame-Options: DENY/SAMEORIGIN`，默认允许被 Harns IoT 或大屏门户通过 `<iframe src="...">` 直接嵌套。
   - **URL 访问格式**：
     - 公开链接：`http://<runtime-host>:32410/r/p_8fK3mX9qL2nR`
     - `accessToken` 链接：`http://<runtime-host>:32410/r/p_3nQ7v4bT9mK2?token=trk_xxxxxxxx`
     - 传业务上下文变量（可选）：直接追加 Query 参数，如 `&deviceKey=chiller-01&zone=A栋`（运行态前端自动将除 `token` 外的 Query 参数注入场景全局变量与 `{{currentDevice}}`）。

### 5.2 运行态访客端大屏接口（`/api/rt/v1/*`）

与管理后台物理隔离，**绝不读取管理端 Cookie/Authorization**，专用请求头 `X-Runtime-Token: <runtimeJwt>`：

1. **`GET /api/rt/v1/meta/:publishCode`**（首屏预检）
   - 校验：链接是否存在 → `scene.status == 1` 且 `link.enabled == 1` → 未超 `expires_at` → `c.ClientIP()` 命中 `link.ip_whitelist`。
   - 返回：`{ "sceneName": "1号制冷站", "mode": "2d", "authMode": "public" | "accessToken", "allowControl": false }`（不返回场景内容与 Token）。
2. **`POST /api/rt/v1/bootstrap`**（换发短期运行态会话令牌）
   - 入参：`{ "publishCode": "p_3nQ7...", "token": "trk_..." }`（也可通过 Header `X-Access-Token` 传 `token`）。
   - 校验：复核预检全部条件；若 `authMode == "accessToken"`，使用 `subtle.ConstantTimeCompare` 常量时间比对 `token`（防时序攻击，并按 `IP + publishCode` 做失败频率限制）。
   - 签发短期 `runtimeToken`（JWT，默认有效期 2 小时），Claims 包含：`{ linkId, publishCode, sceneId, policyVersion, allowControl }`。
   - 异步累加该链接 `visit_count`、记录 `last_visit_at` 与 `last_visit_ip`。
   - 前端拿到 `runtimeToken` 保存在当前 Tab 内存中，并立即调用 `window.history.replaceState` 清除浏览器地址栏中的 `token=...` 参数。
3. **`POST /api/rt/v1/refresh`**（大屏 7×24h 常开静默续期，前端每 90 分钟自动调用）
   - 校验当前 `X-Runtime-Token` 未过期，且内存中该链接仍处于 `enabled == 1`、未到期、`policyVersion` 一致、`c.ClientIP()` 仍命中 `ip_whitelist` → 签发新的 `runtimeToken`。
   - *即时吊销效果*：一旦管理员在后台重置了 Token、改了 IP 白名单、关了反控开关或停用了链接，`policyVersion` 递增，所有后续 API 请求与 WS 消息立刻在内存校验层被拦截断开！
4. **`GET /api/rt/v1/bundle`**（拉取固化场景包）
   - 鉴权：`RuntimeGuard` 中间件（验 `X-Runtime-Token` + `policyVersion` + 实时 `ip_whitelist`）。
   - 支持 `If-None-Match` / `ETag`（基于 `packageId + releaseVersion`），返回：`{ scene, subScenes, resources, allowControl }`。
5. **`POST /api/rt/v1/datasets/:datasetId/execute`**（运行态拉取型数据集执行）
   - 鉴权：`RuntimeGuard` 中间件 + **强制白名单检查：`datasetId` 必须存在于当前场景的 `allowedDatasetIds` 集合中**，否则直接返回 `403 Forbidden`。
   - 调用底层 `dataset.Service.Execute` 返回纯业务数据（不暴露任何数据源配置与连接错误敏感栈）。
6. **`GET /api/rt/v1/stream?rt=<runtimeToken>`**（运行态多路复用实时 WebSocket）
   - 建连校验 `rt`、`policyVersion` 与 `c.ClientIP()` `ip_whitelist`。
   - 上行客户端发 `subscribe` 时：**逐个校验 `datasetId ∈ scene.allowedDatasetIds`**，越权订阅直接拒绝。
   - 上行客户端发 `control`（反控下发，如 `harnsGateway` / `harnsIot` 点位写值）时：**双重硬校验**：
     1. 当前链接 `link.allowControl == true`（只读链接一律拒绝）；
     2. 目标 `datasetId`（及变量名）命中当前场景 `allowedControlTargets`。
7. **`GET /api/rt/v1/files/*filepath`**（静态图片/3D 模型/音视频只读文件流）
   - 仅从运行态 `file-dir` 只读输出 `<sha256>.<ext>`，带强缓存头 `Cache-Control: public, max-age=31536000, immutable`（因为文件名即内容 SHA256！）。

### 5.3 运行态管理端接口（`/api/rt-admin/v1/*`）

由运行态用户登录 JWT（`Authorization: Bearer <adminJwt>`）保护；其中 `POST /bundles/import` 同时兼容编辑态在线发布携带的 `X-Deploy-Token`：

- **认证与用户管理**：
  - `POST /api/rt-admin/v1/auth/login`、`POST /logout`、`GET /me`
  - `GET|POST /api/rt-admin/v1/users`、`GET|PUT|DELETE /users/:id`、`PATCH /users/:id/status`、`PUT /users/:id/password`
- **发布包导入与场景管理**：
  - `POST /api/rt-admin/v1/bundles/import`（`multipart/form-data`: `file` 为 `.twinpkg`，`forceOverrideDatasources=true|false`，`autoCreateDefaultLink=true|false`）
  - `GET /api/rt-admin/v1/scenes`（分页/关键字查询已导入场景列表，附带链接数量与数据源健康摘要）
  - `GET /api/rt-admin/v1/scenes/:id`（场景详情、依赖的数据源列表及关联发布链接列表）
  - `PATCH /api/rt-admin/v1/scenes/:id/status`（整场景上线/下线）
  - `DELETE /api/rt-admin/v1/scenes/:id`（删除场景，并按 `runtime_scene_dep` 自动清理无其他场景引用的孤儿数据源、数据集与物理文件）
- **一场景多发布链接管理**：
  - `GET /api/rt-admin/v1/scenes/:id/links`
  - `POST /api/rt-admin/v1/scenes/:id/links`（新建链接：传入 `name`, `authMode`, `ipWhitelist`, `allowControl`, `expiresAt`；若 `authMode='accessToken'` 自动生成 `trk_...`）
  - `PUT /api/rt-admin/v1/links/:linkId`（修改链接策略，自动递增 `policy_version`）
  - `PATCH /api/rt-admin/v1/links/:linkId/status`（单条链接启用/停用，递增 `policy_version`）
  - `POST /api/rt-admin/v1/links/:linkId/reset-token`（一键重新生成 `accessToken`，旧 Token 立即作废）
  - `DELETE /api/rt-admin/v1/links/:linkId`
- **已导入数据源现场连接覆盖（极简运维能力，无新建/删除）**：
  - `GET /api/rt-admin/v1/scenes/:id/datasources`（查看该场景依赖的数据源脱敏连接信息与 `localOverride` 状态）
  - `PUT /api/rt-admin/v1/datasources/:dsId/connection`（修改现场 IP/端口/账号密码，置 `local_override = 1` 并立即热重建连接池）
  - `POST /api/rt-admin/v1/datasources/:dsId/test`（现场连通性测试）
  - `DELETE /api/rt-admin/v1/datasources/:dsId/override`（解除 `local_override = 0` 锁定，允许下次导入包时跟随包内配置）

### 5.4 编辑态新增导出与在线发布接口（`cmd/twin` `/api/v1/scenes/:id/*`）

1. **`POST /api/v1/scenes/:id/export-bundle`**（离线模式导出）
   - 入参：`{ "includeCredentials": true }`
   - 响应：`Content-Type: application/zip`，`Content-Disposition: attachment; filename="<sceneName>-v<version>.twinpkg"`。
2. **`POST /api/v1/scenes/:id/publish`**（在线模式一键发布）
   - 入参：`{ "runtimeUrl": "", "forceOverrideDatasources": false }`（`runtimeUrl` 留空时默认使用编辑态 `etc/twin/config.yaml` 中配置的 `runtime.endpoint` 与 `runtime.deploy-token`）。
   - 流程：编辑态后端内存中生成 `.twinpkg` → `POST <runtimeUrl>/api/rt-admin/v1/bundles/import`（若该场景在运行态尚无任何链接，默认 `autoCreateDefaultLink=true` 自动初始化 1 条只读链接） → 返回运行态响应的 `{ sceneId, releaseVersion, runtimeAdminUrl, links[] }`，前端直接展示运行态访问 URL 与「前往运行态配置更多链接/权限」入口。

---

## 6. 分步开发计划（Phase 1 ~ Phase 7）

整个工程拆分为 **7 个边界清晰、可逐步编译测试验收的阶段**，按依赖顺序自底向上推进：

---

### Phase 1：底层复用层兼容改造与 `.twinpkg` 打包/解包引擎

- **阶段目标**：在不破坏现有编辑态 `cmd/twin` 任何功能的前提下，完成底层共享包的双数据库兼容微调，并实现 `.twinpkg` 的依赖扫描、打包写出与安全读取解析。
- **涉及文件**：
  - 修改 `pkg/twin/user/store.go`：检查并消除 MySQL 专有语法，确保在 SQLite 与 MySQL 下均可通过测试。
  - 修改 `pkg/twin/auth/auth.go`：将 Redis 会话存取抽象为 `SessionStore` 接口（提供 `RedisSessionStore` 与基于 SQL/内存的 `LocalSessionStore` 两种实现，编辑态继续走 Redis，运行态无 Redis 时零依赖运行）。
  - 修改 `pkg/twin/datasource/service.go`（及连接池管理器）：导出 `EvictDatasourcePool(datasourceID string)`，支持配置变更时热关闭旧连接池；兼容 SQLite 存储 `datasource` 表。
  - 修改 `pkg/twin/dataset/store.go`：兼容 SQLite 存储 `dataset` 表。
  - 新增 `pkg/twin/bundle/{spec.go,scanner.go,writer.go,reader.go,bundle_test.go}`。
- **核心实现要点**：
  - `scanner.go` 完整覆盖 2D 与 3D 节点的绑定槽位、场景连接、反控动作、子场景切换/弹窗、自定义图标/面板以及静态文件路径的提取与 URL 重写。
  - `reader.go` 增加安全防护：单包总解压上限校验、路径穿越（ZipSlip `..`）拦截、文件 `SHA256` 完整性校验。
- **阶段验收标准**：
  - `go test -vet=off ./pkg/twin/...` 全绿；
  - 单测构造一个包含主场景、弹窗子场景、自定义水流管道图标、2 个数据集（含 1 个反控动作）和 1 张本地图片的场景，打包为 `.twinpkg` 后再解包，断言 `manifest` 白名单、重写后的文件路径与 `SHA256` 100% 一致。

---

### Phase 2：`cmd/twin-runtime` 独立进程骨架、SQLite/MySQL 双驱动存储与用户认证

- **阶段目标**：搭建独立的 `cmd/twin-runtime` 服务端可执行程序，支持 `sqlite`（默认单二进制开箱即跑）与 `mysql` 双存储切换，完成运行态自动建表迁移与管理后台登录/用户管理接口。
- **涉及文件**：
  - 新增 `cmd/twin-runtime/{main.go,app/server.go,config/config.go,options/options.go}`
  - 新增 `etc/twin-runtime/{config.yaml,config.package.yaml}`
  - 新增 `pkg/twinruntime/migrate/{migrate.go,sql_sqlite.go,sql_mysql.go}`
  - 新增 `pkg/twinruntime/store/{store.go,scene_store.go,link_store.go,dep_store.go,datasource_store.go}`
  - 新增 `pkg/twinruntime/cache/{cache.go,visit_flusher.go}`
- **核心实现要点**：
  - `etc/twin-runtime/config.yaml` 默认监听 `32410`，`storage.driver: sqlite`，`sqlite-path: data/twin-runtime/runtime.db`，`file-dir: file/twin-runtime`，包含 `deploy-token`（供编辑态在线发布认证）与 `trusted-proxies`。
  - 启动时自动建表并播种默认 `admin` 用户；接入 `/healthz`、`/readyz` 以及 `/api/rt-admin/v1/auth/*`、`/api/rt-admin/v1/users/*`。
  - 实现 `RuntimeCache`（按 `publishCode` 和 `sceneId` 索引内存快照）及每 30 秒批量刷写 `visit_count` 的后台协程（随 `StopBackground` 优雅落盘退出）。
- **阶段验收标准**：
  - 在不启动 MySQL、Redis、MinIO 的情况下，直接 `go run ./cmd/twin-runtime` 即可成功在本地创建 `runtime.db` 启动并完成管理员登录与用户增删改查；
  - 切换配置 `driver: mysql` 时同样通过 Store 层全部单测。

---

### Phase 3：运行态 `.twinpkg` 事务导入引擎、多场景资源去重与多链接管理 API

- **阶段目标**：在运行态管理端实现 `.twinpkg` 导入合并、多场景公共数据源/数据集幂等共享、删场景引用计数回收、多条发布链接 CRUD 与现场数据源连接覆盖接口。
- **涉及文件**：
  - 新增 `pkg/twinruntime/importer/{importer.go,gc.go,importer_test.go}`
  - 新增 `pkg/twinruntime/adminapi/{bundle_handler.go,scene_handler.go,link_handler.go,datasource_handler.go}`
- **核心实现要点**：
  - 严格落实第 3.4 节导入合并规则：
    1. 场景 A 导入数据源 B，修改 B 后再导入场景 C → B 按 `updatedAt` 自动更新为新配置并触发 `EvictDatasourcePool(B)`；
    2. 导入更老的历史包 → 不倒退覆盖新配置；
    3. 现场设置过 `local_override = 1` 的数据源 → 默认保留现场连接配置，仅当 `forceOverrideDatasources=true` 时覆盖；
    4. 同一场景升级 `v1 -> v2` → 原有全部 `runtime_publish_link` 保持不变；
    5. 删除场景 A 时 → 仍在被场景 C 引用的数据源 B、数据集与静态文件保留，仅被场景 A 独占的孤儿数据与物理文件被清理。
- **阶段验收标准**：
  - 针对上述 5 种边界编写表驱动单元测试（`importer_test.go`）并 100% 通过；
  - 管理端多链接创建、修改、启停、重置 `accessToken`（验证 `policy_version` 自增）与数据源连接测试接口全部调通。

---

### Phase 4：运行态访客大屏网关（源 IP 白名单、Token 换票、数据集白名单与反控硬拦截）

- **阶段目标**：实现物理隔离的 `/api/rt/v1/*` 访客运行态接口组与多路复用 WebSocket 流，焊死安全边界。
- **涉及文件**：
  - 新增 `pkg/twinruntime/guard/{ip_guard.go,token_guard.go,guard_test.go}`
  - 新增 `pkg/twinruntime/publicapi/{meta_handler.go,bootstrap_handler.go,bundle_handler.go,dataset_handler.go,stream_handler.go,file_handler.go}`
  - 新增 `pkg/twinruntime/web/server.go`
- **核心实现要点**：
  - 实现 `meta` → `bootstrap` → `refresh` 完整换票链路与 `X-Runtime-Token` 中间件。
  - 源 IP/CIDR 实时校验：每次 HTTP 请求与 WS 建连均核对 `c.ClientIP()` 与内存缓存中最新的 `link.ip_whitelist` 及 `link.policy_version`。
  - 数据集执行与 WS 订阅强制校验 `datasetId ∈ scene.allowedDatasetIds`。
  - WS 下行 `control` 反控指令强制校验 `link.allowControl == true` 且命中 `scene.allowedControlTargets`（同一场景下：链接 1 `allowControl=true` 可正常下控网关/IoT，链接 2 `allowControl=false` 下控立即收到 `403` 错误事件且后端阻断下发）。
  - 确认响应头允许 `iframe` 正常跨域/同源加载。
- **阶段验收标准**：
  - 单测覆盖：公开链接、正确/错误 `accessToken`、重置 Token 后旧会话立即 `401`、IP 命中/未命中 CIDR 白名单、过期链接拦截、越权查询非本场景 `datasetId` 拦截、只读链接与可反控链接的双链接对照反控测试全部通过。

---

### Phase 5：运行态轻量前端 `ui/twin/apps/runtime` — 纯净大屏运行页（`/r/:publishCode`）

- **阶段目标**：在 `ui/twin` workspace 下创建独立的 `@twin-studio/runtime` 前端应用，首先打通对外大屏与 `iframe` 嵌套访问页 `/r/:publishCode`。
- **涉及文件**：
  - 新增 `ui/twin/apps/runtime/{package.json,tsconfig.json,vite.config.ts,index.html}`
  - 新增 `ui/twin/apps/runtime/src/{main.tsx,App.tsx,styles/globals.css}`
  - 新增 `ui/twin/apps/runtime/src/api/{runtime-public-api.ts,runtime-stream.ts}`
  - 新增 `ui/twin/apps/runtime/src/viewer/{RuntimeViewerPage.tsx,AccessTokenPrompt.tsx,RuntimeErrorState.tsx}`
- **核心实现要点**：
  - **极简依赖**：仅依赖 `@twin-studio/schema`、`@twin-studio/engine-2d`、`@twin-studio/engine-3d` 与 React，**零引入**任何编辑器侧边栏、属性表单或 AI 组件。
  - **加载与鉴权流**：
    1. 解析路径 `/r/:publishCode` 及 URL Query（若带 `?token=trk_xxx` 自动提取用于静默 `bootstrap`，其余参数如 `deviceKey`、`zone` 提取为初始运行态变量）；
    2. 若链接为 `accessToken` 模式但 URL 未带 `token`（或 `token` 已失效），展示简洁的 Token 输入卡片（`AccessTokenPrompt`）；若 IP 被拒或链接已停用/过期，展示清晰的状态提示页；
    3. `bootstrap` 成功后立即用 `history.replaceState` 移除地址栏中的 `token` 参数（保留其他业务 Query 参数），启动 90 分钟定时 `refresh`；
    4. 拉取 `/api/rt/v1/bundle` 渲染全屏 `Viewport2D` / `Viewport3D`，连接 `/api/rt/v1/stream?rt=...` 驱动全部数据绑定、动画、场景内跳转/弹窗与受控反控；当链接 `allowControl === false` 时，前端同步抑制反控发送并给出只读轻提示。
  - 在 `iframe` 嵌套环境下自动铺满父容器（`100vw × 100vh`，隐藏滚动条，支持自适应缩放）。
- **阶段验收标准**：
  - `pnpm --filter @twin-studio/runtime typecheck && pnpm --filter @twin-studio/runtime build` 通过；
  - 独立浏览器窗口与 `<iframe src="http://localhost:32410/r/p_xxx?token=trk_xxx&deviceKey=dev01">` 嵌套两种方式均能正常渲染 2D/3D 画面、实时流更新与交互。

---

### Phase 6：运行态轻量前端 `ui/twin/apps/runtime` — 运维管理后台（`/admin`）

- **阶段目标**：完成运行态管理后台的「场景运行管理（导入包 + 多链接策略 + 数据源连接覆盖）」与「用户管理」两个模块。
- **涉及文件**：
  - 新增 `ui/twin/apps/runtime/src/api/runtime-admin-api.ts`
  - 新增 `ui/twin/apps/runtime/src/admin/LoginPage.tsx`
  - 新增 `ui/twin/apps/runtime/src/admin/RuntimeAdminLayout.tsx`（顶部/侧边仅 2 个导航项：「场景运行」「用户管理」）
  - 新增 `ui/twin/apps/runtime/src/admin/scenes/SceneManagePage.tsx`
  - 新增 `ui/twin/apps/runtime/src/admin/scenes/ImportBundleModal.tsx`（拖拽上传 `.twinpkg` +「强制覆盖本地修改过的数据源连接」复选框）
  - 新增 `ui/twin/apps/runtime/src/admin/scenes/PublishLinksDrawer.tsx`（一场景多链接列表：新建/编辑链接、切换 `公开 / accessToken`、填写源 IP/CIDR 白名单、开关 `允许设备反控`、设置有效期、一键复制完整访问 URL、重置 Token、启停链接）
  - 新增 `ui/twin/apps/runtime/src/admin/scenes/DatasourceOverrideModal.tsx`（查看该场景关联的数据源，支持修改现场 IP/端口/凭证并一键测试连通性）
  - 新增 `ui/twin/apps/runtime/src/admin/users/UsersPage.tsx`（用户增删改、启停用、重置密码）
- **阶段验收标准**：
  - 1440×900 浏览器核验布局无溢出、无控制台报错；无数据时遵循规范居中显示「空」；
  - 完整跑通：登录 `/admin` → 上传 `.twinpkg` → 为同一场景创建「只读公开链接」与「带 Token + IP 白名单 + 允许反控链接」 → 复制两条链接分别打开验证权限差异。

---

### Phase 7：编辑态在线一键发布 / 离线导出对接 & 跨平台构建打包集成

- **阶段目标**：在编辑态 `apps/studio` 与 `cmd/twin` 接入「一键在线发布到运行态」与「导出离线 `.twinpkg` 包」，并将 `twin-runtime` 纳入全仓 `Makefile` / `package.sh` / `release.sh` 发布流水线。
- **涉及文件**：
  - 修改 `cmd/twin/options/options.go` 与 `etc/twin/{config.yaml,config.package.yaml}`：新增 `runtime` 配置节（`endpoint: "http://127.0.0.1:32410"`、`public-url: ""`、`deploy-token: ""`）。
  - 新增 `pkg/twin/publish/{service.go,handler.go}` 并挂载到 `pkg/twin/web/server.go` 的 `/api/v1/scenes/:id/export-bundle` 与 `/api/v1/scenes/:id/publish`。
  - 新增 `ui/twin/apps/studio/src/api/publish-api.ts` 与 `ui/twin/apps/studio/src/components/ScenePublishModal.tsx`；在 `TopToolbar.tsx` 与 `PlatformShell.tsx` 场景卡片操作菜单中加入 **「发布」** 按钮（弹窗支持 Tab 1「在线一键发布到运行态」与 Tab 2「导出离线发布包 `.twinpkg`」，发布成功后直接展示运行态访问链接与跳转运行态配多链接按钮）。
  - 修改 `hack/lib/golang.sh`、`hack/make-rules/package.sh`、`hack/make-rules/release.sh`：编译 `cmd/twin-runtime`、构建 `@twin-studio/runtime` 并打包进发布压缩包的 `twin-runtime/` 目录（含 `bin/twin-runtime`、`etc/config.yaml`、`front/`、`data/`、`file/`、`logs/`）。
- **全链路交付总验收清单**：
  1. `gofmt -l cmd pkg` 无输出；
  2. `go build ./...` 与 `go test -vet=off ./pkg/twin/... ./pkg/twinruntime/...` 全量通过；
  3. `cd ui/twin && pnpm --filter @twin-studio/studio test && pnpm --filter @twin-studio/studio build && pnpm --filter @twin-studio/runtime build` 全量通过；
  4. **在线模式端到端验证**：编辑态画好场景点击「一键发布」→ 自动推送至 `twin-runtime` → 打开生成的运行态 URL 实时流与画面渲染正常；
  5. **离线模式端到端验证**：编辑态导出 `.twinpkg` → 独立启动仅含 SQLite 的 `twin-runtime` 上传导入 → 修改现场数据源连接测试通过 → 配置只读链接与带 Token 反控链接 → 浏览器直连与 `iframe` 嵌套访问全部验证通过。
