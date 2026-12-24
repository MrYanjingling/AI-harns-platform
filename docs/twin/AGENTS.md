# AI-harns-twin — AGENTS.md

> 本文件供人类开发者与 AI 编码代理共同遵循，记录仓库命名、全栈架构、目录结构、常用命令、已完成功能与后续待办。

## 1. 项目定位与核心原则

**AI-harns-twin**（Go module: `ai-harns-twin`，可执行程序: `harns-twin`，前端设计器品牌: **Twin Studio**）是一套 **100% 开源、可商用、无第三方专有版权风险** 的全栈 2D / 3D / CAD / BIM / GIS 数字孪生平台（Go 后端 + `ui/` pnpm monorepo 前端，支持单进程前后端一体化托管与跨平台打包发布）。

- **版权红线（强制）**：所有代码、3D 模型、2D 矢量图标、监控面板、图表、特效与文案必须为原创或使用 MIT / Apache-2.0 / BSD / MPL-2.0 开源库。**严禁**引入或复制任何专有图库、混淆资源（如 HT `__ht__encode`）或专有引擎代码。
- **简单优先、模块清晰**：不引入重复依赖；Go 代码遵循 `gofmt` 与 `go vet` 规范；前端遵循 TypeScript `strict` 规范，禁止 `any` 与空 `catch {}`。
- **交付即验证**：
  - 涉及后端或全栈改动必须跑通 `make check`（等价于 `make lint && make test && make ui-check`）。
  - 仅涉及前端改动至少跑通 `make ui-check`（即 `cd ui && pnpm check`，包含 `typecheck && test && build`）。
  - 涉及 UI / 布局 / 渲染的改动必须在 1440×900 无头浏览器中核验无溢出、无白屏、无控制台错误。

## 2. 技术栈与目录结构

- **后端（Go）**：Go ≥ 1.20（`go.mod` 为 `go 1.26.0`）· Gin v1 · Cobra / pflag · MySQL（`go-sql-driver/mysql` + 内嵌 `golang-migrate/v4` 自动迁移）· Redis（`go-redis/v9`）· MinIO（`minio-go/v7`）· JWT（`golang-jwt/jwt/v5`）· bcrypt · ULID
- **前端（`ui/` pnpm workspace）**：Node ≥ 20 · pnpm workspace（`ai-harns-twin-ui`）· TypeScript 5（strict）· React 19 · Vite 7 · Tailwind CSS v4 · Zustand v5 + Zundo · Zod v4 · Vitest
- **3D 引擎**：Three.js + `@react-three/fiber` + `@react-three/drei` + `@react-three/postprocessing` + `3d-tiles-renderer`
- **2D 引擎**：Konva（`react-konva`）+ ECharts 5 + `polygon-clipping` + `@xyflow/react`
- **多格式导入**：GLTF/GLB（Draco + Meshopt）、OBJ、FBX、PLY、3DGS（`.splat`）、DXF（`dxf-parser`）、IFC（`web-ifc`）、GeoJSON、`.twin.json`

