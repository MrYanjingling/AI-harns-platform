package httpx

import (
	"fmt"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
)

// BindJSON decodes and validates a JSON request body, writing a standard 400 error on failure.
func BindJSON(c *gin.Context, dst interface{}) bool {
	if err := c.ShouldBindJSON(dst); err != nil {
		response.WriteError(c, response.ErrBadRequest("请求参数无效: "+err.Error()))
		return false
	}
	return true
}

// Recovery catches panics in HTTP handlers and returns a clean 500 JSON response.
func Recovery() gin.HandlerFunc {
	return gin.CustomRecovery(func(c *gin.Context, recovered interface{}) {
		response.WriteError(c, response.ErrInternal(fmt.Sprintf("服务内部异常: %v", recovered)))
		c.Abort()
	})
}
