package publishnode

import (
	"context"
	"net/url"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twin/validation"
)

type Service struct {
	store Store
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

func (s *Service) List(ctx context.Context, q ListQuery) (*apis.PageResult[*Node], error) {
	defer logging.Trace("publishnode.List", "keyword", q.Keyword, "status", q.Status, "page", q.Page, "pageSize", q.PageSize)()
	q.NormalizeOrAll()
	items, total, err := s.store.List(ctx, q)
	if err != nil {
		return nil, err
	}
	return apis.NewPageResult(items, total, q.PageQuery), nil
}

func (s *Service) GetByID(ctx context.Context, id string) (*Node, error) {
	defer logging.Trace("publishnode.GetByID", "id", id)()
	if strings.TrimSpace(id) == "" {
		return nil, validation.New([]validation.FieldIssue{{Field: "id", MsgID: "publish_node.id_required"}})
	}
	item, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return item, nil
}

func normalizeEndpoint(raw string) (string, error) {
	endpoint := strings.TrimRight(strings.TrimSpace(raw), "/")
	if endpoint == "" {
		return "", nil
	}
	parsed, err := url.Parse(endpoint)
	if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") || parsed.Host == "" {
		return "", response.ErrBadRequest("endpoint 必须以 http:// 或 https:// 开头")
	}
	return endpoint, nil
}

func (s *Service) Create(ctx context.Context, req CreateRequest, operator string) (*Node, error) {
	defer logging.Trace("publishnode.Create", "name", req.Name, "endpoint", req.Endpoint, "operator", operator)()
	issues := make([]validation.FieldIssue, 0)
	name := strings.TrimSpace(req.Name)
	if name == "" {
		issues = append(issues, validation.FieldIssue{Field: "name", MsgID: "validate.publish_node_name_required"})
	}
	endpoint, epErr := normalizeEndpoint(req.Endpoint)
	if endpoint == "" {
		issues = append(issues, validation.FieldIssue{Field: "endpoint", MsgID: "validate.publish_node_endpoint_required"})
	} else if epErr != nil {
		issues = append(issues, validation.FieldIssue{Field: "endpoint", MsgID: "validate.publish_node_endpoint_invalid"})
	}
	runtimeID := strings.TrimSpace(req.RuntimeID)
	if runtimeID == "" {
		issues = append(issues, validation.FieldIssue{Field: "runtimeId", MsgID: "validate.publish_node_runtime_id_required"})
	}
	secret := strings.TrimSpace(req.Secret)
	if secret == "" {
		issues = append(issues, validation.FieldIssue{Field: "secret", MsgID: "validate.publish_node_secret_required"})
	}
	status := strings.TrimSpace(req.Status)
	if status == "" {
		status = StatusEnabled
	}
	if status != StatusEnabled && status != StatusDisabled {
		issues = append(issues, validation.FieldIssue{Field: "status", MsgID: "validate.publish_node_status_invalid"})
	}
	if err := validation.New(issues); err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	item := &Node{
		ID:                apis.NewID(),
		Name:              name,
		Endpoint:          endpoint,
		RuntimeID:         runtimeID,
		Secret:            secret,
		Status:            status,
		Remark:            strings.TrimSpace(req.Remark),
		LastConnectStatus: ConnectStatusFailed,
		CreatedUser:       operator,
		UpdatedUser:       operator,
		CreatedTime:       now,
		UpdatedTime:       now,
	}
	if err := s.store.Create(ctx, item); err != nil {
		return nil, err
	}
	// Probe immediately after creation so the node starts in a concrete connected/failed state.
	probeCtx, cancel := context.WithTimeout(ctx, defaultProbeTimeout)
	ok, _ := s.probeNode(probeCtx, nil, item)
	cancel()
	nowStatus := ConnectStatusFailed
	if ok {
		nowStatus = ConnectStatusOK
	}
	item.LastConnectStatus = nowStatus
	nowProbe := time.Now().UTC()
	item.LastConnectTime = &nowProbe
	if err := s.store.UpdateConnectStatus(ctx, item.ID, nowStatus, nowProbe); err != nil {
		logging.WarnS("publish node initial probe update status failed", "id", item.ID, "err", err)
	}
	return item, nil
}

func (s *Service) Update(ctx context.Context, id string, req UpdateRequest, operator string) (*Node, error) {
	defer logging.Trace("publishnode.Update", "id", id, "operator", operator)()
	item, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	issues := make([]validation.FieldIssue, 0)
	if req.Name != nil {
		name := strings.TrimSpace(*req.Name)
		if name == "" {
			issues = append(issues, validation.FieldIssue{Field: "name", MsgID: "validate.publish_node_name_required"})
		} else {
			item.Name = name
		}
	}
	if req.Endpoint != nil {
		endpoint, epErr := normalizeEndpoint(*req.Endpoint)
		if endpoint == "" {
			issues = append(issues, validation.FieldIssue{Field: "endpoint", MsgID: "validate.publish_node_endpoint_required"})
		} else if epErr != nil {
			issues = append(issues, validation.FieldIssue{Field: "endpoint", MsgID: "validate.publish_node_endpoint_invalid"})
		} else {
			item.Endpoint = endpoint
		}
	}
	if req.RuntimeID != nil {
		runtimeID := strings.TrimSpace(*req.RuntimeID)
		if runtimeID == "" {
			issues = append(issues, validation.FieldIssue{Field: "runtimeId", MsgID: "validate.publish_node_runtime_id_required"})
		} else {
			item.RuntimeID = runtimeID
		}
	}
	if req.Secret != nil {
		secret := strings.TrimSpace(*req.Secret)
		if secret != "" {
			item.Secret = secret
		}
	}
	if req.Status != nil {
		status := strings.TrimSpace(*req.Status)
		if status != StatusEnabled && status != StatusDisabled {
			issues = append(issues, validation.FieldIssue{Field: "status", MsgID: "validate.publish_node_status_invalid"})
		} else {
			item.Status = status
		}
	}
	if req.Remark != nil {
		item.Remark = strings.TrimSpace(*req.Remark)
	}
	if err := validation.New(issues); err != nil {
		return nil, err
	}
	item.UpdatedUser = operator
	item.UpdatedTime = time.Now().UTC()
	if err := s.store.Update(ctx, item); err != nil {
		return nil, err
	}
	return item, nil
}

func (s *Service) UpdateStatus(ctx context.Context, id, status, operator string) error {
	defer logging.Trace("publishnode.UpdateStatus", "id", id, "status", status, "operator", operator)()
	status = strings.TrimSpace(status)
	if status != StatusEnabled && status != StatusDisabled {
		return validation.New([]validation.FieldIssue{{Field: "status", MsgID: "validate.publish_node_status_invalid"}})
	}
	return s.store.UpdateStatus(ctx, id, status, operator, time.Now().UTC())
}

func (s *Service) UpdateConnectStatus(ctx context.Context, id string, status int, at time.Time) error {
	if status != ConnectStatusUnknown && status != ConnectStatusOK && status != ConnectStatusFailed {
		status = ConnectStatusFailed
	}
	if at.IsZero() {
		at = time.Now().UTC()
	}
	return s.store.UpdateConnectStatus(ctx, id, status, at)
}

func (s *Service) Delete(ctx context.Context, id string) error {
	defer logging.Trace("publishnode.Delete", "id", id)()
	if strings.TrimSpace(id) == "" {
		return validation.New([]validation.FieldIssue{{Field: "id", MsgID: "publish_node.id_required"}})
	}
	return s.store.Delete(ctx, id)
}
