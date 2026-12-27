package aiassistant

import (
	"encoding/json"
	"strings"
	"testing"
)

func TestBuildSystemPromptIconScopeLoadsIconKnowledge(t *testing.T) {
	ctxJSON := json.RawMessage(`{"editor":"icon","asset":{"id":"sym-1","name":"未命名图标","kind":"symbol","width":160,"height":120}}`)
	messages := []providerMessage{
		{
			Role:    "user",
			Content: "我想生成一个水管的图标 水管里面带着水的影子 然后水可以流动 并且给水管绑定一个水流动动画 当前水阀门的开关为true时 则水管开始流动，并且再设置2个状态 当温度高时是温水 流动的水的颜色是红色 当温度低时是冷水 流动的水的颜色是蓝色",
		},
	}
	prompt := buildSystemPrompt("zh-CN", ctxJSON, messages, nil)

	requiredSnippets := []string{
		"图标库编辑器 (symbol)",
		"icon/README.md",
		"actions/actions.schema.json",
		"actions/examples.json",
		"setIconStates",
		"setIconDataBindings",
		"setIconAnimations",
		"attr@valveOpen",
		"attr:valveOpen",
		"pipe2d",
		"round-rect",
	}
	for _, snippet := range requiredSnippets {
		if !strings.Contains(prompt, snippet) {
			t.Fatalf("expected icon system prompt to contain %q", snippet)
		}
	}
}

func TestBuildSystemPrompt2DScopeMatchesChartAndWidgets(t *testing.T) {
	ctxJSON := json.RawMessage(`{"editor":"scene","canvas":{"width":1920,"height":1080,"nodeCount":0}}`)
	messages := []providerMessage{
		{
			Role:    "user",
			Content: "帮我放一个折线图、一个分区下拉和一个多项选择组件",
		},
	}
	prompt := buildSystemPrompt("zh-CN", ctxJSON, messages, nil)

	for _, snippet := range []string{"chart-line", "area-select", "multi-select", "seriesModelUseTheme"} {
		if !strings.Contains(prompt, snippet) {
			t.Fatalf("expected 2d system prompt to contain %q", snippet)
		}
	}
}

func TestExtractAssistantPayloadVariants(t *testing.T) {
	cases := []struct {
		name        string
		raw         string
		wantActions int
		wantReply   string
	}{
		{
			name:        "pure json",
			raw:         `{"reply":"已绘制智能温控水管","actions":[{"op":"setIconAsset","name":"水管","width":180,"height":64}]}`,
			wantActions: 1,
			wantReply:   "已绘制智能温控水管",
		},
		{
			name:        "prose plus fenced actions without reply field",
			raw:         "为您设计了冷/温双态水管图标：\n```json\n{\"actions\":[{\"op\":\"setIconStates\",\"states\":[]},{\"op\":\"addNodes\",\"nodes\":[]}]}\n```",
			wantActions: 2,
			wantReply:   "为您设计了冷/温双态水管图标：",
		},
		{
			name:        "prose plus raw action array fence",
			raw:         "下面是图标配置：\n```json\n[{\"op\":\"setIconAsset\",\"name\":\"水管\"}]\n```",
			wantActions: 1,
			wantReply:   "下面是图标配置：",
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, ok := extractAssistantPayload(tc.raw)
			if !ok {
				t.Fatalf("expected structured payload extraction to succeed")
			}
			if len(got.Actions) != tc.wantActions {
				t.Fatalf("got %d actions, want %d", len(got.Actions), tc.wantActions)
			}
			if got.Reply != tc.wantReply {
				t.Fatalf("got reply %q, want %q", got.Reply, tc.wantReply)
			}
		})
	}
}
