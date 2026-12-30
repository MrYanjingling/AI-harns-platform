package publish

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/bundle"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twin/publishnode"
	"harns-platform/pkg/twin/rttoken"
	"harns-platform/pkg/twin/sqlcompat"
	"harns-platform/pkg/twin/validation"
)

const (
	TaskStatusPending  = "pending"
	TaskStatusRunning  = "running"
	TaskStatusSuccess  = "success"
	TaskStatusFailed   = "failed"
	TaskStatusCanceled = "canceled"
)

const publishTaskWorkerCount = 2

type PublishTask struct {
	ID             string         `json:"id"`
	SceneID        string         `json:"sceneId"`
	SceneName      string         `json:"sceneName"`
	NodeID         string         `json:"nodeId"`
	NodeName       string         `json:"nodeName"`
	Endpoint       string         `json:"endpoint"`
	RelateSceneID  string         `json:"relateSceneId"`
	Options        map[string]any `json:"options"`
	ReleaseVersion string         `json:"releaseVersion"`
	Status         string         `json:"status"`
	ErrorMessage   string         `json:"errorMessage,omitempty"`
	PackageID      string         `json:"packageId,omitempty"`
	Operator       string         `json:"operator"`
	CreatedTime    time.Time      `json:"createdTime"`
	StartedTime    *time.Time     `json:"startedTime,omitempty"`
	FinishedTime   *time.Time     `json:"finishedTime,omitempty"`
	DurationMs     int64          `json:"durationMs"`
}

type PublishTaskListQuery struct {
	apis.PageQuery
	SceneID string `form:"sceneId"`
	NodeID  string `form:"nodeId"`
	Status  string `form:"status"`
	Keyword string `form:"keyword"`
}

type BatchPublishTaskRequest struct {
	SceneIDs []string `json:"sceneIds"`
	PushRequest
}

const taskColumns = "`id`, `scene_id`, `scene_name`, `node_id`, `node_name`, `endpoint`, `relate_scene_id`, `options`, `release_version`, `status`, `error_message`, `package_id`, `operator`, `created_time`, `started_time`, `finished_time`, `duration_ms`"

func scanTask(scanner interface{ Scan(dest ...any) error }) (*PublishTask, error) {
	var (
		task                           PublishTask
		optionsRaw                     []byte
		createdRaw, startedRaw, finRaw any
	)
	if err := scanner.Scan(
		&task.ID, &task.SceneID, &task.SceneName, &task.NodeID, &task.NodeName, &task.Endpoint,
		&task.RelateSceneID, &optionsRaw, &task.ReleaseVersion, &task.Status, &task.ErrorMessage, &task.PackageID,
		&task.Operator, &createdRaw, &startedRaw, &finRaw, &task.DurationMs,
	); err != nil {
		return nil, err
	}
	task.Options = map[string]any{}
	if len(optionsRaw) > 0 {
		_ = json.Unmarshal(optionsRaw, &task.Options)
	}
	if t, err := sqlcompat.ParseTime(createdRaw); err == nil {
		task.CreatedTime = t
	}
	if t, err := sqlcompat.ParseNullTime(startedRaw); err == nil {
		task.StartedTime = t
	}
	if t, err := sqlcompat.ParseNullTime(finRaw); err == nil {
		task.FinishedTime = t
	}
	return &task, nil
}

func (s *Service) insertTask(ctx context.Context, task *PublishTask) error {
	if task.Options == nil {
		task.Options = map[string]any{}
	}
	optionsRaw, _ := json.Marshal(task.Options)
	_, err := s.taskDB.ExecContext(ctx,
		"INSERT INTO `scene_publish_task` ("+taskColumns+") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
		task.ID, task.SceneID, task.SceneName, task.NodeID, task.NodeName, task.Endpoint,
		task.RelateSceneID, optionsRaw, task.ReleaseVersion, task.Status, task.ErrorMessage, task.PackageID,
		task.Operator, task.CreatedTime, task.StartedTime, task.FinishedTime, task.DurationMs,
	)
	if err != nil {
		return response.ErrInternal("创建发布任务失败")
	}
	return nil
}

