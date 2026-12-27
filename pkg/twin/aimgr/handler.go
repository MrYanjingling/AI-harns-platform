package aimgr

import (
	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
)

func InstallHandler(group *gin.RouterGroup, svc *Service) {
	group.GET("/settings", getSettings(svc))
	group.PUT("/settings", updateSettings(svc))
	group.PUT("/model", updateModel(svc))
	group.POST("/model/test", testModel(svc))
	group.PUT("/image-model", updateImageModel(svc))
	group.POST("/image-model/test", testImageModel(svc))
}

func getSettings(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		item, err := svc.GetSettings(c.Request.Context())
		if err != nil {
			response.WriteError(c, err)
			return
		}
		response.WriteOK(c, item)
	}
}

func updateSettings(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req UpdateSettingsReq
		if err := c.ShouldBindJSON(&req); err != nil {
			response.WriteError(c, response.ErrBadRequest("请求参数格式错误"))
			return
		}
		item, err := svc.UpdateSettings(c.Request.Context(), &req)
		if err != nil {
			response.WriteError(c, err)
			return
		}
		response.WriteOK(c, item)
	}
}

func updateModel(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req UpdateModelReq
		if err := c.ShouldBindJSON(&req); err != nil {
			response.WriteError(c, response.ErrBadRequest("请求参数格式错误"))
			return
		}
		item, err := svc.UpdateModel(c.Request.Context(), &req)
		if err != nil {
			response.WriteError(c, err)
			return
		}
		response.WriteOK(c, item)
	}
}

func testModel(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req UpdateModelReq
		if err := c.ShouldBindJSON(&req); err != nil {
			response.WriteError(c, response.ErrBadRequest("请求参数格式错误"))
			return
		}
		if err := svc.TestModel(c.Request.Context(), &req); err != nil {
			response.WriteError(c, err)
			return
		}
		response.WriteOK(c, gin.H{"success": true})
	}
}

func updateImageModel(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req UpdateModelReq
		if err := c.ShouldBindJSON(&req); err != nil {
			response.WriteError(c, response.ErrBadRequest("请求参数格式错误"))
			return
		}
		item, err := svc.UpdateImageModel(c.Request.Context(), &req)
		if err != nil {
			response.WriteError(c, err)
			return
		}
		response.WriteOK(c, item)
	}
}

func testImageModel(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req UpdateModelReq
		if err := c.ShouldBindJSON(&req); err != nil {
			response.WriteError(c, response.ErrBadRequest("请求参数格式错误"))
			return
		}
		if err := svc.TestImageModel(c.Request.Context(), &req); err != nil {
			response.WriteError(c, err)
			return
		}
		response.WriteOK(c, gin.H{"success": true})
	}
}
