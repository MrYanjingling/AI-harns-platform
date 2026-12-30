package response

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/i18n"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twin/validation"
)

const (
	SuccessCode    = 200
	SuccessMessage = "success"

	ErrCodeBadRequest         = 40000
	ErrCodeUnauthorized       = 40100
	ErrCodeLoginExpired       = 40101
	ErrCodeInvalidCredentials = 40102
	ErrCodeAccountLocked      = 40103
	ErrCodeAccountDisabled    = 40104
	ErrCodeForbidden          = 40300
	ErrCodeNotFound           = 40400
	ErrCodeMethodNotAllowed   = 40500
	ErrCodeConflict           = 40900
	ErrCodeVersionConflict    = 41200
	ErrCodeInternal           = 50000
)

// Result is the unified HTTP JSON envelope shared across all endpoints.
type Result struct {
	Code    int         `json:"code"`
	Message string      `json:"message,omitempty"`
	Data    interface{} `json:"data,omitempty"`
	Errors  []ErrorItem `json:"errors,omitempty"`
}

// ErrorItem describes a single structured API error.
type ErrorItem struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
	Field   string `json:"field,omitempty"`
}

// APIError carries an HTTP status code, business code, and user-facing message
// (or an i18n MsgID + Args resolved per request language).
type APIError struct {
	HTTPStatus int
	Code       int
	Message    string
	MsgID      string
	Args       []interface{}
	Field      string
}

func (e *APIError) Error() string {
	if e.MsgID != "" {
		return i18n.Translate(i18n.DefaultLang(), e.MsgID, e.Args...)
	}
	return e.Message
}

func NewError(httpStatus, code int, msg string) *APIError {
	return &APIError{HTTPStatus: httpStatus, Code: code, Message: msg}
}

// NewLocalizedError constructs an APIError whose message is resolved via i18n
// when written to the HTTP response.
func NewLocalizedError(httpStatus, code int, msgID string, args ...interface{}) *APIError {
	return &APIError{HTTPStatus: httpStatus, Code: code, MsgID: msgID, Args: args}
}

func ErrBadRequestI18n(msgID string, args ...interface{}) *APIError {
	return NewLocalizedError(http.StatusBadRequest, ErrCodeBadRequest, msgID, args...)
}

func ErrNotFoundI18n(msgID string, args ...interface{}) *APIError {
	return NewLocalizedError(http.StatusNotFound, ErrCodeNotFound, msgID, args...)
}

func ErrConflictI18n(msgID string, args ...interface{}) *APIError {
	return NewLocalizedError(http.StatusConflict, ErrCodeConflict, msgID, args...)
}

func ErrInternalI18n(msgID string, args ...interface{}) *APIError {
	return NewLocalizedError(http.StatusInternalServerError, ErrCodeInternal, msgID, args...)
}

// NewFieldItem creates a localized field-level ErrorItem.
func NewFieldItem(lang string, code int, field, msgID string, args ...interface{}) ErrorItem {
	return ErrorItem{
		Code:    code,
		Field:   field,
		Message: i18n.Translate(lang, msgID, args...),
	}
}

func ErrBadRequest(msg string) *APIError {
	return NewError(http.StatusBadRequest, ErrCodeBadRequest, msg)
}

func ErrUnauthorized(msg string) *APIError {
	if msg == "" {
		msg = "未登录或登录已过期"
	}
	return NewError(http.StatusUnauthorized, ErrCodeUnauthorized, msg)
}

func ErrLoginExpired() *APIError {
	return NewError(http.StatusUnauthorized, ErrCodeLoginExpired, "登录会话已过期，请重新登录")
}

func ErrInvalidCredentials() *APIError {
	return NewError(http.StatusUnauthorized, ErrCodeInvalidCredentials, "用户名或密码错误")
}

func ErrAccountLocked() *APIError {
	return NewError(http.StatusForbidden, ErrCodeAccountLocked, "账号因多次登录失败已被临时锁定")
}