func (s *Service) updateTask(ctx context.Context, task *PublishTask) error {
	_, err := s.taskDB.ExecContext(ctx,
		"UPDATE `scene_publish_task` SET `status` = ?, `error_message` = ?, `package_id` = ?, `started_time` = ?, `finished_time` = ?, `duration_ms` = ? WHERE `id` = ?",
		task.Status, task.ErrorMessage, task.PackageID, task.StartedTime, task.FinishedTime, task.DurationMs, task.ID,
	)
	if err != nil {
		return response.ErrInternal("更新发布任务失败")
	}
	return nil
}

func (s *Service) wakeWorker() {
	if s.taskWake == nil {
		return
	}
	select {
	case s.taskWake <- struct{}{}:
	default:
	}
}

func optionBool(options map[string]any, key string, fallback bool) bool {
	if options == nil {
		return fallback
	}
	raw, ok := options[key]
	if !ok || raw == nil {
		return fallback
	}
	switch v := raw.(type) {
	case bool:
		return v
	case string:
		switch strings.ToLower(strings.TrimSpace(v)) {
		case "true", "1", "yes", "on":
			return true
		case "false", "0", "no", "off":
			return false
		}
	case float64:
		return v != 0
	case int:
		return v != 0
	case int64:
		return v != 0
	}
	return fallback
}

func mergeTaskOptions(base, override map[string]any) map[string]any {
	out := cloneTaskOptions(base)
	for k, v := range override {
		out[k] = v
	}
	return out
}

func cloneTaskOptions(src map[string]any) map[string]any {
	out := make(map[string]any, len(src))
	for k, v := range src {
		out[k] = v
	}
	return out
}

func normalizeReleaseVersion(raw string) string {
	v := strings.TrimSpace(raw)
	v = strings.TrimPrefix(v, "v")
	if v == "" {
		return "1.0.0"
	}
	return v
}

func nextPublishVersion(current string) string {
	v := normalizeReleaseVersion(current)
	parts := strings.Split(v, ".")
	if len(parts) != 3 {
		return "1.0.1"
	}
	var major, minor, patch int
	if _, err := fmt.Sscanf(parts[0], "%d", &major); err != nil {
		return "1.0.1"
	}
	if _, err := fmt.Sscanf(parts[1], "%d", &minor); err != nil {
		return "1.0.1"
	}
	if _, err := fmt.Sscanf(parts[2], "%d", &patch); err != nil {
		return "1.0.1"
	}
	patch++
	if patch >= 100 {
		patch = 0
		minor++
	}
	if minor >= 100 {
		minor = 0
		major++
	}
	return fmt.Sprintf("%d.%d.%d", major, minor, patch)
}

func (s *Service) resolveNextReleaseVersion(ctx context.Context, sceneID string) (string, error) {
	var latest string
	err := s.taskDB.QueryRowContext(ctx,
		"SELECT `release_version` FROM `scene_publish_task` WHERE `scene_id` = ? AND `relate_scene_id` = `scene_id` AND `release_version` <> '' ORDER BY `created_time` DESC, `id` DESC LIMIT 1",
		sceneID,
	).Scan(&latest)
	if err == nil {
		return nextPublishVersion(latest), nil
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return "", response.ErrInternal("查询场景发布版本失败")
	}
	if s.resolveSceneVersion != nil {
		if version, versionErr := s.resolveSceneVersion(ctx, sceneID); versionErr == nil && strings.TrimSpace(version) != "" {
			return normalizeReleaseVersion(version), nil
		}
	}
	return "1.0.0", nil
}

