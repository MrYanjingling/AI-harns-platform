package apiclient

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/apis/response"
	identityv1 "harns-platform/pkg/platform/identity/v1"
	"harns-platform/pkg/platform/principal"
)

const claimsContextKey = "apiclient.claims"

func (s *Service) AuthOrSession(session gin.HandlerFunc) gin.HandlerFunc {
	return func(c *gin.Context) {
		raw := c.GetHeader(HeaderName)
		if strings.TrimSpace(raw) == "" {
			if session != nil {
				session(c)
				return
			}
			response.WriteError(c, http.StatusUnauthorized, response.ErrUnauthorized())
			c.Abort()
			return
		}
		claims, client, err := s.VerifyToken(c.Request.Context(), raw)
		if err != nil {
			response.WriteError(c, http.StatusUnauthorized, response.ErrUnauthorized())
			c.Abort()
			return
		}
		c.Set(claimsContextKey, claims)
		user := &identityv1.UserVo{
			ID:       client.ClientID,
			UserName: client.ClientID,
			NickName: client.Name,
			Status:   client.Status,
		}
		c.Request = c.Request.WithContext(principal.With(c.Request.Context(), user))
		c.Next()
	}
}

func FromContext(c *gin.Context) *Claims {
	if c == nil {
		return nil
	}
	value, ok := c.Get(claimsContextKey)
	if !ok {
		return nil
	}
	claims, _ := value.(*Claims)
	return claims
}
