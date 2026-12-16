# Twin Studio 后端接口与存储设计规范（v1.0）

> 本文档面向 Twin Studio **云端设计态 + 边缘运行态分离** 架构，定义后端需实现的全部接口、数据库表结构、文件加密存储方案、自定义资产持久化与云边离线包（`.twinpkg`）契约。所有数据结构与前端 `@twin-studio/schema`（`SceneDocument`、`ResourceAsset`）1:1 对齐。

---

## 1. 总体架构与存储原则

### 1.1 存储分层（数据库 + 分目录加密文件存储）
- **关系型数据库（MySQL）**：仅存轻量元信息、目录作用域（`dir_type`）、分类标签、文件 ID、缩略图 ID、依赖索引、版本号、租户/项目权限与加密元数据（**不把大体积场景/图标 JSON 或图片/模型二进制塞进数据库**）。
- **对象存储 / 本地磁盘（MinIO / S3 / 本地加密目录）**：按资源类型分目录存放，与画布设计器保存协议天然对齐：
  - `assets/<fileId>.<ext>`：设计时独立上传的图片、贴图、GIF、序列帧、雪碧图、GLB/OBJ/FBX/IFC/DXF 等二进制原文件；
  - `symbols/<assetId>.json` + `symbols/<assetId>.png`：图标库资产定义 JSON 与同名封面 PNG 缩略图成对存放；
  - `resources/<kind>/<assetId>.json` + `<assetId>.png`：面板、模型、组合模型、特效、组件等资产 JSON 与缩略图成对存放；
  - `scenes/<sceneId>.json` + `scenes/<sceneId>.png`：场景文档 JSON 与封面 PNG 缩略图成对存放。
- **存储明文 vs 静态加密**：参考 CDP 的落盘方式，**默认明文直接落盘**到对象存储（MinIO）或本地 `file/` 目录，便于直接流式预览与 `<img src>` 渲染；若需高密防窃取部署，可在 `ObjectStore` 接口外层套一层可选的 **AES-256-GCM / SM4-GCM** 加密适配器。

### 1.2 核心保存与图片上传时序（两阶段解耦）

```mermaid
sequenceDiagram
  participant UI as 前端设计器
  participant API as Go 后端 (/api/v1)
  participant DB as MySQL
  participant OSS as MinIO / 加密存储

  Note over UI,OSS: 阶段一：设计时上传图片 / 序列帧 / 雪碧图 / 3D 模型（先独立上传）
  UI->>API: POST /files/upload (multipart: file, type=assets, dirType, projectId)
  API->>OSS: 加密写入 assets/<fileId>.<ext>.enc
  API->>DB: 写入 ts_blob_file（含 sha256 去重）
  API-->>UI: 返回 { fileId, path, url }
  UI->>UI: 将 fileId / path 回填至节点 imageUrl / frameImages / modelUrl

  Note over UI,OSS: 阶段二：保存图标 / 资产 / 场景（JSON 文件 + PNG 缩略图一并提交）
  UI->>UI: 序列化 JSON 为 File，画布快照转为 PNG File
  UI->>API: PUT /resources/:id/save (multipart: file=.json, icon=.png, fonts, depFileIds)
  API->>OSS: 成对写入 symbols/<id>.json.enc + symbols/<id>.png.enc
  API->>DB: 更新 ts_resource_asset + 重建 ts_dependency 引用索引
  API-->>UI: 返回 { id, version, docFileId, thumbnailFileId, updatedAt }
```

- **图标内部引用的业务图片**（底图、GIF、序列帧多图、雪碧图、贴图等）：**先独立上传**，拿回 `fileId / path` 写入节点属性；最终保存图标 JSON 时**仅保存引用路径，不内嵌图片 Base64**。
- **图标/场景自身的封面缩略图**：点击保存时由前端从画布截图导出 PNG 二进制 `File`，放在同一 `multipart/form-data` 请求的 `icon` 字段中与 `file`（`.json`）**一并上传**。

