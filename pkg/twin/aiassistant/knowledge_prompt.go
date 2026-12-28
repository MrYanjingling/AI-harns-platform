package aiassistant

import (
	"bytes"
	"encoding/json"
	"io/fs"
	"path"
	"sort"
	"strings"
	"sync"

	"harns-platform/pkg/twin/aiassistant/knowledge"
)

type componentSpec struct {
	Type           string `json:"type"`
	Label          string `json:"label"`
	Category       string `json:"category"`
	InIconDesigner bool   `json:"inIconDesigner"`
	Path           string
	CompactedJSON  string
}

type catalogEntry struct {
	Type           string `json:"type"`
	Label          string `json:"label"`
	Category       string `json:"category"`
	InIconDesigner bool   `json:"inIconDesigner"`
}

type embeddedKnowledge struct {
	docs        map[string]string
	components  map[string]componentSpec
	orderedComp []componentSpec
	catalog2D   string
	catalogIcon string
}

var (
	kbOnce sync.Once
	kbData *embeddedKnowledge
)

func getKnowledge() *embeddedKnowledge {
	kbOnce.Do(func() {
		kb := &embeddedKnowledge{
			docs:       make(map[string]string),
			components: make(map[string]componentSpec),
		}
		_ = fs.WalkDir(knowledge.FS, ".", func(rel string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() || strings.HasSuffix(rel, ".go") {
				return nil
			}
			raw, readErr := knowledge.FS.ReadFile(rel)
			if readErr != nil || len(raw) == 0 {
				return nil
			}
			ext := strings.ToLower(path.Ext(rel))
			var text string
			if ext == ".json" {
				var buf bytes.Buffer
				if json.Compact(&buf, raw) == nil {
					text = buf.String()
				} else {
					text = strings.TrimSpace(string(raw))
				}
			} else {
				text = strings.TrimSpace(string(raw))
			}
			kb.docs[rel] = text

			if strings.HasPrefix(rel, "2d/components/") && ext == ".json" && !strings.HasSuffix(rel, "_template.json") {
				var meta struct {
					Kind           string `json:"kind"`
					Type           string `json:"type"`
					Label          string `json:"label"`
					Category       string `json:"category"`
					InIconDesigner *bool  `json:"inIconDesigner"`
				}
				if json.Unmarshal(raw, &meta) == nil && meta.Type != "" && meta.Kind == "2d-component" {
					inIcon := meta.Category == "basic"
					if meta.InIconDesigner != nil {
						inIcon = *meta.InIconDesigner
					}
					spec := componentSpec{
						Type:           meta.Type,
						Label:          meta.Label,
						Category:       meta.Category,
						InIconDesigner: inIcon,
						Path:           rel,
						CompactedJSON:  text,
					}
					kb.components[meta.Type] = spec
					kb.orderedComp = append(kb.orderedComp, spec)
				}
			}
			return nil
		})
		sort.Slice(kb.orderedComp, func(i, j int) bool {
			if kb.orderedComp[i].Category != kb.orderedComp[j].Category {
				return kb.orderedComp[i].Category < kb.orderedComp[j].Category
			}
			return kb.orderedComp[i].Type < kb.orderedComp[j].Type
		})
		allEntries := make([]catalogEntry, 0, len(kb.orderedComp))
		iconEntries := make([]catalogEntry, 0, len(kb.orderedComp))
		for _, c := range kb.orderedComp {
			entry := catalogEntry{
				Type:           c.Type,
				Label:          c.Label,
				Category:       c.Category,
				InIconDesigner: c.InIconDesigner,
			}
			allEntries = append(allEntries, entry)
			if c.InIconDesigner {
				iconEntries = append(iconEntries, entry)
			}
		}
		if b, err := json.Marshal(allEntries); err == nil {
			kb.catalog2D = string(b)
		}
		if b, err := json.Marshal(iconEntries); err == nil {
			kb.catalogIcon = string(b)
		}
		kbData = kb
	})
	return kbData
}

