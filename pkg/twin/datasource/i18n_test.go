package datasource

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/i18n"
)

func TestDatasourceHandlerI18nValidation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	engine := gin.New()
	engine.Use(i18n.Middleware())

	svc := NewService(newMemStore())
	InstallHandler(engine.Group("/api/v1/datasources"), svc)

	cases := []struct {
		name           string
		acceptLanguage string
		query          string
		wantMessage    string
	}{
		{
			name:           "zh-CN default",
			acceptLanguage: "zh-CN",
			wantMessage:    "数据源名称不能为空",
		},
		{
			name:           "en-US header",
			acceptLanguage: "en-US",
			wantMessage:    "Datasource name is required",
		},
		{
			name:           "lang query overrides header",
			acceptLanguage: "zh-CN",
			query:          "?lang=en-US",
			wantMessage:    "Datasource name is required",
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodPost, "/api/v1/datasources"+tc.query, bytes.NewBufferString(`{"name":"","type":"http","config":{}}`))
			req.Header.Set("Content-Type", "application/json")
			if tc.acceptLanguage != "" {
				req.Header.Set("Accept-Language", tc.acceptLanguage)
			}
			rec := httptest.NewRecorder()
			engine.ServeHTTP(rec, req)

			if rec.Code != http.StatusBadRequest {
				t.Fatalf("expected 400, got %d: %s", rec.Code, rec.Body.String())
			}
			var res response.Result
			if err := json.Unmarshal(rec.Body.Bytes(), &res); err != nil {
				t.Fatalf("unmarshal response failed: %v", err)
			}
			if res.Message != tc.wantMessage {
				t.Fatalf("expected localized message %q, got %q", tc.wantMessage, res.Message)
			}
			if len(res.Errors) == 0 || res.Errors[0].Field != "name" {
				t.Fatalf("expected field error on 'name', got %+v", res.Errors)
			}
		})
	}
}