### 1.3 统一接口规范
- **Base URL**：`/api/v1`
- **鉴权头**：`Authorization: Bearer <JWT>`，`X-Tenant-Id: <tenantId>`
- **统一响应体**：
```json
{
  "code": 0,
  "message": "ok",
  "data": {}
}
```
- **错误码约定**：`0` 成功、`40100` 未登录/Token 过期、`40300` 无权限、`40400` 资源不存在、`40900` 存在引用依赖不可直接删除、`42200` 参数/Schema 校验失败。

---

## 2. 核心数据库表设计

### 2.1 项目表 `ts_project`
| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `varchar(64)` PK | 项目 UUID |
| `tenant_id` | `varchar(64)` | 租户 ID |
| `name` | `varchar(128)` | 项目名称 |
| `description` | `text` | 描述 |
| `cover_file_id` | `varchar(64)` | 封面缩略图文件 ID |
| `created_by` / `updated_by` | `varchar(64)` | 操作人 |
| `created_at` / `updated_at` | `timestamp` | 时间戳 |

### 2.2 场景表 `ts_scene`
| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `varchar(64)` PK | 场景 UUID（对应 `SceneDocument.id`） |
| `project_id` | `varchar(64)` | 所属项目 ID |
| `name` | `varchar(128)` | 场景名称 |
| `mode` | `varchar(16)` | `3d` / `2d` |
| `doc_file_id` | `varchar(64)` | 加密后的 `SceneDocument` JSON 文件 ID |
| `thumbnail_file_id` | `varchar(64)` | 封面 PNG 缩略图文件 ID |
| `version` | `int` | 乐观锁/发布版本号 |
| `status` | `varchar(16)` | `draft` / `published` |
| `schema_version` | `varchar(16)` | Schema 版本（如 `1.0`） |
| `updated_at` | `timestamp` | 更新时间 |

### 2.3 资源分类表 `category` 与资源库资产表 `resource_asset`

**资源分类表 `category`**：

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `varchar(64)` PK | 分类 ID |
| `name` | `varchar(128)` UK | 分类名称 |
| `description` | `text` NULL | 分类描述 |

**资源库资产表 `resource_asset`**（统一承载 **8 大资源库**：`symbol`、`panel`、`model`、`composite-model`、`special`、`component`、`plugin`、`theme`）：

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `varchar(64)` PK | 资产 ULID/UUID（业务主键，固定不变，对应 `ResourceAsset.id`） |
| `kind` | `varchar(32)` | `symbol` / `panel` / `model` / `composite-model` / `special` / `component` / `plugin` / `theme` |
| `name` | `varchar(128)` | 资产名称 |
| `category_id` | `varchar(64)` NULL | 关联 `category.id` 分类 ID |
| `description` | `text` | 资产用途与悬停描述 |
| `tags` | `json` | 标签数组 `string[]` |
| `fonts` | `json` | 资产引用的自定义字体清单 `string[]` |
| `canvas_mode` | `varchar(8)` | `2d` / `3d` |
| `doc_file_id` | `varchar(64)` NULL | 关联 `ts_blob_file.id`，当前版本加密后的 `ResourceAsset` JSON 文件 ID（新建未设计时为空） |
| `thumbnail_file_id` | `varchar(64)` NULL | 关联 `ts_blob_file.id`，封面 PNG 缩略图文件 ID |
| `state_count` | `int` | 多状态数量（列表卡片直接展示） |
| `data_binding_count` | `int` | 对外数据属性数量 |
| `anim_binding_count` | `int` | 内置动画数量 |
| `created_by` | `varchar(64)` | 创建人 ID |
| `updated_by` | `varchar(64)` | 最后修改人 ID |
| `created_at` | `datetime` | 创建时间 |
| `updated_at` | `datetime` | 更新时间 |