```text
AI-harns-twin/
├── AGENTS.md                       # 仓库协作规范与架构说明（本文件）
├── Makefile                        # 构建、校验、测试、运行与跨平台打包入口
├── go.mod / go.sum                 # Go 模块定义（module ai-harns-twin）
├── cmd/                            # 服务端入口与启动装配
│   ├── main.go                     # CLI 入口
│   ├── app/server.go               # Cobra 命令、运行目录初始化、日志与优雅退出
│   ├── config/config.go            # MySQL / Redis / MinIO 客户端与迁移初始化
│   └── options/options.go          # YAML 配置与 CLI 参数解析
├── pkg/                            # 后端核心包
│   ├── apis/                       # 通用元信息、分页与统一响应封装（response/）
│   ├── generic/                    # 通用 Gin HTTP 服务、CORS、BodyLimit 中间件
│   ├── storage/                    # MySQL / Redis / MinIO 连接与配置定义
│   └── twin/                       # 业务模块
│       ├── auth/                   # JWT 签发与校验、Redis 会话、登录失败锁定
│       ├── httpx/                  # Recovery 等 HTTP 中间件
│       ├── migrate/                # 基于 embed.FS 的 MySQL 自动迁移
│       ├── user/                   # 用户 CRUD、状态管理、密码重置
│       └── web/server.go           # /api/v1 路由、健康/就绪探针、front/ SPA 静态托管
├── migrations/                     # 内嵌 SQL 迁移脚本（users 表与内置 admin 账号）
├── etc/config.yaml                 # 默认服务端配置（默认端口 32400，front/data/file/logs）
├── hack/                           # 构建与发布脚本
│   ├── verify-golang.sh            # Go 版本校验（>= 1.20）
│   └── make-rules/
│       ├── build.sh                # 编译二进制 _output/bin/harns-twin
│       └── package.sh              # 构建前端并打包跨平台发布 zip
├── docs/
│   ├── backend-api-spec.md         # 云端设计态 + 边缘运行态后端接口与加密存储设计规范
│   └── 知识库.md                    # 2D/3D 画布属性、组件配置函数（JS 签名/入参/范围）与交互规范知识库
├── _output/                        # 构建输出目录（bin/ 与 release/，不提交源码）
└── ui/                             # 前端 pnpm monorepo（ai-harns-twin-ui）
    ├── package.json
    ├── pnpm-workspace.yaml
    ├── tsconfig.base.json
    ├── apps/studio/                # 设计器主应用（@twin-studio/studio，dev 端口 5174）
    │   └── src/
    │       ├── components/         # TopToolbar, AssetVault, WorldOutliner, RightInspector,
    │       │                       # ComponentStyleInspector, NodeMetaPanels, NodeMaterialModal,
    │       │                       # ResourceHub, AssetDesignerBanner, PluginThemeDesigners,
    │       │                       # LeftSidebar, AnimationTimeline, ReportDesigner
    │       ├── store/              # studio-store.ts（Zustand + Undo/Redo + 草稿自动保存）,
    │       │                       # resource-store.ts（资源库状态）, blob-storage.ts（IndexedDB）
    │       └── styles/globals.css  # Tailwind v4 样式（含 @source "../../../../packages"）
    └── packages/
        ├── schema/                 # @twin-studio/schema：Zod 场景/资源 Schema、演示场景与单测
        ├── engine-3d/              # @twin-studio/engine-3d：Viewport3D, SceneNode3D, DeviceModels3D, Effects3D, AdvancedNodes3D
        ├── engine-2d/              # @twin-studio/engine-2d：Viewport2D, charts2d, ExtendedWidgets2D, vector-icons, boolean2d
        └── importers/              # @twin-studio/importers：DXF / IFC / GeoJSON / 3D 模型导入器
```

## 3. 常用命令与交付标准

### 3.1 根目录全栈命令（Makefile）

```bash
make check      # 全仓交付校验：lint + Go test + ui-check（交付前必跑全绿）
make lint       # gofmt 格式检查 + go vet ./...
make fmt        # 格式化 cmd / pkg / migrations 下的 Go 源码
make test       # 运行全量 Go 单测
make run        # 启动后端服务（go run ./cmd -c ./etc/config.yaml，默认监听 :32400）
make all        # 构建当前平台二进制（_output/bin/harns-twin）
make package    # 构建前端并跨平台打包（darwin/linux/windows × amd64/arm64 -> _output/release/）
make ui-dev     # 启动前端开发服务器（http://localhost:5174/）
make ui-build   # 构建前端全量 workspace
make ui-check   # 运行前端 typecheck && test && build
make clean      # 清理 _output 目录
```

> **打包参数说明**：`make package` 支持通过环境变量覆盖，例如：
> `make package RELEASE_PLATFORMS="linux/amd64 darwin/arm64" UI_BUILD=0`

### 3.2 前端子目录命令（`cd ui`）

```bash
pnpm dev        # 启动 @twin-studio/studio 开发服务器（http://localhost:5174/）
pnpm typecheck  # 全前端 workspace tsc --noEmit
pnpm test       # 全前端 workspace 单测（Vitest）
pnpm build      # 全前端 workspace 构建（含 Vite 生产打包）
pnpm check      # typecheck && test && build
```