// EnqueueTasksForScene creates one pending task per scene + node pair.
func (s *Service) EnqueueTasksForScene(ctx context.Context, sceneID string, req PushRequest, operator string) ([]*PublishTask, error) {
	defer logging.Trace("publish.EnqueueTasksForScene", "sceneId", sceneID, "nodeCount", len(req.NodeIDs), "operator", operator)()
	if s.taskDB == nil {
		return nil, response.ErrBadRequest("发布任务服务未初始化")
	}
	sceneID = strings.TrimSpace(sceneID)
	if sceneID == "" {
		return nil, validation.New([]validation.FieldIssue{{Field: "sceneId", MsgID: "validate.publish_task_scene_required"}})
	}
	nodeIDs := make([]string, 0, len(req.NodeIDs))
	seen := make(map[string]struct{}, len(req.NodeIDs))
	for _, rawID := range req.NodeIDs {
		id := strings.TrimSpace(rawID)
		if id == "" {
			continue
		}
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		nodeIDs = append(nodeIDs, id)
	}
	if len(nodeIDs) == 0 {
		return nil, validation.New([]validation.FieldIssue{{Field: "nodeIds", MsgID: "validate.publish_task_nodes_required"}})
	}
	if s.nodes == nil {
		return nil, response.ErrBadRequest("发布节点服务未初始化")
	}
	sceneName := ""
	if s.resolveSceneName != nil {
		name, err := s.resolveSceneName(ctx, sceneID)
		if err != nil {
			return nil, err
		}
		sceneName = name
	}
	releaseVersion, err := s.resolveNextReleaseVersion(ctx, sceneID)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	tasks := make([]*PublishTask, 0, len(nodeIDs))
	for _, nodeID := range nodeIDs {
		node, err := s.nodes.GetByID(ctx, nodeID)
		if err != nil {
			return nil, err
		}
		task := &PublishTask{
			ID:             apis.NewID(),
			SceneID:        sceneID,
			SceneName:      sceneName,
			NodeID:         node.ID,
			NodeName:       node.Name,
			Endpoint:       node.Endpoint,
			RelateSceneID:  sceneID,
			Options:        mergeTaskOptions(req.Options, req.NodeOptions[nodeID]),
			ReleaseVersion: releaseVersion,
			Status:         TaskStatusPending,
			Operator:       operator,
			CreatedTime:    now,
		}
		if err := s.insertTask(ctx, task); err != nil {
			return nil, err
		}
		tasks = append(tasks, task)
	}
	s.wakeWorker()
	return tasks, nil
}

// EnqueueBatchTasks creates one task per scene + node pair across the batch.
func (s *Service) EnqueueBatchTasks(ctx context.Context, sceneIDs []string, req PushRequest, operator string) ([]*PublishTask, error) {
	seenScenes := make(map[string]struct{}, len(sceneIDs))
	seenPairs := make(map[string]struct{})
	tasks := make([]*PublishTask, 0, len(sceneIDs)*max(1, len(req.NodeIDs)))
	for _, rawID := range sceneIDs {
		id := strings.TrimSpace(rawID)
		if id == "" {
			continue
		}
		if _, ok := seenScenes[id]; ok {
			continue
		}
		seenScenes[id] = struct{}{}
		created, err := s.EnqueueTasksForScene(ctx, id, req, operator)
		if err != nil {
			return tasks, err
		}
		for _, task := range created {
			pair := task.SceneID + "|" + task.NodeID
			if _, ok := seenPairs[pair]; ok {
				continue
			}
			seenPairs[pair] = struct{}{}
			tasks = append(tasks, task)
		}
	}
	if len(tasks) == 0 {
		return nil, validation.New([]validation.FieldIssue{{Field: "sceneIds", MsgID: "validate.publish_task_scene_required"}})
	}
	return tasks, nil
}

func (s *Service) GetTask(ctx context.Context, id string) (*PublishTask, error) {
	id = strings.TrimSpace(id)
	if id == "" {
		return nil, validation.New([]validation.FieldIssue{{Field: "id", MsgID: "validate.publish_task_id_required"}})
	}
	if s.taskDB == nil {
		return nil, response.ErrBadRequest("发布任务服务未初始化")
	}
	row := s.taskDB.QueryRowContext(ctx, "SELECT "+taskColumns+" FROM `scene_publish_task` WHERE `id` = ?", id)
	task, err := scanTask(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrNotFound("发布任务不存在")
	}
	if err != nil {
		return nil, response.ErrInternal("查询发布任务失败")
	}
	return task, nil
}

