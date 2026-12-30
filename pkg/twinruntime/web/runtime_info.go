package web

import (
	"fmt"
	"time"

	"github.com/gin-gonic/gin"
	gopsutilcpu "github.com/shirou/gopsutil/v3/cpu"
	gopsutildisk "github.com/shirou/gopsutil/v3/disk"
	gopsutilmem "github.com/shirou/gopsutil/v3/mem"

	"harns-platform/pkg/host"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twinruntime/store"
)

type RuntimeMetaVo struct {
	store.RuntimeMeta
	TotalUptime   string `json:"totalUptime"`
	CurrentUptime string `json:"currentUptime"`
}

type runtimeUsageInfo struct {
	Total       string `json:"Total"`
	Used        string `json:"Used"`
	UsedPercent string `json:"UsedPercent"`
}

type runtimeCPUResponse struct {
	Cpus map[string]string `json:"cpus,omitempty"`
}

type runtimeMemResponse struct {
	Mem *runtimeUsageInfo `json:"mem,omitempty"`
}

type runtimeDiskResponse struct {
	Disk map[string]*runtimeUsageInfo `json:"disk,omitempty"`
}

func formatRuntimeUptime(duration time.Duration) string {
	if duration < 0 {
		duration = 0
	}
	days := int64(duration / (24 * time.Hour))
	duration -= time.Duration(days) * 24 * time.Hour
	hours := int64(duration / time.Hour)
	duration -= time.Duration(hours) * time.Hour
	minutes := int64(duration / time.Minute)
	duration -= time.Duration(minutes) * time.Minute
	seconds := int64(duration / time.Second)
	return fmt.Sprintf("%dd%dh%dm%ds", days, hours, minutes, seconds)
}

func (s *Server) runtimeMetaView() *RuntimeMetaVo {
	if s.runtimeMeta == nil {
		return nil
	}
	now := time.Now().UTC()
	return &RuntimeMetaVo{
		RuntimeMeta:   *s.runtimeMeta,
		TotalUptime:   formatRuntimeUptime(now.Sub(s.runtimeMeta.InitTime)),
		CurrentUptime: formatRuntimeUptime(now.Sub(s.runtimeMeta.ModTime)),
	}
}

func (s *Server) runtimeMetaHandler(c *gin.Context) {
	vo := s.runtimeMetaView()
	if vo == nil {
		response.WriteError(c, response.ErrInternal("运行态元信息未初始化"))
		return
	}
	response.WriteOK(c, vo)
}

func (s *Server) runtimeCPUHandler(c *gin.Context) {
	values, err := gopsutilcpu.Percent(150*time.Millisecond, false)
	if err != nil || len(values) == 0 {
		response.WriteError(c, response.ErrInternal("获取 CPU 信息失败"))
		return
	}
	value := fmt.Sprintf("%0.0f%%", values[0])
	response.WriteOK(c, runtimeCPUResponse{Cpus: map[string]string{
		"1min": value, "5min": value, "15min": value,
	}})
}

func (s *Server) runtimeMemHandler(c *gin.Context) {
	v, err := gopsutilmem.VirtualMemory()
	if err != nil {
		response.WriteError(c, response.ErrInternal("获取内存信息失败"))
		return
	}
	response.WriteOK(c, runtimeMemResponse{Mem: &runtimeUsageInfo{
		Total:       formatRuntimeGB(v.Total),
		Used:        formatRuntimeGB(v.Used),
		UsedPercent: fmt.Sprintf("%0.0f%%", v.UsedPercent),
	}})
}

func formatRuntimeGB(bytes uint64) string {
	return fmt.Sprintf("%.1fGB", float64(bytes)/(1024*1024*1024))
}

func diskUsage(path string) (*runtimeUsageInfo, error) {
	usage, err := gopsutildisk.Usage(path)
	if err != nil {
		return nil, err
	}
	return &runtimeUsageInfo{
		Total:       formatRuntimeGB(usage.Total),
		Used:        formatRuntimeGB(usage.Used),
		UsedPercent: fmt.Sprintf("%0.0f%%", usage.UsedPercent),
	}, nil
}

func (s *Server) runtimeDiskHandler(c *gin.Context) {
	data := map[string]*runtimeUsageInfo{}
	osDisk := host.GetOSDisk()
	if info, err := diskUsage(osDisk); err == nil {
		data[osDisk] = info
	}
	if s.deps.DataDir != "" && s.deps.DataDir != osDisk {
		if info, err := diskUsage(s.deps.DataDir); err == nil {
			data[s.deps.DataDir] = info
		}
	}
	if len(data) == 0 {
		response.WriteError(c, response.ErrInternal("获取磁盘信息失败"))
		return
	}
	response.WriteOK(c, runtimeDiskResponse{Disk: data})
}