> **Tailwind v4 注意事项**：`ui/apps/studio/src/styles/globals.css` 必须保留 `@source "../../../../packages";`，确保跨 workspace 包内的原子类名被正确扫描。

## 4. 已完成能力与约定

### 4.1 Go 后端与一体化部署能力（`cmd/` + `pkg/`）
- **服务与静态托管**：默认监听 `:32400`；支持从 `ui-dir`（默认 `front/`）直接托管前端 SPA 产物（`assets/*` 长缓存、前端路由自动回退 `index.html`、不拦截 `/api/*`）。
- **基础探针**：`GET /api/v1/health`（存活检查）、`GET /api/v1/ready`（MySQL / Redis / MinIO 就绪检查）。
- **数据库迁移**：启动时自动执行 `migrations/` 中内嵌的 SQL 迁移脚本，初始化 `users` 表及内置超级管理员账号。
- **认证与用户管理**：
  - `/api/v1/auth`：`POST /login`、`POST /logout`、`GET /me`、`GET /index`（HMAC-SHA256 JWT + Redis 会话管理 + 连续登录失败锁定）。
  - `/api/v1/users`：分页列表、详情、新增、编辑、启停状态切换（`PATCH /:id/status`）、重置密码（`PUT /:id/password`）、删除。
- **发布包结构**：解压后即用，包含 `bin/harns-twin`、`bin/config.yaml`、`front/`、`data/`、`file/`、`logs/`，通过 `bin/harns-twin -c ./bin/config.yaml` 启动，相对路径自动基于部署根目录解析。

### 4.2 工作台三面板布局（已按用户确认定型，勿随意改动）
- **顶部单行工具栏** (`TopToolbar.tsx`)：场景预设切换 · `3D | 2D` 模式切换 · 撤销/重做 · 变换工具（移动/旋转/缩放）· 世界/局部坐标系 · 透视/正交 · **吸附**（位于透视右侧、测距左侧，带磁铁图标与「吸附」文字）· 测距 · 漫游 · 动画 · 资源库 · **`资产 | 大纲 | 属性`** 面板开关 · **导入** · **保存** · 截图 · 预览。
  - **已移除**：最左侧竖向工具轨、顶部「打开 / 导出 / GLB 导出」按钮。
- **左侧停靠「资产仓库」** (`AssetVault.tsx`)：支持检索、分类筛选与右上角 `×` 关闭。
- **画布悬浮可拖拽「空间大纲」** (`WorldOutliner.tsx`)：默认悬浮于画布中左区域，标题栏可拖拽移动，带 `×` 关闭；支持 `节点 / 图层 / 编组` 三页签、Shift 多选、编组/解组、转为自定义图标/保存到模型库、右键菜单。
- **右侧停靠「属性配置」** (`RightInspector.tsx`)：带 `×` 关闭；选中节点动态展示 4 页签（`属性 / 交互 / 数据 / 动画`，不支持数据绑定的节点仅展示 `属性 / 动画`），配合 `ComponentStyleInspector.tsx`、`NodeMetaPanels.tsx` 与 `NodeMaterialModal.tsx`；未选中展示 `环境渲染`。
- **资源中心与资源设计器** (`ResourceHub.tsx`、`AssetDesignerBanner.tsx`)：统一管理图标库、面板库、模型库、组合模型库、特效库、组件库，支持 GLB / IFC / DXF 导入、IndexedDB（`blob-storage.ts`）大文件持久化与在线二次编辑。
- **底部状态栏 & 动画时间轴**：实时显示 `FPS / DrawCalls / Triangles / 已选数量`、快捷键提示与自动保存状态；展开动画时显示关键帧轨道与一键爆炸滑块。

