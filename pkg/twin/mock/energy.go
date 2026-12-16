// Package mock provides non-authenticated demo endpoints for AI-harns-twin.
package mock

import (
	"math"
	"math/rand"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
)

const energyTimeLayout = "2006-01-02 15:04:05"

var energySystems = []string{"生产系统", "动力系统", "办公系统", "封测系统"}

// EnergyItem is one system's energy consumption for the requested range.
type EnergyItem struct {
	System string  `json:"system"`
	Energy float64 `json:"energy"`
}

type energyQuery struct {
	StartTime string `form:"startTime"`
	EndTime   string `form:"endTime"`
}

// InstallHandler registers the public mock endpoints on the API group.
func InstallHandler(group *gin.RouterGroup) {
	group.GET("/mock/energy", energyHandler)
	group.GET("/mock/demo", demoHandler)
}

func energyHandler(c *gin.Context) {
	start, end, err := parseEnergyRange(c)
	if err != nil {
		response.WriteError(c, err)
		return
	}

	items := make([]EnergyItem, 0, len(energySystems))
	for _, system := range energySystems {
		energy := 100 + rand.Float64()*9900
		energy = math.Round(energy*100) / 100
		items = append(items, EnergyItem{System: system, Energy: energy})
	}

	response.WriteOK(c, gin.H{
		"startTime": start.Format(energyTimeLayout),
		"endTime":   end.Format(energyTimeLayout),
		"systems":   items,
	})
}

func parseEnergyRange(c *gin.Context) (time.Time, time.Time, error) {
	var q energyQuery
	if err := c.ShouldBindQuery(&q); err != nil {
		return time.Time{}, time.Time{}, response.ErrBadRequest("startTime、endTime 参数格式不正确")
	}
	startRaw := strings.TrimSpace(q.StartTime)
	endRaw := strings.TrimSpace(q.EndTime)
	if startRaw == "" || endRaw == "" {
		return time.Time{}, time.Time{}, response.ErrBadRequest("startTime 和 endTime 不能为空")
	}
	start, err := time.ParseInLocation(energyTimeLayout, startRaw, time.Local)
	if err != nil {
		return time.Time{}, time.Time{}, response.ErrBadRequest("startTime 格式应为 YYYY-MM-DD HH:mm:ss")
	}
	end, err := time.ParseInLocation(energyTimeLayout, endRaw, time.Local)
	if err != nil {
		return time.Time{}, time.Time{}, response.ErrBadRequest("endTime 格式应为 YYYY-MM-DD HH:mm:ss")
	}
	if end.Before(start) {
		return time.Time{}, time.Time{}, response.ErrBadRequest("endTime 不能早于 startTime")
	}
	return start, end, nil
}
