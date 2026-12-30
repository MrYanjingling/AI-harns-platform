package dataset

import (
	"bytes"
	"encoding/json"
	"fmt"
	"regexp"
	"strings"
	"time"

	"github.com/dop251/goja"
)

const transformScriptTimeout = 2 * time.Second

var transformFunctionExpressionRegexp = regexp.MustCompile(`^(?:async\s+)?(?:function\b|[A-Za-z_$][A-Za-z0-9_$]*\s*=>|\([^)]*\)\s*=>)`)

func isTransformFunctionSource(script string) bool {
	return transformFunctionExpressionRegexp.MatchString(strings.TrimSpace(script))
}

func buildTransformFunctionSource(script string) string {
	trimmed := strings.TrimSpace(script)
	if trimmed == "" {
		return ""
	}
	if isTransformFunctionSource(trimmed) {
		return "(" + strings.TrimRight(trimmed, "; \t\r\n") + ")"
	}
	return "(function(data) {\n" + trimmed + "\n})"
}

func normalizeTransformInput(data any) (any, error) {
	if data == nil {
		return nil, nil
	}
	raw, err := json.Marshal(data)
	if err != nil {
		return nil, err
	}
	var normalized any
	if err := json.Unmarshal(raw, &normalized); err != nil {
		return nil, err
	}
	return normalized, nil
}

func normalizeTransformOutput(result goja.Value) (any, error) {
	if result == nil || goja.IsUndefined(result) || goja.IsNull(result) {
		return nil, fmt.Errorf("转换脚本必须返回对象或数组")
	}
	exported := result.Export()
	raw, err := json.Marshal(exported)
	if err != nil {
		return nil, fmt.Errorf("转换脚本返回值无法序列化: %w", err)
	}
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.UseNumber()
	var normalized any
	if err := dec.Decode(&normalized); err != nil {
		return nil, fmt.Errorf("转换脚本返回值无法解析: %w", err)
	}
	switch normalized.(type) {
	case map[string]any, []any:
		return normalized, nil
	default:
		return nil, fmt.Errorf("转换脚本必须返回对象或数组")
	}
}

// ApplyTransformScript executes the dataset transform script with the data extracted by responsePath.
// The script may be either a function(data) { ... } / arrow function expression, or a function body.
func ApplyTransformScript(data any, script string) (any, error) {
	source := buildTransformFunctionSource(script)
	if source == "" {
		return data, nil
	}
	program, err := goja.Compile("transformScript.js", source, false)
	if err != nil {
		return nil, fmt.Errorf("转换脚本语法错误: %w", err)
	}
	vm := goja.New()
	console := vm.NewObject()
	noop := func(goja.FunctionCall) goja.Value { return goja.Undefined() }
	for _, method := range []string{"log", "info", "warn", "error"} {
		_ = console.Set(method, noop)
	}
	_ = vm.Set("console", console)

	normalizedInput, err := normalizeTransformInput(data)
	if err != nil {
		return nil, fmt.Errorf("转换脚本入参序列化失败: %w", err)
	}

	timer := time.AfterFunc(transformScriptTimeout, func() {
		vm.Interrupt("转换脚本执行超时")
	})
	defer timer.Stop()

	value, err := vm.RunProgram(program)
	if err != nil {
		return nil, fmt.Errorf("转换脚本执行失败: %w", err)
	}
	fn, ok := goja.AssertFunction(value)
	if !ok {
		return nil, fmt.Errorf("转换脚本必须定义 function(data) 或箭头函数")
	}
	result, err := fn(goja.Undefined(), vm.ToValue(normalizedInput))
	if err != nil {
		return nil, fmt.Errorf("转换脚本执行失败: %w", err)
	}
	return normalizeTransformOutput(result)
}

func extractAndTransformPayload(data any, responsePath, transformScript string) (any, error) {
	extracted, err := ExtractByPath(data, responsePath)
	if err != nil {
		return nil, err
	}
	return ApplyTransformScript(extracted, transformScript)
}
