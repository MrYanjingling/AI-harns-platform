package dataset

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"strings"
	"testing"
	"time"

	"harns-platform/pkg/twin/datasource"
)

func startMiniMQTTSyncBroker(t *testing.T, topic string, payloads []string) (string, func()) {
	t.Helper()
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("listen mini mqtt: %v", err)
	}
	go func() {
		for {
			conn, acceptErr := ln.Accept()
			if acceptErr != nil {
				return
			}
			go func(c net.Conn) {
				defer func() { _ = c.Close() }()
				for {
					var hdr [1]byte
					if _, err := io.ReadFull(c, hdr[:]); err != nil {
						return
					}
					mult, rem := 1, 0
					for i := 0; i < 4; i++ {
						var lb [1]byte
						if _, err := io.ReadFull(c, lb[:]); err != nil {
							return
						}
						rem += int(lb[0]&127) * mult
						if (lb[0] & 128) == 0 {
							break
						}
						mult *= 128
					}
					body := make([]byte, rem)
					if rem > 0 {
						if _, err := io.ReadFull(c, body); err != nil {
							return
						}
					}
					switch hdr[0] >> 4 {
					case 1: // CONNECT
						_, _ = c.Write([]byte{0x20, 0x02, 0x00, 0x00})
					case 8: // SUBSCRIBE
						_, _ = c.Write([]byte{0x90, 0x03, body[0], body[1], 0x00})
						for _, payload := range payloads {
							pktLen := 2 + len(topic) + len(payload)
							pkt := make([]byte, 0, 2+pktLen)
							pkt = append(pkt, 0x30, byte(pktLen), 0x00, byte(len(topic)))
							pkt = append(pkt, []byte(topic)...)
							pkt = append(pkt, []byte(payload)...)
							_, _ = c.Write(pkt)
						}
					case 10: // UNSUBSCRIBE
						_, _ = c.Write([]byte{0xB0, 0x02, body[0], body[1]})
					case 12: // PINGREQ
						_, _ = c.Write([]byte{0xD0, 0x00})
					case 14: // DISCONNECT
						return
					}
				}
			}(conn)
		}
	}()
	return ln.Addr().String(), func() { _ = ln.Close() }
}

func TestSyncMQTTDatasourceSchemasMergesFieldsFromWindow(t *testing.T) {
	oldWindow := mqttAutoSyncWindow
	mqttAutoSyncWindow = 400 * time.Millisecond
	defer func() { mqttAutoSyncWindow = oldWindow }()
	datasource.CloseAllPools()
	defer datasource.CloseAllPools()

	topic := "plant/property"
	first := `{"payload":[{"property":{"temperature":"25.6"}},{"property":{"pressure":"0.85"}}]}`
	payloads := []string{first, first, `{"payload":[{"property":{"running":true}}]}`}
	addr, stop := startMiniMQTTSyncBroker(t, topic, payloads)
	defer stop()

	ds := &datasource.Datasource{
		ID:     "ds-mqtt-auto-sync-test",
		Type:   datasource.TypeMQTT,
		Status: datasource.StatusEnabled,
		Config: json.RawMessage(fmt.Sprintf(`{"brokerUrl":"tcp://%s","autoSyncDataset":true}`, addr)),
	}
	store := newMemDatasetStore()
	ctx := context.Background()
	datasetID := "ds-auto-sync-1"
	if err := store.Create(ctx, &Dataset{
		ID:           datasetID,
		DatasourceID: ds.ID,
		Name:         "MQTT采集数据集",
		Type:         datasource.TypeMQTT,
		Purpose:      PurposeCollect,
		DataShape:    DataShapeArray,
		Status:       StatusEnabled,
		QueryConfig:  json.RawMessage(fmt.Sprintf(`{"topic":%q,"responsePath":"payload","transformScript":"return data.map((item) => item.property);"}`, topic)),
		FieldsSchema: []FieldSchema{
			{FieldKey: "oldField", FieldName: "旧字段", ValueType: "string"},
			{FieldKey: "temperature", FieldName: "温度", ValueType: "string", Unit: "℃"},
		},
	}); err != nil {
		t.Fatalf("seed dataset failed: %v", err)
	}

	svc := NewService(store, &staticDSReader{ds: ds})
	res, err := svc.SyncMQTTDatasourceSchemas(ctx, ds, "system")
	if err != nil {
		t.Fatalf("mqtt auto sync failed: %v", err)
	}
	if res.Synced != 1 || res.Updated != 1 {
		t.Fatalf("unexpected sync result: %+v", res)
	}
	got, err := store.GetByID(ctx, datasetID)
	if err != nil {
		t.Fatalf("get dataset failed: %v", err)
	}
	fieldMap := make(map[string]FieldSchema)
	for _, f := range got.FieldsSchema {
		fieldMap[f.FieldKey] = f
	}
	for _, key := range []string{"oldField", "temperature", "pressure", "running"} {
		if _, ok := fieldMap[key]; !ok {
			t.Fatalf("expected field %q in %+v", key, got.FieldsSchema)
		}
	}
	if fieldMap["temperature"].FieldName != "温度" || fieldMap["temperature"].Unit != "℃" {
		t.Fatalf("expected existing field metadata preserved, got %+v", fieldMap["temperature"])
	}
	if fieldMap["running"].ValueType != "boolean" {
		t.Fatalf("expected running boolean, got %+v", fieldMap["running"])
	}
	if !strings.Contains(res.Message, "更新 1 个") {
		t.Fatalf("unexpected sync message: %s", res.Message)
	}
}
