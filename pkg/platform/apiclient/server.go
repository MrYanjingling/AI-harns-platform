package apiclient

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/apis/response"
	"harns-platform/pkg/platform/apiclient/v1"
	"harns-platform/pkg/platform/httpx"
)

func InstallHandler(group *gin.RouterGroup, svc *Service) {
	g := group.Group("/apiClients")
	g.POST("", httpx.WithOperation(httpx.OpCreate, "创建 API 客户端"), create(svc))
	g.GET("", list(svc))
	g.GET("/:id", get(svc))
	g.PUT("/:id", httpx.WithOperation(httpx.OpUpdate, "更新 API 客户端"), update(svc))
	g.PUT("/:id/secret", httpx.WithOperation(httpx.OpUpdate, "重置 API 客户端密钥"), rotateSecret(svc))
	g.PUT("/:id/status", httpx.WithOperation(httpx.OpUpdate, "更新 API 客户端状态"), updateStatus(svc))
	g.DELETE("/:id", httpx.WithOperation(httpx.OpDelete, "删除 API 客户端"), remove(svc))

	group.GET("/openapi/me", profile())
}

func create(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req v1.CreateClientReq
		if !httpx.BindJSON(c, &req) {
			return
		}
		vo, err := svc.Create(c.Request.Context(), &req)
		if err != nil {
			writeErr(c, err)
			return
		}
		response.WriteOK(c, vo)
	}
}

func list(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req v1.ClientQuery
		if !httpx.BindQuery(c, &req) {
			return
		}
		page, err := svc.List(c.Request.Context(), req)
		if err != nil {
			writeErr(c, err)
			return
		}
		response.WriteOK(c, page)
	}
}

func get(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		vo, err := svc.Get(c.Request.Context(), c.Param("id"))
		if err != nil {
			writeErr(c, err)
			return
		}
		response.WriteOK(c, vo)
	}
}

func update(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req v1.UpdateClientReq
		if !httpx.BindJSON(c, &req) {
			return
		}
		vo, err := svc.Update(c.Request.Context(), c.Param("id"), &req)
		if err != nil {
			writeErr(c, err)
			return
		}
		response.WriteOK(c, vo)
	}
}

func updateStatus(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req struct {
			Status string `json:"status" binding:"required,oneof=enabled disabled"`
		}
		if !httpx.BindJSON(c, &req) {
			return
		}
		vo, err := svc.Update(c.Request.Context(), c.Param("id"), &v1.UpdateClientReq{Status: &req.Status})
		if err != nil {
			writeErr(c, err)
			return
		}
		response.WriteOK(c, vo)
	}
}

func rotateSecret(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		vo, err := svc.RotateSecret(c.Request.Context(), c.Param("id"))
		if err != nil {
			writeErr(c, err)
			return
		}
		response.WriteOK(c, vo)
	}
}

func remove(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		if err := svc.Delete(c.Request.Context(), c.Param("id")); err != nil {
			writeErr(c, err)
			return
		}
		response.WriteOK(c, nil)
	}
}

func profile() gin.HandlerFunc {
	return func(c *gin.Context) {
		claims := FromContext(c)
		if claims == nil {
			response.WriteError(c, http.StatusUnauthorized, response.ErrUnauthorized())
			return
		}
		response.WriteOK(c, v1.ProfileVo{ClientID: claims.Subject, Name: claims.Name})
	}
}

func writeErr(c *gin.Context, err error) {
	status := http.StatusBadRequest
	if response.ErrorCode(err) == int(response.ErrCodeInternal) || errors.Is(err, ErrTokenInvalid) {
		status = http.StatusInternalServerError
		if errors.Is(err, ErrTokenInvalid) {
			status = http.StatusUnauthorized
		}
	}
	response.WriteError(c, status, err)
}