type requestEditorContext struct {
	EditorMode string `json:"editorMode"`
	Editor     string `json:"editor"`
	Asset      *struct {
		ID   string `json:"id"`
		Name string `json:"name"`
		Kind string `json:"kind"`
	} `json:"asset,omitempty"`
	SelectedNodeTypes []string `json:"selectedNodeTypes,omitempty"`
}

func isIconEditorContext(raw json.RawMessage) bool {
	scope, _, _ := resolveEditorScope(raw)
	return scope == "icon"
}

func resolveEditorScope(rawContext json.RawMessage) (scope string, assetKind string, selectedTypes []string) {
	scope = "2d"
	if len(rawContext) == 0 || !json.Valid(rawContext) {
		return scope, "", nil
	}
	var ctx requestEditorContext
	if json.Unmarshal(rawContext, &ctx) != nil {
		return scope, "", nil
	}
	mode := strings.ToLower(strings.TrimSpace(ctx.EditorMode))
	editor := strings.ToLower(strings.TrimSpace(ctx.Editor))
	kind := ""
	if ctx.Asset != nil {
		kind = strings.ToLower(strings.TrimSpace(ctx.Asset.Kind))
	}
	if mode == "icon" || mode == "panel" || editor == "icon" || editor == "panel" || kind == "symbol" || kind == "panel" {
		if mode == "panel" || editor == "panel" || kind == "panel" {
			return "icon", "panel", ctx.SelectedNodeTypes
		}
		return "icon", "symbol", ctx.SelectedNodeTypes
	}
	if mode == "3d" || editor == "3d" {
		return "3d", "", ctx.SelectedNodeTypes
	}
	return "2d", "", ctx.SelectedNodeTypes
}

var componentAliases = map[string][]string{
	"pipe2d":          {"水管", "管道", "管线", "水流", "流动", "流体", "pipe", "flow"},
	"round-rect":      {"圆角矩形", "外壳", "外壁", "法兰", "底影", "水影", "底座", "面板框"},
	"rect":            {"矩形", "高光", "背景框", "横条"},
	"circle":          {"圆", "圆形", "指示灯", "外圈", "圆环"},
	"ellipse":         {"椭圆", "阴影"},
	"arc":             {"圆弧", "弧线", "半圆"},
	"polygon":         {"多边形", "扇叶", "叶片"},
	"irregular":       {"不规则图形", "异形", "自定义路径"},
	"triangle":        {"三角形", "锥形", "阀芯"},
	"text":            {"文字", "文本", "标题", "标签", "读数"},
	"arrow":           {"箭头", "流向"},
	"chart-line":      {"折线图", "曲线图", "趋势图", "温度曲线"},
	"chart-bar":       {"柱状图", "柱图", "条形图"},
	"chart-pie":       {"饼图", "占比图"},
	"chart-ring":      {"环形图", "圆环图"},
	"gauge":           {"仪表盘", "指针表"},
	"progress":        {"进度条", "水位条"},
	"liquid":          {"水球图", "液位球"},
	"switch":          {"开关", "滑动开关", "启停开关"},
	"button":          {"按钮", "控制按钮"},
	"select":          {"下拉框", "单选下拉"},
	"area-select":     {"分区下拉", "园区下拉", "区域切换"},
	"multi-select":    {"多项选择", "多选下拉", "多标签选择"},
	"table":           {"表格", "数据表"},
	"flop":            {"翻牌器", "数字翻牌"},
	"count-card":      {"统计卡片", "指标卡"},
	"toggle-button":   {"切换按钮", "状态按钮"},
	"checkbox-button": {"复选按钮"},
}

var coreIconBasicTypes = []string{
	"pipe2d",
	"round-rect",
	"rect",
	"circle",
	"ellipse",
	"arc",
	"polygon",
	"irregular",
	"triangle",
	"diamond",
	"hexagon",
	"text",
	"arrow",
}

func collectQueryText(messages []providerMessage) string {
	var b strings.Builder
	start := 0
	if len(messages) > 4 {
		start = len(messages) - 4
	}
	for i := start; i < len(messages); i++ {
		if messages[i].Role == "user" {
			b.WriteString(messages[i].Content)
			b.WriteByte('\n')
		}
	}
	return strings.ToLower(b.String())
}

