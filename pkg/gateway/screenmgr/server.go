package screenmgr

import (
	"errors"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/apis/response"
	"harns-platform/pkg/gateway/validation"
	"harns-platform/pkg/i18n"
)

// InstallPublicHandler registers the unauthenticated display page endpoint.
func InstallPublicHandler(group *gin.RouterGroup, svc *Service) {
	if svc == nil {
		return
	}
	group.GET("/public/screens/:id", getPublic(svc))
}

// InstallHandler registers authenticated screen management endpoints.
func InstallHandler(group *gin.RouterGroup, svc *Service, admin gin.HandlerFunc) {
	if svc == nil {
		return
	}
	if admin == nil {
		admin = func(c *gin.Context) {
			response.WriteError(c, http.StatusBadRequest, response.ErrForbidden())
			c.Abort()
		}
	}
	screens := group.Group("/screens")
	screens.GET("/settings", getSettings(svc))
	screens.PUT("/settings", admin, updateSettings(svc))
	screens.GET("", listScreens(svc))
	screens.POST("", admin, createScreen(svc))
	screens.PUT("/:id", admin, updateScreen(svc))
	screens.DELETE("/:id", admin, deleteScreen(svc))
}

func getPublic(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		item, err := svc.GetPublic(c.Request.Context(), strings.TrimSpace(c.Param("id")))
		if err != nil {
			response.WriteError(c, http.StatusBadRequest, err)
			return
		}
		response.WriteOK(c, item)
	}
}

func getSettings(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		item, err := svc.GetSettings(c.Request.Context())
		if err != nil {
			response.WriteError(c, http.StatusBadRequest, err)
			return
		}
		response.WriteOK(c, item)
	}
}

func updateSettings(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req UpdateSettingsRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			response.WriteError(c, http.StatusBadRequest, response.ErrMalformedJSON)
			return
		}
		item, err := svc.UpdateSettings(c.Request.Context(), req.Enabled)
		if err != nil {
			response.WriteError(c, http.StatusBadRequest, err)
			return
		}
		response.WriteOK(c, item)
	}
}

func listScreens(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var q ListQuery
		if err := c.ShouldBindQuery(&q); err != nil {
			response.WriteError(c, http.StatusBadRequest, response.ErrRequestBody)
			return
		}
		page, err := svc.List(c.Request.Context(), q)
		if err != nil {
			response.WriteError(c, http.StatusBadRequest, err)
			return
		}
		response.WriteOK(c, page)
	}
}

func createScreen(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req SaveRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			response.WriteError(c, http.StatusBadRequest, response.ErrMalformedJSON)
			return
		}
		item, err := svc.Create(c.Request.Context(), req)
		if err != nil {
			writeScreenErr(c, err)
			return
		}
		response.WriteOK(c, item)
	}
}

func updateScreen(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req SaveRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			response.WriteError(c, http.StatusBadRequest, response.ErrMalformedJSON)
			return
		}
		item, err := svc.Update(c.Request.Context(), c.Param("id"), req)
		if err != nil {
			writeScreenErr(c, err)
			return
		}
		response.WriteOK(c, item)
	}
}

func deleteScreen(svc *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		if err := svc.Delete(c.Request.Context(), c.Param("id")); err != nil {
			writeScreenErr(c, err)
			return
		}
		response.WriteOK(c, gin.H{"deleted": true})
	}
}

func writeScreenErr(c *gin.Context, err error) {
	var validationErr *validation.ValidationError
	if errors.As(err, &validationErr) {
		lang := i18n.Lang(c)
		items := make([]response.ErrorItem, 0, len(validationErr.Issues))
		for _, issue := range validationErr.Issues {
			items = append(items, response.NewFieldItem(
				lang, response.ErrCodeScreenInvalid, issue.Field, issue.MsgID, issue.Args...))
		}
		response.WriteFieldErrors(c, http.StatusBadRequest, response.ErrCodeScreenInvalid, items)
		return
	}
	response.WriteError(c, http.StatusBadRequest, err)
}
