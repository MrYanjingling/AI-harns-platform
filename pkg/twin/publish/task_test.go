package publish

import "testing"

func TestNextPublishVersion(t *testing.T) {
	cases := map[string]string{
		"1.0.0":   "1.0.1",
		"1.0.99":  "1.1.0",
		"1.9.99":  "1.10.0",
		"1.99.99": "2.0.0",
	}
	for input, want := range cases {
		if got := nextPublishVersion(input); got != want {
			t.Fatalf("nextPublishVersion(%q) = %q, want %q", input, got, want)
		}
	}
}
