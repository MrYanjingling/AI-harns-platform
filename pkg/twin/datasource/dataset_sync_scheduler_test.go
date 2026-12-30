package datasource

import (
	"context"
	"encoding/json"
	"testing"
	"time"
)

func TestDatasetSyncSchedulerSyncsEnabledAutoSyncHarnsDatasources(t *testing.T) {
	store := newMemStore()
	gatewayCfg, _ := json.Marshal(HarnsGatewayConfig{ServerURL: "http://gateway.local", GatewayID: "gw-1", Secret: "secret", AutoSyncDataset: true})
	gatewayOffCfg, _ := json.Marshal(HarnsGatewayConfig{ServerURL: "http://gateway-off.local", GatewayID: "gw-1", Secret: "secret", AutoSyncDataset: false})
	iotCfg, _ := json.Marshal(HarnsIoTConfig{ServerURL: "http://iot.local", ClientID: "client-1", ClientSecret: "secret", AutoSyncDataset: true})
	mqttCfg, _ := json.Marshal(MQTTConfig{BrokerURL: "tcp://mqtt.local:1883", AutoSyncDataset: true})
	mqttOffCfg, _ := json.Marshal(MQTTConfig{BrokerURL: "tcp://mqtt-off.local:1883", AutoSyncDataset: false})

	items := []*Datasource{
		{ID: "gw-on", Name: "网关自动同步", Type: TypeHarnsGateway, Status: StatusEnabled, LastConnectStatus: ConnectStatusOK, Config: gatewayCfg},
		{ID: "gw-off", Name: "网关手动同步", Type: TypeHarnsGateway, Status: StatusEnabled, LastConnectStatus: ConnectStatusOK, Config: gatewayOffCfg},
		{ID: "iot-on", Name: "IoT自动同步", Type: TypeHarnsIoT, Status: StatusEnabled, LastConnectStatus: ConnectStatusOK, Config: iotCfg},
		{ID: "gw-disabled", Name: "禁用网关", Type: TypeHarnsGateway, Status: StatusDisabled, LastConnectStatus: ConnectStatusOK, Config: gatewayCfg},
		{ID: "gw-offline", Name: "离线网关", Type: TypeHarnsGateway, Status: StatusEnabled, LastConnectStatus: ConnectStatusFailed, Config: gatewayCfg},
		{ID: "mqtt-on", Name: "MQTT自动同步", Type: TypeMQTT, Status: StatusEnabled, LastConnectStatus: ConnectStatusOK, Config: mqttCfg},
		{ID: "mqtt-off", Name: "MQTT手动同步", Type: TypeMQTT, Status: StatusEnabled, LastConnectStatus: ConnectStatusOK, Config: mqttOffCfg},
		{ID: "mqtt-offline", Name: "MQTT离线", Type: TypeMQTT, Status: StatusEnabled, LastConnectStatus: ConnectStatusUnknown, Config: mqttCfg},
	}
	for _, item := range items {
		if err := store.Create(context.Background(), item); err != nil {
			t.Fatalf("seed datasource %s failed: %v", item.ID, err)
		}
	}

	svc := NewService(store)
	var syncedIDs []string
	svc.SetDatasetSyncer(func(_ context.Context, ds *Datasource, operator string) (SyncResult, error) {
		if operator != "system" {
			t.Fatalf("expected scheduler operator system, got %q", operator)
		}
		syncedIDs = append(syncedIDs, ds.ID)
		return SyncResult{Synced: 1, Updated: 1, Message: "ok"}, nil
	})

	scheduler := NewDatasetSyncScheduler(svc, time.Minute)
	scheduler.RunOnce(context.Background())

	if len(syncedIDs) != 3 {
		t.Fatalf("expected 3 auto-sync datasources, got %v", syncedIDs)
	}
	seen := map[string]bool{}
	for _, id := range syncedIDs {
		seen[id] = true
	}
	if !seen["gw-on"] || !seen["iot-on"] || !seen["mqtt-on"] {
		t.Fatalf("expected gw-on, iot-on and mqtt-on to be synced, got %v", syncedIDs)
	}
}