### 2.4 加密二进制文件表 `ts_blob_file`
统一管理 `.glb` / `.gltf` / `.obj` / `.fbx` / `.ply` / `.splat` / `.ifc` / `.dxf` / `.geojson` / `.png` / `.jpg` / `.svg` / 贴图 / 场景与资产 JSON 文件。

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `varchar(64)` PK | 文件 ID（前端 `blobKey` / `fileId`） |
| `tenant_id` | `varchar(64)` | 租户 ID |
| `file_type` | `varchar(32)` | `scene_json` / `asset_json` / `model_3d` / `texture` / `image` / `thumbnail` / `cad_raw` / `bim_raw` / `pkg_export` |
| `original_name` | `varchar(256)` | 原始文件名 |
| `mime_type` | `varchar(128)` | MIME 类型 |
| `size_bytes` | `bigint` | 原始字节数 |
| `sha256` | `char(64)` | 明文 SHA-256（去重与验签用） |
| `storage_key` | `varchar(512)` | 对象存储/磁盘加密对象路径 |
| `enc_alg` | `varchar(32)` | `AES-256-GCM` / `SM4-GCM` |
| `enc_iv` | `varchar(64)` | 加密 IV/Nonce（Base64） |
| `enc_key_version` | `varchar(32)` | 密钥版本号（便于密钥轮换） |
| `created_at` | `timestamp` | 创建时间 |

### 2.5 资源依赖索引表 `ts_dependency`
用于 **防误删校验、影响面分析、全量离线包 `.twinpkg` 打包收集**。

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `bigint` PK | 主键 |
| `source_type` | `varchar(16)` | `scene` / `asset` |
| `source_id` | `varchar(64)` | 引用方 ID |
| `target_type` | `varchar(16)` | `asset` / `file` / `scene` / `device_code` |
| `target_id` | `varchar(128)` | 被引用资产 ID / 文件 ID / 子场景 ID / 设备业务编码 |

### 2.6 版本快照表 `ts_revision`（可选但强烈建议）
记录场景与资产的历史保存版本，支持一键回滚与版本对比。
字段：`id`、`entity_type`（`scene`/`asset`）、`entity_id`、`version`、`doc_file_id`、`remark`、`created_by`、`created_at`。

---

## 3. 后端接口清单（REST API）

### 3.1 项目与场景管理（Scenes）

| 方法与路径 | 说明 | 请求核心参数 | 响应核心数据 |
|---|---|---|---|
| `GET /projects` | 项目列表分页 | `page`, `size`, `keyword` | `{ list, total }` |
| `POST /projects` | 新建项目 | `{ name, description }` | `{ id, ... }` |
| `GET /projects/:projectId/scenes` | 获取项目下场景列表 | `page`, `size`, `mode`, `keyword` | 场景元信息列表（含 `thumbnailUrl`） |
| `POST /projects/:projectId/scenes` | 新建空白/预设场景 | `{ name, mode, template? }` | `{ id, version }` |
| `GET /scenes/:id` | **加载完整场景**（设计态/预览态） | — | `{ meta, document: SceneDocument }`（后端解密 `doc_file_id` 返回，同时返回短期签名或会话加密流） |
| `PUT /scenes/:id/save` | **保存场景（核心接口）** | `multipart/form-data`（见下方字段表） | `{ id, version, updatedAt, docFileId, thumbnailFileId }` |
| `POST /scenes/:id/duplicate` | 复制场景 | `{ name? }` | 新场景元信息 |
| `DELETE /scenes/:id` | 删除场景 | — | `{ ok: true }` |
| `GET /scenes/:id/revisions` | 查询历史版本列表 | `page`, `size` | 版本列表 |
| `POST /scenes/:id/rollback` | 回滚到指定版本 | `{ version }` | 恢复后的元信息 |

**`PUT /scenes/:id/save` 请求字段（`multipart/form-data`）**：