### 4.3 3D 引擎能力 (`ui/packages/engine-3d`)
- 基础几何体、建筑构件（墙/地/3D管道/6面裁切体/CSG布尔体/灯光/组合）、**12 套原创程序化 3D 设备模型**（算力机柜、精密冷机、循环冷却塔、干式变电柜、储能电池舱、多轴机械臂、智能搬运车、安防云台机、智慧灯杆、压力储液罐、光伏发电板、备用柴发机）。
- PBR 全通道贴图、离网程序化环境光（不依赖外部 HDRI CDN）、后期特效（Bloom/DOF/暗角/镜面地板）、动态水面、火焰/烟雾粒子、程序化树林、3D 高斯泼溅（Splat）、特种特效（闪电/消融/旗帜/漂浮/体积云）、BIM 楼层抽屉展开与一键爆炸。
- GIS 能力：瓦片底图、GeoJSON 建筑、OGC 3D Tiles、3D 飞线、淹没水面、地球仪、3D 测距与面积测量。
- 3D 功能组件：多画面视频墙、空间轨道环、3D 脉冲热区、3D 空间声源。

### 4.4 2D 引擎能力 (`ui/packages/engine-2d`)
- Konva 视口：滚轮缩放、画布平移、像素标尺、对齐分布、3 种自动布局、框选多选、小地图、拓扑动态连线、2D 矢量布尔运算、自定义图标复用、预览态真实 HTML 交互叠加层。
- **资产仓库 8 大分类全覆盖**：
  - **基础**：20 个基础矢量与管道 + 6 个预制监控面板
  - **功能组件（41）**：嵌入视图、IFRAME、HTML、弹窗、图例、指南针、搜索框、漫游/天气控制、视频/音频/视频墙、日期时间、数字牌、热区、区域热力图、毛玻璃、网格/折叠/Tab/Flow/Split/Border 容器、穿梭框、轮播、导航、日历、时间轴、翻牌器、透视变形等
  - **数据组件（24）**：文本/数字/密码输入、文本域、按钮组、单选/多选/模板选择、日期/颜色选择、复选/单选组、各类滑块/弧形滑块、列表、树、表格、树型表格、分页、图标组
  - **动画组件（14）**：GIF、序列帧、雪碧图、通用/路径动画、跑马灯、星光、火焰、闪电、纸屑、气泡、流光边框、烟雾、烟雾火焰
  - **图表组件（36）**：4 种工业仪表 + 32 种真实 ECharts 图表
  - **表单组件（20）**：表单容器、邮箱/URL/百分比、日期/时间/年月范围选择、级联/列选择、评分、开关按钮组、文件/拖拽上传等
  - **图标**：16 个工业组态图标 + 64 个原创「矢量图元库」+ 用户自定义图标库

### 4.5 2D 组件、画布与事件动作 1:1 复刻规范（强制）

后续所有 **2D 组件（功能/数据/动画/图表/表单）、画布设置、事件动作类型及其他编辑器属性面板与弹框** 的开发与精调，必须严格遵循以下 8 条铁律：

1. **先查源码再动手，绝不靠猜、绝不偷懒**：每做一个组件、面板或事件动作类型，**必须**先逐字核查 CDP 参考源码（`/Users/apple/GolandProjects/cdp/front/libs/editor/editor.js` 的 `getCompProperties()` / `HI()` / `JV` / `xx` / `Cx.add*Content()` / `BB()` 及 `locales/zh.js` 文案），严守版权红线（**绝不**解码或复用 `__ht__encode` 及任何专有代码/资源）。
2. **字段严格 1:1，绝不缺属性、不偷懒简写、不擅自加料、不降级控件**：
   - **禁止缺属性 / 禁止偷懒简写**：CDP 源码里出现的每一个属性、每一个条件显隐联动（`visible`）、每一个单选/下拉选项、每一个勾选框（如弹窗背景/标题背景的颜色与图标切换及拉伸、标题显示、是否遮罩、二次确认、目标关系多选、`fx` 脚本切换等）都必须 1:1 完整实现，**严禁**为了省事跳过字段或合并敷衍；宁可一个一个慢慢做，也绝不允许漏掉任何一个属性。
   - **禁止擅自加料 / 降级控件**：CDP 没有的属性不擅自增加（例如布局容器不加「背景图片」、热力图不叠额外文字），CDP 有的专用控件不降级（如场景选择用下拉列表、KV 属性用键值表、回调函数/HTML/脚本用代码编辑器、颜色/图标二选一用专用复合控件）。