func (s *Service) ListTasks(ctx context.Context, q PublishTaskListQuery) (*apis.PageResult[*PublishTask], error) {
	defer logging.Trace("publish.ListTasks", "sceneId", q.SceneID, "nodeId", q.NodeID, "status", q.Status, "keyword", q.Keyword, "page", q.Page, "pageSize", q.PageSize)()
	if s.taskDB == nil {
		return nil, response.ErrBadRequest("发布任务服务未初始化")
	}
	q.NormalizeOrAll()
	where := "WHERE 1=1"
	args := make([]any, 0, 6)
	if sceneID := strings.TrimSpace(q.SceneID); sceneID != "" {
		where += " AND `scene_id` = ?"
		args = append(args, sceneID)
	}
	if nodeID := strings.TrimSpace(q.NodeID); nodeID != "" {
		where += " AND `node_id` = ?"
		args = append(args, nodeID)
	}
	if status := strings.TrimSpace(q.Status); status != "" {
		where += " AND `status` = ?"
		args = append(args, status)
	}
	if keyword := strings.TrimSpace(q.Keyword); keyword != "" {
		like := "%" + keyword + "%"
		where += " AND (`scene_name` LIKE ? OR `node_name` LIKE ?)"
		args = append(args, like, like)
	}
	var total int64
	if err := s.taskDB.QueryRowContext(ctx, "SELECT COUNT(*) FROM `scene_publish_task` "+where, args...).Scan(&total); err != nil {
		return nil, response.ErrInternal("查询发布任务总数失败")
	}
	query := "SELECT " + taskColumns + " FROM `scene_publish_task` " + where + " ORDER BY `created_time` DESC, `id` DESC"
	if !q.IsAll() {
		query += " LIMIT ? OFFSET ?"
		args = append(args, q.Limit(), q.Offset())
	}
	rows, err := s.taskDB.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, response.ErrInternal("查询发布任务列表失败")
	}
	defer func() { _ = rows.Close() }()
	items := make([]*PublishTask, 0)
	for rows.Next() {
		task, scanErr := scanTask(rows)
		if scanErr != nil {
			return nil, response.ErrInternal("读取发布任务失败")
		}
		items = append(items, task)
	}
	return apis.NewPageResult(items, total, q.PageQuery), nil
}

func (s *Service) CancelTask(ctx context.Context, id string) (*PublishTask, error) {
	defer logging.Trace("publish.CancelTask", "id", id)()
	task, err := s.GetTask(ctx, id)
	if err != nil {
		return nil, err
	}
	if task.Status != TaskStatusPending {
		return nil, response.ErrBadRequest("仅待处理任务可以取消")
	}
	now := time.Now().UTC()
	task.Status = TaskStatusCanceled
	task.FinishedTime = &now
	if err := s.updateTask(ctx, task); err != nil {
		return nil, err
	}
	return task, nil
}

// StartWorker starts the in-process publish task workers.
func (s *Service) StartWorker(ctx context.Context) {
	if s.taskDB == nil {
		return
	}
	if s.taskWake == nil {
		s.taskWake = make(chan struct{}, 1)
	}
	workerCtx, cancel := context.WithCancel(ctx)
	s.workerCancel = cancel
	if err := s.recoverInterruptedTasks(workerCtx); err != nil {
		logging.WarnS("recover interrupted publish tasks failed", "err", err)
	}
	for i := 0; i < publishTaskWorkerCount; i++ {
		s.workerWG.Add(1)
		go s.workerLoop(workerCtx)
	}
}

// StopWorker stops publish task workers gracefully.
func (s *Service) StopWorker() {
	if s.workerCancel != nil {
		s.workerCancel()
		s.workerWG.Wait()
		s.workerCancel = nil
	}
}

