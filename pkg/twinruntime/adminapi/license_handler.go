package adminapi

import (
	"errors"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twinruntime/licensemgr"
)

type licenseImportRequest struct {
	Data string `json:"data"`
}

func (h *Handler) GetLicenseHandler(c *gin.Context) {
	if h.deps.LicenseSvc == nil {
		response.WriteError(c, response.ErrInternal("License 服务未初始化"))
		return
	}
	response.WriteOK(c, h.deps.LicenseSvc.GetStatus())
}

func (h *Handler) ImportLicenseHandler(c *gin.Context) {
	if h.deps.LicenseSvc == nil {
		response.WriteError(c, response.ErrInternal("License 服务未初始化"))
		return
	}
	var req licenseImportRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.WriteError(c, response.ErrBadRequestI18n("common.invalid_json"))
		return
	}
	status, err := h.deps.LicenseSvc.Import(c.Request.Context(), req.Data)
	if err != nil {
		writeLicenseErr(c, err)
		return
	}
	response.WriteOK(c, status)
}

func writeLicenseErr(c *gin.Context, err error) {
	switch {
	case errors.Is(err, licensemgr.ErrPublicKeyUnavailable):
		response.WriteError(c, response.ErrBadRequestI18n("error.license_public_key_unavailable"))
	case errors.Is(err, licensemgr.ErrMismatch):
		response.WriteError(c, response.ErrBadRequestI18n("error.license_runtime_mismatch"))
	case errors.Is(err, licensemgr.ErrExpired):
		response.WriteError(c, response.ErrBadRequestI18n("error.license_expired"))
	case errors.Is(err, licensemgr.ErrInvalid):
		response.WriteError(c, response.ErrBadRequestI18n("error.license_invalid"))
	default:
		response.WriteError(c, response.ErrInternal(err.Error()))
	}
}