3. **数据绑定按需开放**：核查 CDP 该组件是否支持数据绑定；不支持的组件必须加入 `ui/packages/schema/src/scene.ts` 的 `STATIC_ONLY_2D_TYPES`，仅展示 `属性 | 事件 | 动画` 三页签。
4. **杜绝多个「基础」分组**：右侧属性面板顶部已统一提供唯一通用「基础」分组，组件专属的 `getInspectorSections` **严禁**再命名为「基础」，必须以组件名或具体业务域命名（如「盒布局」「横向布局」「网格配置」「边框样式」）。
5. **图标尽量还原（100% 原创 SVG）**：`renderGlyph` 在保证 100% 原创矢量绘制的前提下，尽量还原 CDP 对应组件的造型特征与分类色系（避免使用 emoji 或与功能不符的通用图标）。
6. **一类一文件、注册表驱动、方便扩展**：
   - 2D 组件：每个组件在 `ui/packages/engine-2d/src/widgets/<分类>/<type>.tsx` 单文件内聚实现 `renderGlyph` + `getInspectorSections` + `renderCanvas`（清理 `Viewport2D.tsx` 遗留分支）。
   - 2D 事件动作类型：每个动作类型在 `ui/apps/studio/src/components/canvas2d-events/actions/<type>.tsx` 单文件独立实现 `EventActionDefinition`，统一在 `canvas2d-events/index.ts` 注册（共 26 种，后续新增只需加单文件并注册一行）。
7. **属性真生效、逐个验收**：面板中每一个属性改动必须在画布/配置中真实生效；每次改动后必须跑通 `make ui-check` 并同步 `front/`，待用户实测验收通过后再进入下一项。
8. **所有弹框/浮层必须跟随全局主题（浅色/深色）**：凡是通过 `createPortal(..., document.body)` 渲染在 `.designer-shell` 之外的弹框、抽屉、右键菜单与确认框，根节点**必须**挂载 `designer-shell` 类（或使用 `globals.css` 语义主题变量 `bg-surface` / `text-fg` / `border-border`），遮罩层使用 `bg-black/45 dark:bg-slate-950/75`，按钮悬停文字避免在浅色模式下硬编码 `hover:text-white`（改用 `hover:text-slate-100`），确保浅色与深色主题下视觉一致、对比度清晰。

## 5. 明确的产品约束与后续待办

1. **IoT 实时数据绑定暂缓**：当前仅保留 `bindings` 与自定义属性 `a:*` 槽位，**不要提前对接真实 IoT 协议或数据源**，等用户明确要求再启动。
2. **报表设计器保持隐藏**：`ReportDesigner.tsx` 保留在代码中，但顶部工具栏的「报表」入口保持隐藏状态。
3. **资源中心隐藏项保持隐藏**：`ResourceHub.tsx` 中的「插件库 / 主题库」代码完整保留（`PluginThemeDesigners.tsx`），但保持 `SHOW_HIDDEN_LIBRARIES = false` 隐藏状态。
4. **GLB 导出待办**：`Viewport3D` 已保留 `onExportGlbReady` 能力，后续在「场景列表」页面补「导出 GLB」按钮时直接复用。
5. **后端业务接口演进**：项目、场景、资源资产、AES-256-GCM/SM4-GCM 加密文件存储、依赖索引与离线包（`.twinpkg`）接口严格遵循 [docs/backend-api-spec.md](docs/backend-api-spec.md) 逐步落地。
6. **参考上下文**：
   - 旧版参考前端源码位于 `/Users/apple/GolandProjects/cdp/front`（仅作功能/交互参考，严禁直接拷贝专有资源）。
   - 历史设计讨论与演进记录可查阅原会话：[Twin Studio 初始构建与迁移会话](conversation://1c15ab3e-cf07-46e5-8578-d57f85a0643f)。