| FormData 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | `string` | 是 | 场景名称 |
| `mode` | `string` | 是 | `2d` / `3d` |
| `expectedVersion` | `string` | 是 | 乐观锁版本号（整型字符串） |
| `file` | `File` | 是 | 序列化后的 `SceneDocument` JSON 文件（`<name>.json`，`application/json`） |
| `icon` | `File` | 否 | 画布实时截图转成的 PNG 封面缩略图（`<name>.png`，`image/png`） |
| `fonts` | `string` | 否 | 引用的自定义字体清单 JSON 数组字符串（如 `"[]"`） |
| `dependencies` | `string` | 否 | 依赖声明 JSON 字符串：`{ assetIds, fileIds, linkedSceneIds, deviceBindings }` |

> 后端处理流程：校验 `expectedVersion` → 流式加密写入 `file`（`scenes/<id>.json.enc`）与 `icon`（`scenes/<id>.png.enc`）→ 重建 `ts_dependency` 引用索引 → 更新 `ts_scene` 与 `ts_revision`。

---

### 3.2 资源库管理（8 大资源库 + 自定义资产）

覆盖：**图标库 (`symbol`)、面板库 (`panel`)、模型库 (`model`)、组合模型 (`composite-model`)、特效库 (`special`)、组件库 (`component`)**，以及代码已预留的 **插件库 (`plugin`)、主题库 (`theme`)**。

| 方法与路径 | 说明 | 请求核心参数 | 响应核心数据 |
|---|---|---|---|
| `GET /resources` | 分页查询资源库列表 | `kind`, `category?`, `canvasMode?`, `keyword?`, `page`, `size` | 资产卡片元信息列表（含缩略图 URL、描述、状态数/数据数/动画数） |
| `POST /resources` | 新建空资产（资源库「新建」弹框提交） | `{ kind, name, description?, category?, canvasMode }` | `{ id, name, kind, createdAt }` |
| `GET /resources/:id` | 加载单个资产完整设计数据 | — | `{ meta, asset: ResourceAsset }`（含 `nodes2d/nodes3d/states/dataBindings/animBindings/plugin/theme`） |
| `PUT /resources/:id/save` | **保存资产设计结果（核心接口）** | `multipart/form-data`（见下方字段表） | `{ id, docFileId, thumbnailFileId, updatedAt }` |
| `POST /resources/:id/duplicate` | 复制资产 | `{ name? }` | 新资产元信息 |
| `GET /resources/:id/references` | 查询引用关系（被哪些场景使用） | — | `{ scenes: [{ id, name }] }` |
| `DELETE /resources/:id` | 删除资产（被引用时默认返回 `40900`，传 `?force=true` 强删） | `force?` | `{ ok: true }` |

**`PUT /resources/:id/save` 请求字段（`multipart/form-data`）**：

| FormData 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `id` | `string` | 是 | 资产唯一 ID（与路径 `:id` 一致） |
| `name` | `string` | 是 | 资产名称 |
| `type` | `string` | 是 | 资源库类型：`symbol` / `panel` / `model` / `composite-model` / `special` / `component` |
| `category` | `string` | 否 | 资产分类 |
| `description` | `string` | 否 | 资产描述 |
| `tags` | `string` | 否 | 标签 JSON 数组字符串（如 `'["暖通","泵"]'`） |
| `file` | `File` | 是 | 资产定义 JSON 文件（`new File([jsonStr], "<name>.json", { type: "application/json" })`） |
| `icon` | `File` | 否 | 画布快照 PNG 缩略图文件（`new File([pngBytes], "<name>.png", { type: "image/png" })`） |
| `fonts` | `string` | 否 | 资产用到的自定义字体清单 JSON 数组字符串（如 `"[]"`） |
| `depFileIds` | `string` | 否 | 资产 JSON 内引用的外部图片/模型 `fileId` 列表 JSON 数组字符串 |

> 后端处理流程：流式加密写入 `file`（如 `symbols/<id>.json.enc`）与 `icon`（如 `symbols/<id>.png.enc`）→ 自动解析或校验 `depFileIds` 重建 `ts_dependency` → 更新 `ts_resource_asset` 元信息（含 `state_count / data_binding_count / anim_binding_count`）。

---

### 3.3 文件与图片/模型独立上传存储（替代本地 IndexedDB `blob-storage.ts`）

