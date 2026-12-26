package engine

import (
	"encoding/json"
	"fmt"

	"github.com/dop251/goja"
)

// A world's rules and scenarios are TypeScript. The build bundles them into a
// script, and worldScript runs that script. Everything crosses as JSON text.
type worldScript struct {
	vm     *goja.Runtime
	engine *goja.Object
}

func loadWorld(slug, bundle string) (*worldScript, error) {
	vm := goja.New()
	if _, err := vm.RunScript(slug+".js", bundle); err != nil {
		return nil, fmt.Errorf("the %s world's script failed to load: %w", slug, err)
	}
	bundled := vm.Get("Bundle")
	if bundled == nil || goja.IsUndefined(bundled) {
		return nil, fmt.Errorf("the %s world's script doesn't define Bundle", slug)
	}
	return &worldScript{vm: vm, engine: bundled.ToObject(vm).Get("engine").ToObject(vm)}, nil
}

func (w *worldScript) invoke(method string, args ...any) (string, error) {
	function, ok := goja.AssertFunction(w.engine.Get(method))
	if !ok {
		return "", fmt.Errorf("the world's script has no %s", method)
	}
	values := make([]goja.Value, len(args))
	for i, arg := range args {
		switch typed := arg.(type) {
		case string:
			values[i] = w.vm.ToValue(typed)
		case json.RawMessage:
			values[i] = w.vm.ToValue(string(typed))
		case int:
			values[i] = w.vm.ToValue(typed)
		default:
			encoded, err := json.Marshal(arg)
			if err != nil {
				return "", err
			}
			values[i] = w.vm.ToValue(string(encoded))
		}
	}
	result, err := function(w.engine, values...)
	if err != nil {
		return "", fmt.Errorf("the world's %s failed: %w", method, err)
	}
	return result.String(), nil
}

func (w *worldScript) invokeInto(into any, method string, args ...any) error {
	result, err := w.invoke(method, args...)
	if err != nil {
		return err
	}
	return json.Unmarshal([]byte(result), into)
}