func selectRelevantComponents(kb *embeddedKnowledge, scope, assetKind, query string, selectedTypes []string) []componentSpec {
	chosen := make(map[string]componentSpec)
	order := make([]string, 0, 16)
	add := func(typeName string) {
		spec, ok := kb.components[typeName]
		if !ok {
			return
		}
		if scope == "icon" && assetKind == "symbol" && !spec.InIconDesigner && spec.Category != "basic" {
			return
		}
		if _, exists := chosen[typeName]; exists {
			return
		}
		chosen[typeName] = spec
		order = append(order, typeName)
	}

	for _, t := range selectedTypes {
		add(strings.TrimSpace(t))
	}

	if scope == "icon" {
		for _, t := range coreIconBasicTypes {
			add(t)
		}
	}

	for _, spec := range kb.orderedComp {
		if len(order) >= 22 {
			break
		}
		typeLower := strings.ToLower(spec.Type)
		labelLower := strings.ToLower(spec.Label)
		matched := (typeLower != "" && strings.Contains(query, typeLower)) ||
			(labelLower != "" && strings.Contains(query, labelLower))
		if !matched {
			for _, kw := range componentAliases[spec.Type] {
				if strings.Contains(query, strings.ToLower(kw)) {
					matched = true
					break
				}
			}
		}
		if matched {
			add(spec.Type)
		}
	}

	if scope == "2d" && len(order) == 0 {
		for _, fallback := range []string{"text", "rect", "round-rect", "pipe2d", "chart-line", "button", "switch"} {
			add(fallback)
		}
	}

	result := make([]componentSpec, 0, len(order))
	for _, t := range order {
		result = append(result, chosen[t])
	}
	return result
}