设计图标或场景时上传的图片、GIF、序列帧多图、雪碧图、贴图及 3D 模型，**均在上传当下先独立调用本接口落盘**，拿到 `fileId / path` 后再写入节点 JSON，保存图标/场景时不再重复提交原文件。

| 方法与路径 | 说明 | 请求核心参数 | 响应核心数据 |
|---|---|---|---|
| `POST /files/upload` | 单文件上传（图片/贴图/GIF/雪碧图/3D 模型） | `multipart/form-data`: `file`, `type?` (`assets` / `symbols` / `scenes`) | `{ fileId, fileName, originalName, path, url, sizeBytes, sha256, mimeType }` |
| `POST /files/batch-upload` | **批量上传多文件数组**（如序列帧多图、批量导入素材，单次最多 50 个，按上传顺序返回） | `multipart/form-data`: `files`（同名多文件数组）, `type?` (`assets` / `symbols` / `scenes`) | `{ files: [{ fileId, fileName, originalName, path, url, sizeBytes, sha256, mimeType }, ...] }` |
| `GET /files/*filepath` | 按分目录路径读取文件流（如 `GET /api/v1/files/assets/<fileId>.png`） | — | 原始二进制流（带 `Content-Type` 与强缓存头） |
| `DELETE /files/*filepath` | 删除指定路径对象（如 `DELETE /api/v1/files/assets/<fileId>.png`） | — | `{ ok: true }` |

---

### 3.4 CAD / BIM 工程文件导入与转换（可选后端增强）

前端当前已支持在浏览器本地解析轻量 `.dxf` 和 `.ifc`；若面对大型 Revit/IFC 或 DWG 文件，可由后端提供异步转换接口：

| 方法与路径 | 说明 | 请求核心参数 | 响应核心数据 |
|---|---|---|---|
| `POST /cad-bim/import` | 上传原始 `.dwg` / `.dxf` / `.ifc` / `.rvt` | `multipart/form-data`: `file`, `targetKind` (`model` / `composite-model` / `symbol`) | `{ jobId, rawFileId, status: 'pending' }` |
| `GET /cad-bim/jobs/:jobId` | 轮询转换进度 | — | `{ status: 'processing' \| 'done' \| 'failed', progress, resultAssetId?, error? }` |

---

### 3.5 所有「自定义功能」的后端保存归属总览

你在 Twin Studio 中已实现或规划的**全部自定义能力**，后端无需零散建表，均通过标准化的 JSON 字段统一落库/加密存文件：

| 前端自定义功能 | 所在 Schema 字段 | 保存接口 |
|---|---|---|
| **自定义 2D 矢量图标**（大纲「转为图标」） | `ResourceAsset (kind='symbol')` / `SceneDocument.customSymbols` | `POST /resources` 或 `PUT /scenes/:id/save` |
| **自定义 3D 模型 / 组合模型**（大纲「存入模型库」或资源库设计） | `ResourceAsset (kind='model' \| 'composite-model')` | `POST /resources` / `PUT /resources/:id/save` |
| **自定义悬浮监控面板 / 业务组件 / 特效** | `ResourceAsset (kind='panel' \| 'component' \| 'special')` | `POST /resources` / `PUT /resources/:id/save` |
| **节点自定义数据属性 (`a:*`)** | `node.customProperties` / `asset.dataBindings` | 随场景/资产 JSON 一并保存 |
| **多触发 2D/3D 交互事件编排**（单击/双击/移入/移出/值改变 + 14 类动作含楼层/爆炸） | `node.events` | 随场景/资产 JSON 一并保存 |
| **节点级动画与表达式/数据源触发条件**（含 3D 一键爆炸配置） | `node.animations` / `asset.animBindings` | 随场景/资产 JSON 一并保存 |
| **业务图层、预设视角书签 (FlyTo)、漫游路径、关键帧轨道** | `SceneDocument.layers` / `cameraBookmarks` / `roamPath` / `animations` | `PUT /scenes/:id/save` |
| **各组件差异化外观配置**（图表/仪表/表格/按钮/表单/动画速率等） | `Node2D.*` / `Node3D.*` | 随场景/资产 JSON 一并保存 |
| **自定义脚本插件 / 主题色卡**（代码已预留，当前隐藏） | `ResourceAsset (kind='plugin' \| 'theme')` | `PUT /resources/:id/save` |

