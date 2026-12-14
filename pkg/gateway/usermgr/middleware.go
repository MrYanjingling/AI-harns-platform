package usermgr

import (
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/apis/response"
)

func (s *Service) RequireAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		token := bearerToken(c.GetHeader("Authorization"))
		if token == "" {
			response.WriteError(c, http.StatusBadRequest, response.ErrLoginExpired())
			c.Abort()
			return
		}
		session, err := s.Authenticate(token)
		if err != nil {
			response.WriteError(c, http.StatusBadRequest, err)
			c.Abort()
			return
		}
		c.Set(sessionContextKey, session)
		c.Next()
	}
}

func (s *Service) RequireAdmin() gin.HandlerFunc {
	return func(c *gin.Context) {
		session := currentSession(c)
		if session == nil {
			response.WriteError(c, http.StatusBadRequest, response.ErrLoginExpired())
			c.Abort()
			return
		}
		if !session.IsAdmin {
			response.WriteError(c, http.StatusBadRequest, response.ErrForbidden())
			c.Abort()
			return
		}
		c.Next()
	}
}

// CurrentSession returns the authenticated session from the request context.
func CurrentSession(c *gin.Context) *Session {
	return currentSession(c)
}

// SetSession injects a session into the gin context. It lets the API token
// layer present a synthetic identity to downstream handlers.
func SetSession(c *gin.Context, session *Session) {
	if c == nil || session == nil {
		return
	}
	c.Set(sessionContextKey, session)
}

// APISession builds the identity used for third-party API token calls. The
// caller is granted the admin user's permissions, keeping both auth paths
// unified under the same admin user.
func APISession(subject string) *Session {
	now := time.Now()
	return &Session{
		Token:             "api-token:" + subject,
		UserID:            subject,
		Username:          SuperuserName,
		IsAdmin:           true,
		CreatedAt:         now,
		ExpiresAt:         now,
		AbsoluteExpiresAt: now,
	}
}

func currentSession(c *gin.Context) *Session {
	if c == nil {
		return nil
	}
	value, ok := c.Get(sessionContextKey)
	if !ok {
		return nil
	}
	session, _ := value.(*Session)
	return session
}

func bearerToken(header string) string {
	header = strings.TrimSpace(header)
	const prefix = "Bearer "
	if len(header) <= len(prefix) || !strings.EqualFold(header[:len(prefix)], prefix) {
		return ""
	}
	return strings.TrimSpace(header[len(prefix):])
}