func (s *Service) recoverInterruptedTasks(ctx context.Context) error {
	now := time.Now().UTC()
	_, err := s.taskDB.ExecContext(ctx,
		"UPDATE `scene_publish_task` SET `status` = ?, `error_message` = ?, `finished_time` = ? WHERE `status` = ?",
		TaskStatusFailed, "服务重启导致发布任务中断", now, TaskStatusRunning,
	)
	return err
}

func (s *Service) workerLoop(ctx context.Context) {
	defer s.workerWG.Done()
	ticker := time.NewTicker(time.Second)
	defer ticker.Stop()
	for {
		if ctx.Err() != nil {
			return
		}
		processed, err := s.processOnePendingTask(ctx)
		if err != nil && ctx.Err() == nil {
			logging.WarnS("process publish task failed", "err", err)
		}
		if processed {
			continue
		}
		select {
		case <-ctx.Done():
			return
		case <-s.taskWake:
		case <-ticker.C:
		}
	}
}

func (s *Service) processOnePendingTask(ctx context.Context) (bool, error) {
	var id string
	// Only main records (scene_id = relate_scene_id) execute package pushes.
	// Related-scene records are written directly after a main record succeeds.
	err := s.taskDB.QueryRowContext(ctx,
		"SELECT `id` FROM `scene_publish_task` WHERE `status` = ? AND `scene_id` = `relate_scene_id` ORDER BY `created_time` ASC, `id` ASC LIMIT 1",
		TaskStatusPending,
	).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	now := time.Now().UTC()
	res, err := s.taskDB.ExecContext(ctx,
		"UPDATE `scene_publish_task` SET `status` = ?, `started_time` = ? WHERE `id` = ? AND `status` = ?",
		TaskStatusRunning, now, id, TaskStatusPending,
	)
	if err != nil {
		return false, err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return true, nil
	}
	task, err := s.GetTask(ctx, id)
	if err != nil {
		return true, err
	}
	s.executeTask(ctx, task)
	return true, nil
}