func ErrAccountDisabled() *APIError {
	return NewError(http.StatusForbidden, ErrCodeAccountDisabled, "账号已被禁用")
}

func ErrForbiddenI18n(msgID string, args ...interface{}) *APIError {
	return NewLocalizedError(http.StatusForbidden, ErrCodeForbidden, msgID, args...)
}

func ErrForbidden(msg string) *APIError {
	if msg == "" {
		msg = "无权访问该资源"
	}
	return NewError(http.StatusForbidden, ErrCodeForbidden, msg)
}

func ErrNotFound(msg string) *APIError {
	if msg == "" {
		msg = "资源不存在"
	}
	return NewError(http.StatusNotFound, ErrCodeNotFound, msg)
}

func ErrMethodNotAllowed() *APIError {
	return NewError(http.StatusMethodNotAllowed, ErrCodeMethodNotAllowed, "不支持的请求方法")
}

func ErrConflict(msg string) *APIError {
	return NewError(http.StatusConflict, ErrCodeConflict, msg)
}

func ErrVersionConflict() *APIError {
	return NewError(http.StatusPreconditionFailed, ErrCodeVersionConflict, "数据已被他人修改，请刷新后重试")
}

func ErrInternal(msg string) *APIError {
	if msg == "" {
		msg = "服务内部错误"
	}
	return NewError(http.StatusInternalServerError, ErrCodeInternal, msg)
}

// WriteOK writes a standard 200 success envelope.
func WriteOK(c *gin.Context, data interface{}) {
	c.JSON(http.StatusOK, Result{
		Code:    SuccessCode,
		Message: SuccessMessage,
		Data:    data,
	})
}

// WriteFieldErrors writes localized field-level validation errors.
func WriteFieldErrors(c *gin.Context, status, code int, items []ErrorItem) {
	msg := ""
	if len(items) > 0 {
		msg = items[0].Message
	}
	res := Result{Code: code, Message: msg, Errors: items}
	logError(c, status, res)
	c.JSON(status, res)
}

// WriteError writes a structured, localized error envelope, inferring status from
// ValidationError or APIError when present.
func WriteError(c *gin.Context, err error) {
	lang := i18n.Lang(c)

	var valErr *validation.ValidationError
	if errors.As(err, &valErr) {
		items := make([]ErrorItem, 0, len(valErr.Issues))
		for _, issue := range valErr.Issues {
			items = append(items, NewFieldItem(lang, ErrCodeBadRequest, issue.Field, issue.MsgID, issue.Args...))
		}
		WriteFieldErrors(c, http.StatusBadRequest, ErrCodeBadRequest, items)
		return
	}

	var apiErr *APIError
	if errors.As(err, &apiErr) {
		msg := apiErr.Message
		if apiErr.MsgID != "" {
			msg = i18n.Translate(lang, apiErr.MsgID, apiErr.Args...)
		}
		res := Result{
			Code:    apiErr.Code,
			Message: msg,
			Errors:  []ErrorItem{{Code: apiErr.Code, Message: msg, Field: apiErr.Field}},
		}
		logError(c, apiErr.HTTPStatus, res)
		c.JSON(apiErr.HTTPStatus, res)
		return
	}

	res := Result{
		Code:    ErrCodeInternal,
		Message: err.Error(),
		Errors:  []ErrorItem{{Code: ErrCodeInternal, Message: err.Error()}},
	}
	logError(c, http.StatusInternalServerError, res)
	c.JSON(http.StatusInternalServerError, res)
}

func logError(c *gin.Context, status int, result Result) {
	if status < http.StatusBadRequest || c == nil || c.Request == nil {
		return
	}
	args := []interface{}{
		"method", c.Request.Method,
		"path", c.Request.URL.Path,
		"status", status,
		"code", result.Code,
		"message", result.Message,
	}
	if len(result.Errors) > 0 {
		args = append(args, "errors", result.Errors)
	}
	if status >= http.StatusInternalServerError {
		logging.Logger().Error("http error", args...)
		return
	}
	logging.Logger().Warn("http error", args...)
}
