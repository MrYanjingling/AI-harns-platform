package dataset

import "testing"

func TestFormatHarnsGatewayActionValueNumericBool(t *testing.T) {
	numeric := &FieldSchema{ValueType: "number", RawDataType: "INT16"}
	cases := []struct {
		name string
		val  any
		s    *FieldSchema
		want string
	}{
		{name: "numeric bool true", val: true, s: numeric, want: "1"},
		{name: "numeric bool false", val: false, s: numeric, want: "0"},
		{name: "numeric number", val: 42, s: numeric, want: "42"},
		{name: "numeric string", val: "7", s: numeric, want: "7"},
		{name: "bit bool", val: true, s: &FieldSchema{ValueType: "boolean", RawDataType: "bit"}, want: "1"},
		{name: "bool false", val: false, s: &FieldSchema{ValueType: "boolean", RawDataType: "BOOL"}, want: "false"},
		{name: "string bool", val: true, s: &FieldSchema{ValueType: "string", RawDataType: "STRING"}, want: "true"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := formatHarnsGatewayActionValue(tc.val, tc.s)
			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
			if got != tc.want {
				t.Fatalf("got %q, want %q", got, tc.want)
			}
		})
	}
}