---

## 4. 云端设计 → 边缘运行离线包（`.twinpkg`）接口与加密契约

### 4.1 云端导出接口
| 方法与路径 | 说明 | 请求参数 | 响应 |
|---|---|---|---|
| `POST /packages/export` | 打包导出加密离线运行包 | `{ projectId, entrySceneId, includeLinkedScenes: true, targetEdgePublicKey?, versionTag }` | `{ jobId, downloadFileId, sha256 }` |
| `GET /packages/:fileId/download` | 下载 `.twinpkg` 加密签名包 | — | 二进制文件流 |

### 4.2 `.twinpkg` 包结构（打包后整体信封加密 + 数字签名）
```text
park-v1.0.twinpkg  (外层：Header + Ed25519/SM2 签名 + 信封加密密钥 + AES-256-GCM/SM4-GCM 密文)
└── 解密后的逻辑内容：
    ├── manifest.json             # 包版本、入口场景 ID、文件 SHA-256 清单、导出时间
    ├── scenes/<sceneId>.json     # 主场景与关联子场景（内部文件引用统一改写为 ./files/<fileId>）
    ├── resources/<assetId>.json  # 关联的图标/面板/模型/组合模型/特效/业务组件
    ├── files/<fileId>.bin        # 关联的 GLB/OBJ/贴图/图片原文件
    └── bindings-contract.json    # 本包所需的全部逻辑设备编码 (deviceCode) 与测点 (pointKey) 清单
```

### 4.3 边缘端运行服务接口（极简只读 Runtime 后端）
| 方法与路径 | 说明 |
|---|---|
| `GET /edge/license/status` | 校验本机硬件指纹 + License 授权状态与有效期 |
| `POST /edge/packages/import` | 上传 `.twinpkg` → 验签 → 用边缘私钥解封密钥 → 加密落盘到本地并注册版本 |
| `GET /edge/packages` | 查看已导入版本列表，支持切换激活版本 / 回滚 |
| `GET /edge/runtime/scene/:sceneId` | 校验 License 后返回场景 JSON（支持会话级加密 ArrayBuffer 传输） |
| `GET /edge/runtime/file/:fileId` | 校验 License 后流式返回模型/贴图（防直接盗链） |
| `GET/PUT /edge/bindings/mapping` | （二期接 IoT）将 `bindings-contract.json` 中的 `deviceCode.pointKey` 映射到边缘现场网关/MQTT/PLC 点位 |

---

## 5. 前端对接迁移 checklist（从当前本地模式切到后端）

Twin Studio 当前纯前端已做好清晰的分层，接入上述后端只需替换 **3 个适配点**，UI 和 2D/3D 引擎零改动：
1. `apps/studio/src/store/studio-store.ts`：将 `saveDraftNow` / `loadPreset` 的 `localStorage` 读写替换为 `GET /scenes/:id` 与 `PUT /scenes/:id/save`（使用 `FormData` 组装 `file` JSON 文件、`icon` PNG 缩略图文件及 `dependencies` 提交）。
2. `apps/studio/src/store/resource-store.ts`：将 `localStorage` 替换为 `/resources` CRUD 与 `PUT /resources/:id/save`（`FormData` 同时提交 `file` 资产 `.json`、`icon` 封面 `.png`、`fonts` 与 `depFileIds`）。
3. `apps/studio/src/store/blob-storage.ts`：将 `saveBlobFile` / `resolveBlobUrl` 的 IndexedDB 读写替换为 `POST /files/upload`（`FormData` 独立上传图片/序列帧/雪碧图/模型，立即返回 `fileId / url` 回填节点）与 `GET /files/:fileId/content`。
