package mock

import (
	"time"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
)

// DemoPayload is a simple mock object returned by GET /api/v1/mock/demo.
type DemoPayload struct {
	A         string  `json:"a"`
	B         string  `json:"b"`
	C         string  `json:"c"`
	D         string  `json:"d"`
	ID        string  `json:"id"`
	Name      string  `json:"name"`
	Value     float64 `json:"value"`
	Enabled   bool    `json:"enabled"`
	Timestamp string  `json:"timestamp"`
}

func demoHandler(c *gin.Context) {
	response.WriteOK(c, DemoPayload{
		A:         "a",
		B:         "b",
		C:         "c",
		D:         "d",
		ID:        "mock-001",
		Name:      "模拟对象",
		Value:     123.45,
		Enabled:   true,
		Timestamp: time.Now().Format(energyTimeLayout),
	})
}