func (s *Service) executeTask(parentCtx context.Context, task *PublishTask) {
	ctx, cancel := context.WithTimeout(parentCtx, 5*time.Minute)
	defer cancel()
	start := time.Now()
	if task.StartedTime == nil {
		t := start.UTC()
		task.StartedTime = &t
	}
	fail := func(err error) {
		task.Status = TaskStatusFailed
		task.ErrorMessage = err.Error()
		finished := time.Now().UTC()
		task.FinishedTime = &finished
		task.DurationMs = time.Since(start).Milliseconds()
		if updateErr := s.updateTask(context.Background(), task); updateErr != nil {
			logging.WarnS("update publish task failed", "taskId", task.ID, "err", updateErr)
		}
	}
	if s.nodes == nil {
		fail(response.ErrBadRequest("发布节点服务未初始化"))
		return
	}
	node, err := s.nodes.GetByID(ctx, task.NodeID)
	if err != nil {
		fail(err)
		return
	}
	if node.Status != publishnode.StatusEnabled {
		fail(response.ErrBadRequest("节点已禁用"))
		return
	}
	var relatedScenes []bundle.ManifestSceneEntry
	if s.scanner != nil {
		if preview, previewErr := s.scanner.Preview(ctx, task.SceneID); previewErr == nil && preview != nil {
			relatedScenes = preview.RelatedScenes
		}
	}
	zipBytes, _, err := s.BuildArchive(ctx, task.SceneID, task.ReleaseVersion, task.Options, task.Operator)
	if err != nil {
		fail(err)
		return
	}
	token, err := rttoken.Sign(node.RuntimeID, node.Secret)
	if err != nil {
		s.recordNodeConnect(ctx, node.ID, publishnode.ConnectStatusFailed)
		fail(response.ErrBadRequest("生成运行态 API 令牌失败: " + err.Error()))
		return
	}
	forceOverride := optionBool(task.Options, "forceOverrideDatasets", optionBool(task.Options, "forceOverrideDatasources", true))
	importResult, _, pushErr := s.postBundle(ctx, node.Endpoint, token, task.Operator, zipBytes, forceOverride)
	if pushErr != nil {
		s.recordNodeConnect(ctx, node.ID, publishnode.ConnectStatusFailed)
		fail(pushErr)
		return
	}
	s.recordNodeConnect(ctx, node.ID, publishnode.ConnectStatusOK)
	var meta struct {
		PackageID string `json:"packageId"`
	}
	_ = json.Unmarshal(importResult, &meta)
	task.Status = TaskStatusSuccess
	task.PackageID = meta.PackageID
	task.ErrorMessage = ""
	finished := time.Now().UTC()
	task.FinishedTime = &finished
	task.DurationMs = time.Since(start).Milliseconds()
	if err := s.updateTask(ctx, task); err != nil {
		logging.WarnS("update publish task failed", "taskId", task.ID, "err", err)
	}
	if s.markPublished != nil {
		if markErr := s.markPublished(ctx, task.SceneID, task.Operator); markErr != nil {
			logging.WarnS("mark scene publish status failed", "sceneId", task.SceneID, "err", markErr)
		}
	}
	if s.recordPublished != nil {
		if recordErr := s.recordPublished(ctx, task.SceneID, task.Operator, []PublishedNode{{NodeID: node.ID, NodeName: node.Name}}); recordErr != nil {
			logging.WarnS("record scene publish nodes failed", "sceneId", task.SceneID, "err", recordErr)
		}
	}
	if s.updateVersion != nil && strings.TrimSpace(task.ReleaseVersion) != "" {
		if versionErr := s.updateVersion(ctx, task.SceneID, task.ReleaseVersion); versionErr != nil {
			logging.WarnS("update scene version failed", "sceneId", task.SceneID, "version", task.ReleaseVersion, "err", versionErr)
		}
	}
	for _, related := range relatedScenes {
		if related.ID == "" || related.ID == task.SceneID {
			continue
		}
		relatedTask := &PublishTask{
			ID:             apis.NewID(),
			SceneID:        related.ID,
			SceneName:      related.Name,
			NodeID:         task.NodeID,
			NodeName:       task.NodeName,
			Endpoint:       task.Endpoint,
			RelateSceneID:  task.SceneID,
			Options:        cloneTaskOptions(task.Options),
			ReleaseVersion: task.ReleaseVersion,
			Status:         TaskStatusSuccess,
			PackageID:      meta.PackageID,
			Operator:       task.Operator,
			CreatedTime:    task.CreatedTime,
			StartedTime:    task.StartedTime,
			FinishedTime:   task.FinishedTime,
			DurationMs:     task.DurationMs,
		}
		if err := s.insertTask(ctx, relatedTask); err != nil {
			logging.WarnS("insert related scene publish task failed", "sceneId", related.ID, "err", err)
		}
		if s.markPublished != nil {
			if markErr := s.markPublished(ctx, related.ID, task.Operator); markErr != nil {
				logging.WarnS("mark related scene publish status failed", "sceneId", related.ID, "err", markErr)
			}
		}
		if s.recordPublished != nil {
			if recordErr := s.recordPublished(ctx, related.ID, task.Operator, []PublishedNode{{NodeID: node.ID, NodeName: node.Name}}); recordErr != nil {
				logging.WarnS("record related scene publish nodes failed", "sceneId", related.ID, "err", recordErr)
			}
		}
		if s.updateVersion != nil && strings.TrimSpace(task.ReleaseVersion) != "" {
			if versionErr := s.updateVersion(ctx, related.ID, task.ReleaseVersion); versionErr != nil {
				logging.WarnS("update related scene version failed", "sceneId", related.ID, "version", task.ReleaseVersion, "err", versionErr)
			}
		}
	}
	logging.InfoS("publish task finished",
		"taskId", task.ID,
		"sceneId", task.SceneID,
		"nodeId", task.NodeID,
		"status", task.Status,
		"durationMs", task.DurationMs,
	)
}