func buildSystemPrompt(lang string, rawContext json.RawMessage, messages []providerMessage, resolvedImages []*resolvedImage) string {
	kb := getKnowledge()
	scope, assetKind, selectedTypes := resolveEditorScope(rawContext)
	query := collectQueryText(messages)
	isEN := strings.HasPrefix(strings.ToLower(strings.TrimSpace(lang)), "en")

	var sb strings.Builder
	if isEN {
		sb.WriteString("You are the AI assistant for the AI-harns-twin digital twin platform.\n")
		sb.WriteString("Strictly follow the platform knowledge base rules below. Never invent unsupported node types, action ops, or property keys.\n")
	} else {
		sb.WriteString("你是 AI-harns-twin 数字孪生平台的 AI 设计与组态助手。\n")
		sb.WriteString("你必须严格遵守下方平台知识库中的坐标、组件字段、多状态、数据属性绑定、动画触发以及 actions 协议，严禁编造知识库中不存在的组件 type、属性名或 action op。\n")
	}

	sb.WriteString("\n## 响应输出硬性协议 (Response JSON Contract)\n")
	sb.WriteString("1. 你的整个回复**必须且只能是一个合法的 JSON 对象**（不要在 JSON 前后附加额外散文，也不要把 actions JSON 重复粘贴到 reply 字符串中；前端会自动把 `actions` 渲染为带 JSON 详情的配置数据框并提供「应用到画布」按钮）。\n")
	sb.WriteString("2. JSON 顶层结构固定为：\n")
	if scope == "icon" {
		sb.WriteString(`{"reply": "简洁清晰的中文设计说明（分条说明：1.图元结构 2.状态配置 3.数据属性与绑定 4.动画规则）", "actions": [ /* 图标/面板操作数组 */ ]}`)
	} else {
		sb.WriteString(`{"reply": "简洁清晰的中文设计说明", "actions": [ /* 画布操作数组；纯问答无需改动画布时省略或传 [] */ ]}`)
	}
	sb.WriteString("\n3. 若只是纯知识问答且用户未要求生成/修改画布或图标，返回 `{\"reply\": \"...\"}` 即可。\n")

	if scope == "icon" {
		modeName := "图标库编辑器 (symbol)"
		if assetKind == "panel" {
			modeName = "面板库编辑器 (panel)"
		}
		sb.WriteString("4. 当前用户正处于 **" + modeName + "**！严禁输出 `svg` 静态图片代替可编辑的 `nodes2d` 节点结构！生成或重绘完整图标/面板时，`actions` 数组必须按顺序一次性配齐：\n")
		sb.WriteString("   - `setIconAsset`：设置图标 `name`、合适的画布 `width` / `height`、`description` 与 `iconCanvas`（如 `backgroundColor: \"transparent\"`、`clip: true`、管件连接吸附点 `attachPoints`）；\n")
		sb.WriteString("   - `setIconStates`（存在多状态时，如冷水/温水、运行/停止/告警）：用 `mode: \"replace\"` 定义各状态（含 `id`、`name`、`value`、`description`），并指定 `defaultStateId` 与 `activeState`；\n")
		sb.WriteString("   - `setIconDataBindings`（存在水阀开关、温度、转速等自定义数据属性时）：用 `mode: \"replace\"` 在 `dataBindings` 中先声明属性（`key`、`label`、`type`、`value`、`bindable: true`）；\n")
		sb.WriteString("   - `addNodes`：新建整套图标时设 `clearExisting: true`，所有图元必须完全落在 `[0, width] × [0, height]` 画布边界内；公共底座/管道外壁/法兰/高光的 `state` 必须为 `\"\"`（所有状态常显），某状态专属图元（如冷水蓝底影+蓝水流 vs 温水红底影+红水流）的 `state` 必须设为对应状态的 `value`（如 `\"cold\"` / `\"warm\"`）；管内水流优先使用 `pipe2d`（开启 `flowEnabled: true`、`flowGradient: true`、`flowGradientColor`、`flowGradientEdgeColor`，并在 `node.bindings` 中配置 `{ \"id\": \"...\", \"property\": \"flowEnabled\", \"sourceType\": \"attr\", \"sourceId\": \"attr@<开关key>\", \"expression\": \"return Boolean(v1);\" }` 控制水流启停）；\n")
		sb.WriteString("   - `setIconAnimations`（配置图标动画列表 `animBindings`）：用 `mode: \"replace\"`，动画 `type` 仅限 `blink | blend | throb | heartbeat | rotation | scale | position | flow | path | custom`；`rotation/blink/blend/heartbeat/scale/throb/position` 必须在 `dataBindings` 定义插值属性并由子图元 `bindings` 绑定 `attr@<key>`，动画填写对应的 `rotationAttr/opacityAttr/blendAttr/scaleAttr/yAttr`，`custom` 使用 `frames[].properties[].attr`，缺少属性桥或子图元绑定时不生效；`flow` 直接驱动虚线/管线子图元（`flowSpeed`/`direction`），`path` 必须指定内部路径节点 `pathNodeId`（`lookAt`/`direction`）；由属性条件控制启停时必须设 `triggerMode: \"data\"` 且 `condition` 左值写 `\"attr:<key>\"`（如 `[ [{\"value1\": \"attr:valveOpen\", \"operator\": \"=\", \"value2\": \"true\"}] ]`），运算符只能用 `= | != | < | <= | > | >=`。\n")
	} else if scope == "2d" {
		sb.WriteString("4. 当前用户正处于 **2D 场景画布编辑器**！需要创建或修改画布节点、数据绑定、交互事件或画布配置时，在 `actions` 数组中输出受支持的 `addNode` / `addNodes` / `updateNode` / `deleteNode` / `addBinding` / `setEventAction` / `setCanvasConfig` 等操作。\n")
	}

	appendDoc := func(title, relPath string) {
		content, ok := kb.docs[relPath]
		if !ok || content == "" {
			return
		}
		sb.WriteString("\n### [知识库] " + title + " (" + relPath + ")\n")
		sb.WriteString(content)
		sb.WriteByte('\n')
	}

	if scope == "icon" {
		appendDoc("图标与面板编辑器总纲", "icon/README.md")
		appendDoc("Actions 协议 Schema", "actions/actions.schema.json")
		appendDoc("Actions 标准示例（含智能温控双状态流动水管与冷却风机）", "actions/examples.json")
		appendDoc("图标多状态规范", "icon/states.json")
		appendDoc("图标数据属性与 attr@ 绑定规范", "icon/data-bindings.json")
		appendDoc("图标内置动画与数据驱动触发规范", "icon/animations.json")
		appendDoc("图标画布配置规范", "icon/canvas.json")
		appendDoc("图标完整资产示例", "icon/examples.json")
		if strings.Contains(query, "素材") || strings.Contains(query, "分类") || strings.Contains(query, "树") || strings.Contains(query, "组合") {
			appendDoc("图标资源元数据", "icon/asset.json")
			appendDoc("图标场景树规范", "icon/scene-list.json")
			appendDoc("图标素材面板规范", "icon/materials.json")
		}
		appendDoc("Node2D 通用基础字段", "2d/common/node-base.json")
		appendDoc("Node2D 变换与锚点规范", "2d/common/transform.json")
		appendDoc("Node2D 属性绑定槽位结构", "2d/common/binding.json")
		if kb.catalogIcon != "" {
			sb.WriteString("\n### [知识库] 图标/面板可用 2D 组件类型总表\n")
			sb.WriteString(kb.catalogIcon)
			sb.WriteByte('\n')
		}
	} else if scope == "3d" {
		appendDoc("3D 场景画布说明", "3d/README.md")
		appendDoc("Actions 协议 Schema", "actions/actions.schema.json")
	} else {
		appendDoc("2D 场景画布总纲", "2d/README.md")
		appendDoc("Actions 协议 Schema", "actions/actions.schema.json")
		appendDoc("Actions 标准示例", "actions/examples.json")
		appendDoc("2D 画布属性", "2d/canvas/properties.json")
		appendDoc("Node2D 通用基础字段", "2d/common/node-base.json")
		appendDoc("Node2D 变换公共属性", "2d/common/transform.json")
		appendDoc("Node2D 数据绑定规范", "2d/common/binding.json")
		appendDoc("Node2D 交互事件与动作类型", "2d/common/events.json")
		appendDoc("Node2D 动作类型清单", "2d/common/action-types.json")
		appendDoc("Node2D 动画规范", "2d/common/animation.json")
		appendDoc("Node2D JS 配置函数规范", "2d/common/scripting.json")
		if kb.catalog2D != "" {
			sb.WriteString("\n### [知识库] 2D 组件类型目录\n")
			sb.WriteString(kb.catalog2D)
			sb.WriteByte('\n')
		}
	}

	if scope == "icon" || scope == "2d" {
		matched := selectRelevantComponents(kb, scope, assetKind, query, selectedTypes)
		if len(matched) > 0 {
			sb.WriteString("\n### [知识库] 本次任务相关 2D 组件详细字段规范\n")
			for _, spec := range matched {
				sb.WriteString("#### " + spec.Type + " (" + spec.Label + ", " + spec.Path + ")\n")
				sb.WriteString(spec.CompactedJSON)
				sb.WriteByte('\n')
			}
		}
	}

	if len(rawContext) > 0 && json.Valid(rawContext) {
		contextText := strings.TrimSpace(string(rawContext))
		if contextText != "" {
			runes := []rune(contextText)
			if len(runes) > maxRequestContext {
				contextText = string(runes[:maxRequestContext])
			}
			sb.WriteString("\n## 当前编辑器实时上下文 (JSON)\n")
			sb.WriteString(contextText)
			sb.WriteByte('\n')
			if scope == "icon" || scope == "2d" || scope == "3d" {
				sb.WriteString("说明：context.selectedNodes 是当前选中组件的字段摘要；当用户提到“当前选中组件”时，优先依据其中的 id、name、type 和现有属性生成修改，actions 中引用对应节点 id；selectedNodeIds/selectedNodeTypes 为选中集合。\n")
			}
		}
	}

	if len(resolvedImages) > 0 {
		sb.WriteString("\n## 用户上传的可用图片\n")
		for _, img := range resolvedImages {
			sb.WriteString("fileId=" + img.asset.FileID + ", name=" + img.asset.Name + "; ")
		}
		sb.WriteString("如需请求图片编辑 imageEdit，sourceImageId 请填写对应图片的 fileId。\n")
	}

	return sb.String()
}
