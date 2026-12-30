package dataset

import (
	"bufio"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strconv"
	"strings"
	"sync/atomic"
	"testing"

	"harns-platform/pkg/twin/datasource"
)

func TestExecuteHTTPDatasetAndInferSchema(t *testing.T) {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer secret-token" {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		if r.URL.Path != "/api/devices" || r.URL.Query().Get("zone") != "A1" {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{
			"code": 0,
			"data": {
				"list": [
					{"name": "1#冷机", "temp": 12.4, "running": true},
					{"name": "2#冷机", "temp": 13.1, "running": false}
				]
			}
		}`))
	}))
	defer ts.Close()

	dsCfg, _ := json.Marshal(datasource.HTTPConfig{
		BaseURL: ts.URL,
		Headers: map[string]string{"Authorization": "Bearer secret-token"},
	})
	ds := &datasource.Datasource{
		ID:     "ds-1",
		Type:   datasource.TypeHTTP,
		Config: dsCfg,
	}

	qCfg, _ := json.Marshal(HTTPQueryConfig{
		Method:       "GET",
		Path:         "/api/devices",
		QueryParams:  []KeyValue{{Key: "zone", Value: "{{zone}}"}},
		ResponsePath: "data.list",
	})

	res := ExecuteDataset(context.Background(), ds, qCfg, map[string]string{"zone": "A1"})
	if !res.OK {
		t.Fatalf("expected OK, got error: %s", res.Message)
	}
	if res.DataShape != DataShapeArray {
		t.Fatalf("expected dataShape=array, got %s", res.DataShape)
	}
	if res.RowCount != 2 {
		t.Fatalf("expected rowCount=2, got %d", res.RowCount)
	}
	if len(res.Fields) != 3 {
		t.Fatalf("expected 3 inferred fields, got %d: %+v", len(res.Fields), res.Fields)
	}
}

func TestHTTPDatasetDynamicTestDataAndBodyTypes(t *testing.T) {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ct := r.Header.Get("Content-Type")
		switch r.URL.Path {
		case "/urlencoded":
			if !strings.HasPrefix(ct, "application/x-www-form-urlencoded") {
				t.Errorf("unexpected content-type: %s", ct)
			}
			if err := r.ParseForm(); err != nil {
				w.WriteHeader(http.StatusBadRequest)
				return
			}
			_ = json.NewEncoder(w).Encode(map[string]any{
				"zone":    r.FormValue("zone"),
				"station": r.FormValue("station"),
				"skipped": r.FormValue("skipped"),
			})
		case "/multipart":
			if !strings.HasPrefix(ct, "multipart/form-data") {
				t.Errorf("unexpected content-type: %s", ct)
			}
			if err := r.ParseMultipartForm(1 << 20); err != nil {
				w.WriteHeader(http.StatusBadRequest)
				return
			}
			_ = json.NewEncoder(w).Encode(map[string]any{
				"device": r.FormValue("device"),
				"limit":  r.FormValue("limit"),
			})
		case "/nob":
			raw, _ := io.ReadAll(r.Body)
			_ = json.NewEncoder(w).Encode(map[string]any{
				"bodyLen": len(raw),
			})
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer ts.Close()

	dsCfg, _ := json.Marshal(datasource.HTTPConfig{BaseURL: ts.URL})
	ds := &datasource.Datasource{ID: "ds-http", Type: datasource.TypeHTTP, Config: dsCfg}

	// 1. x-www-form-urlencoded using dynamicTestData defaults + disabled row skipped
	q1, _ := json.Marshal(HTTPQueryConfig{
		Method:   "POST",
		Path:     "/urlencoded",
		BodyType: HTTPBodyTypeFormURLEncoded,
		FormBody: []KeyValue{
			{Key: "zone", Value: "{{zone}}"},
			{Key: "station", Value: "{{station}}"},
			{Key: "skipped", Value: "no", Disabled: true},
		},
		DynamicTestData: DynamicParams{"zone": "B2", "station": "S-01"},
	})
	res1 := ExecuteDataset(context.Background(), ds, q1, nil)
	if !res1.OK {
		t.Fatalf("urlencoded execute failed: %s", res1.Message)
	}
	m1, _ := res1.Data.(map[string]any)
	if m1["zone"] != "B2" || m1["station"] != "S-01" || m1["skipped"] != "" {
		t.Fatalf("unexpected urlencoded response: %+v", m1)
	}

	// Runtime params override dynamicTestData
	res1Override := ExecuteDataset(context.Background(), ds, q1, map[string]string{"zone": "C3"})
	if !res1Override.OK {
		t.Fatalf("urlencoded override failed: %s", res1Override.Message)
	}
	if res1Override.Data.(map[string]any)["zone"] != "C3" {
		t.Fatalf("expected runtime override zone=C3, got %+v", res1Override.Data)
	}

	// 2. form-data with dynamicTestData passed as a JSON-encoded string (CDP style)
	q2 := json.RawMessage(`{
		"method": "POST",
		"path": "/multipart",
		"bodyType": "form-data",
		"formBody": [
			{"key": "device", "value": "{{device}}"},
			{"key": "limit", "value": "{{limit}}"}
		],
		"dynamicTestData": "{\"device\":\"PLC-09\",\"limit\":50}"
	}`)
	exec := &HTTPExecutor{}
	normQ2, err := exec.ValidateQuery(q2)
	if err != nil {
		t.Fatalf("expected form-data query validation to pass, got: %v", err)
	}
	res2 := ExecuteDataset(context.Background(), ds, normQ2, nil)
	if !res2.OK {
		t.Fatalf("multipart execute failed: %s", res2.Message)
	}
	m2, _ := res2.Data.(map[string]any)
	if m2["device"] != "PLC-09" || m2["limit"] != "50" {
		t.Fatalf("unexpected multipart response: %+v", m2)
	}

	// 3. Invalid bodyType and invalid dynamicTestData rejected
	if _, err := exec.ValidateQuery(json.RawMessage(`{"bodyType":"xml"}`)); err == nil {
		t.Fatalf("expected invalid bodyType to fail validation")
	}
	if _, err := exec.ValidateQuery(json.RawMessage(`{"dynamicTestData":"[1,2,3]"}`)); err == nil {
		t.Fatalf("expected non-object dynamicTestData to fail validation")
	}
}

func TestValidateReadOnlySQL(t *testing.T) {
	okCases := []string{
		"SELECT * FROM devices LIMIT 10",
		"SELECT\n  id, name\nFROM devices",
		"  select id, name from users; ",
		"WITH cte AS (SELECT 1) SELECT * FROM cte",
		"SHOW TABLES",
		"DESCRIBE devices",
	}
	for _, s := range okCases {
		if err := ValidateReadOnlySQL(s); err != nil {
			t.Errorf("expected valid read-only SQL %q, got err: %v", s, err)
		}
	}

	badCases := []string{
		"",
		"DELETE FROM users",
		"UPDATE users SET status = 0",
		"SELECT * FROM users; DROP TABLE users",
		"SELECT * FROM users INTO OUTFILE '/tmp/a'",
	}
	for _, s := range badCases {
		if err := ValidateReadOnlySQL(s); err == nil {
			t.Errorf("expected invalid SQL %q to be rejected", s)
		}
	}
}

func TestBindDynamicSQLAndAllDatabaseDrivers(t *testing.T) {
	var rawCfg DatabaseQueryConfig
	err := json.Unmarshal([]byte(`{
		"mode": "sql",
		"sql": "SELECT id, name FROM devices WHERE zone = {{zone}} AND label = '{{label}}' AND temp >= {{minTemp}} AND active = {{active}} AND id IN ({{ids}}) LIMIT {{limit}}",
		"dynamicTestData": {"zone": "A1", "label": "O'Reilly\\Lab", "minTemp": 18.5, "active": true, "ids": [1, 2, 3], "limit": 25}
	}`), &rawCfg)
	if err != nil {
		t.Fatalf("unmarshal DatabaseQueryConfig failed: %v", err)
	}

	// MySQL escaping + boolean + array + limit
	typed := mergeTypedParams(rawCfg.DynamicTestData, map[string]string{"minTemp": "21.2", "limit": "10"})
	mysqlSQL, err := BindDynamicSQL(datasource.DBTypeMySQL, rawCfg.SQL, typed)
	if err != nil {
		t.Fatalf("BindDynamicSQL mysql failed: %v", err)
	}
	wantMySQL := `SELECT id, name FROM devices WHERE zone = 'A1' AND label = 'O''Reilly\\Lab' AND temp >= 21.2 AND active = TRUE AND id IN (1, 2, 3) LIMIT 10`
	if mysqlSQL != wantMySQL {
		t.Fatalf("unexpected MySQL bound SQL:\n got: %s\nwant: %s", mysqlSQL, wantMySQL)
	}
	if err := ValidateReadOnlySQL(mysqlSQL); err != nil {
		t.Fatalf("bound SQL failed read-only check: %v", err)
	}

	// SQL Server uses numeric boolean (1/0) and no backslash escape
	mssqlSQL, err := BindDynamicSQL(datasource.DBTypeSQLServer, "SELECT * FROM devices WHERE active = {{active}} AND name = '{{label}}'", typed)
	if err != nil {
		t.Fatalf("BindDynamicSQL sqlserver failed: %v", err)
	}
	if mssqlSQL != `SELECT * FROM devices WHERE active = 1 AND name = 'O''Reilly\Lab'` {
		t.Fatalf("unexpected SQLServer bound SQL: %s", mssqlSQL)
	}

	// Injection attempt inside dynamic string stays safely quoted
	injParams := map[string]any{"zone": "A1' OR 1=1; DROP TABLE devices --"}
	injSQL, err := BindDynamicSQL(datasource.DBTypePostgreSQL, "SELECT * FROM devices WHERE zone = {{zone}}", injParams)
	if err != nil {
		t.Fatalf("BindDynamicSQL injection escape failed: %v", err)
	}
	if injSQL != "SELECT * FROM devices WHERE zone = 'A1'' OR 1=1; DROP TABLE devices --'" {
		t.Fatalf("unexpected escaped SQL: %s", injSQL)
	}

	// Missing dynamic parameter returns error
	if _, err := BindDynamicSQL(datasource.DBTypeMySQL, "SELECT * FROM devices WHERE zone = {{missing}}", typed); err == nil {
		t.Fatalf("expected error for missing SQL dynamic param")
	}

	// Verify all 6 relational database/sql drivers open cleanly without unknown-driver errors
	baseDBCfg := datasource.DatabaseConfig{
		Address:  "127.0.0.1:3306",
		Database: "iot_db",
		Schema:   "public",
		Username: "readonly",
		Password: "secret",
	}
	for _, dt := range []string{
		datasource.DBTypeMySQL,
		datasource.DBTypePostgreSQL,
		datasource.DBTypeKingbase,
		datasource.DBTypeSQLServer,
		datasource.DBTypeOracle,
		datasource.DBTypeDM,
	} {
		db, err := datasource.OpenSQLDatabase(dt, baseDBCfg)
		if err != nil {
			t.Fatalf("OpenSQLDatabase(%s) failed: %v", dt, err)
		}
		_ = db.Close()
	}

	// Verify dialect-specific table mode SQL generation
	sqlMSSQL, err := buildDatabaseQuerySQL(datasource.DBTypeSQLServer, baseDBCfg, DatabaseQueryConfig{Mode: "table", Table: "devices"}, nil, 50)
	if err != nil || sqlMSSQL != "SELECT TOP (50) * FROM [public].[devices]" {
		t.Fatalf("unexpected SQLServer table SQL: %q, err=%v", sqlMSSQL, err)
	}
	sqlOracle, err := buildDatabaseQuerySQL(datasource.DBTypeOracle, baseDBCfg, DatabaseQueryConfig{Mode: "table", Table: "DEVICES"}, nil, 50)
	if err != nil || sqlOracle != "SELECT * FROM DEVICES WHERE ROWNUM <= 50" {
		t.Fatalf("unexpected Oracle table SQL: %q, err=%v", sqlOracle, err)
	}
	sqlPG, err := buildDatabaseQuerySQL(datasource.DBTypePostgreSQL, baseDBCfg, DatabaseQueryConfig{Mode: "table", Table: "devices"}, nil, 50)
	if err != nil || sqlPG != `SELECT * FROM "public"."devices" LIMIT 50` {
		t.Fatalf("unexpected PostgreSQL table SQL: %q, err=%v", sqlPG, err)
	}
}

func TestHTTPBasedDatabaseDriversClickHouseTDengineInfluxDB(t *testing.T) {
	// 1. ClickHouse HTTP driver
	chSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		if !strings.Contains(string(body), "WHERE zone = 'Z1'") {
			w.WriteHeader(http.StatusBadRequest)
			_, _ = w.Write([]byte("unexpected SQL: " + string(body)))
			return
		}
		_, _ = w.Write([]byte(`{"meta":[{"name":"device"},{"name":"kw"}],"data":[{"device":"M-1","kw":42.5}]}`))
	}))
	defer chSrv.Close()

	chHost, chPort := splitServerHostPort(t, chSrv.URL)
	chCfg, _ := json.Marshal(datasource.DatabaseConfig{Address: net.JoinHostPort(chHost, strconv.Itoa(chPort)), Database: "telemetry", Username: "default"})
	chDS := &datasource.Datasource{ID: "ch-1", Type: datasource.TypeDatabase, DBType: datasource.DBTypeClickHouse, Config: chCfg}
	chRes := ExecuteDataset(context.Background(), chDS, json.RawMessage(`{
		"mode": "sql",
		"sql": "SELECT device, kw FROM power WHERE zone = {{zone}}",
		"dynamicTestData": {"zone": "Z1"}
	}`), nil)
	if !chRes.OK || chRes.RowCount != 1 {
		t.Fatalf("ClickHouse execute failed: %+v", chRes)
	}

	// 2. TDengine REST driver (v3 column_meta)
	tdSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/rest/sql/plant" {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		_, _ = w.Write([]byte(`{"code":0,"column_meta":[["ts","TIMESTAMP",8],["temp","FLOAT",4]],"data":[["2026-12-14T12:00:00Z",25.6]],"rows":1}`))
	}))
	defer tdSrv.Close()

	tdHost, tdPort := splitServerHostPort(t, tdSrv.URL)
	tdCfg, _ := json.Marshal(datasource.DatabaseConfig{Address: net.JoinHostPort(tdHost, strconv.Itoa(tdPort)), Database: "plant", Username: "root", Password: "taosdata"})
	tdDS := &datasource.Datasource{ID: "td-1", Type: datasource.TypeDatabase, DBType: datasource.DBTypeTDengine, Config: tdCfg}
	tdRes := ExecuteDataset(context.Background(), tdDS, json.RawMessage(`{"mode":"table","table":"meters"}`), nil)
	if !tdRes.OK || tdRes.RowCount != 1 {
		t.Fatalf("TDengine execute failed: %+v", tdRes)
	}

	// 3. InfluxDB driver (v3 404 fallback to v1/v2 /query InfluxQL)
	influxSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/v3/query_sql" {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		if r.URL.Path == "/query" {
			_, _ = w.Write([]byte(`{"results":[{"statement_id":0,"series":[{"name":"env","columns":["time","humidity"],"values":[["2026-12-14T00:00:00Z",58.2]]}]}]}`))
			return
		}
		w.WriteHeader(http.StatusNotFound)
	}))
	defer influxSrv.Close()

	inHost, inPort := splitServerHostPort(t, influxSrv.URL)
	inCfg, _ := json.Marshal(datasource.DatabaseConfig{Address: net.JoinHostPort(inHost, strconv.Itoa(inPort)), Database: "metrics", Password: "my-token"})
	inDS := &datasource.Datasource{ID: "in-1", Type: datasource.TypeDatabase, DBType: datasource.DBTypeInfluxDB, Config: inCfg}
	inRes := ExecuteDataset(context.Background(), inDS, json.RawMessage(`{"mode":"table","table":"env"}`), nil)
	if !inRes.OK || inRes.RowCount != 1 {
		t.Fatalf("InfluxDB execute failed: %+v", inRes)
	}
}

func TestRedisBatchKeysAndDynamicParamType(t *testing.T) {
	addr, closeSrv := startMiniRESPServer(t, map[string]string{
		"dev:1:temp": "23.5",
		"dev:2:temp": "24.8",
	}, map[string]map[string]string{
		"plc:1": {"voltage": "380", "current": "12.4"},
		"plc:2": {"voltage": "381", "current": "11.9"},
	})
	defer closeSrv()

	host, portStr, _ := net.SplitHostPort(addr)
	port, _ := strconv.Atoi(portStr)
	dsCfg, _ := json.Marshal(datasource.RedisConfig{Mode: datasource.RedisModeSingle, Addresses: []string{net.JoinHostPort(host, strconv.Itoa(port))}})
	ds := &datasource.Datasource{ID: "rds-1", Type: datasource.TypeRedis, Config: dsCfg}

	// 1. Batch string keys (fixed mode)
	q1, _ := json.Marshal(RedisQueryConfig{
		DataType:  "string",
		ParamType: RedisParamTypeFixed,
		Keys:      StringList{"dev:1:temp", "dev:2:temp"},
	})
	res1 := ExecuteDataset(context.Background(), ds, q1, nil)
	if !res1.OK || res1.DataShape != DataShapeArray || res1.RowCount != 2 {
		t.Fatalf("expected 2 batch Redis string rows, got: %+v", res1)
	}

	// 2. Dynamic hash multi-key + multi-field query using dynamicTestData & runtime override
	exec := &RedisExecutor{}
	normQ2, err := exec.ValidateQuery(json.RawMessage(`{
		"dataType": "hash",
		"paramType": "dynamic",
		"keys": ["{{targetKeys}}"],
		"fields": ["{{targetFields}}"],
		"dynamicTestData": {
			"targetKeys": ["plc:1", "plc:2"],
			"targetFields": ["voltage", "current"]
		}
	}`))
	if err != nil {
		t.Fatalf("ValidateQuery dynamic redis hash failed: %v", err)
	}
	res2 := ExecuteDataset(context.Background(), ds, normQ2, nil)
	if !res2.OK || res2.RowCount != 4 {
		t.Fatalf("expected 4 hash key/field rows, got: %+v", res2)
	}

	// Runtime override narrows targetKeys to a single key
	res2Override := ExecuteDataset(context.Background(), ds, normQ2, map[string]string{
		"targetKeys": `["plc:2"]`,
	})
	if !res2Override.OK || res2Override.RowCount != 2 {
		t.Fatalf("expected 2 hash rows after runtime override, got: %+v", res2Override)
	}

	// 3. Validation errors for fixed without keys and invalid paramType
	if _, err := exec.ValidateQuery(json.RawMessage(`{"dataType":"string","paramType":"fixed"}`)); err == nil {
		t.Fatalf("expected missing key in fixed mode to fail validation")
	}
	if _, err := exec.ValidateQuery(json.RawMessage(`{"dataType":"string","paramType":"invalid","keys":["a"]}`)); err == nil {
		t.Fatalf("expected invalid paramType to fail validation")
	}
}

func TestExecuteSamplePayloadDataset(t *testing.T) {
	ds := &datasource.Datasource{
		ID:     "ds-iot",
		Type:   datasource.TypeHarnsIoT,
		Config: json.RawMessage(`{}`),
	}
	qCfg := json.RawMessage(`{
		"responsePath": "payload",
		"samplePayload": {"payload": {"cop": 5.2, "alarm": false, "device": "CH-01"}}
	}`)
	res := ExecuteDataset(context.Background(), ds, qCfg, nil)
	if !res.OK {
		t.Fatalf("expected OK, got: %s", res.Message)
	}
	if res.DataShape != DataShapeObject {
		t.Fatalf("expected dataShape=object, got %s", res.DataShape)
	}
	if len(res.Fields) != 3 {
		t.Fatalf("expected 3 fields, got %d", len(res.Fields))
	}
}

func TestRedisDatasetReusesPooledTCPConnection(t *testing.T) {
	datasource.CloseAllPools()
	defer datasource.CloseAllPools()

	var acceptedConns atomic.Int32
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("listen mini redis: %v", err)
	}
	defer func() { _ = ln.Close() }()

	kv := map[string]string{"metric:cpu": `{"usage":42.5}`}
	go func() {
		for {
			conn, err := ln.Accept()
			if err != nil {
				return
			}
			acceptedConns.Add(1)
			go handleMiniRESPConn(conn, kv, nil)
		}
	}()

	host, portStr, _ := net.SplitHostPort(ln.Addr().String())
	port, _ := strconv.Atoi(portStr)
	dsCfg, _ := json.Marshal(datasource.RedisConfig{Mode: datasource.RedisModeSingle, Addresses: []string{net.JoinHostPort(host, strconv.Itoa(port))}, DB: 0})
	ds := &datasource.Datasource{
		ID:     "ds-redis-pooled",
		Type:   datasource.TypeRedis,
		Config: dsCfg,
	}
	qCfg := json.RawMessage(`{"dataType":"string","paramType":"fixed","keys":["metric:cpu"]}`)

	for i := 0; i < 5; i++ {
		res := ExecuteDataset(context.Background(), ds, qCfg, nil)
		if !res.OK {
			t.Fatalf("iteration %d failed: %s", i, res.Message)
		}
	}
	if got := acceptedConns.Load(); got != 1 {
		t.Fatalf("expected 5 sequential Redis dataset queries to reuse 1 TCP connection, got %d", got)
	}

	// Evicting the datasource pool forces the next execution to establish a fresh connection.
	datasource.EvictDatasourcePool(ds.ID)
	res := ExecuteDataset(context.Background(), ds, qCfg, nil)
	if !res.OK {
		t.Fatalf("post-evict execution failed: %s", res.Message)
	}
	if got := acceptedConns.Load(); got != 2 {
		t.Fatalf("expected 2nd TCP connection after pool eviction, got %d", got)
	}
}

func TestMQTTAndKafkaDatasetExecutorsWithFallbackAndValidation(t *testing.T) {
	datasource.CloseAllPools()
	defer datasource.CloseAllPools()

	// 1. Validate MQTTQueryConfig & KafkaQueryConfig normalization.
	mqttExec, ok := GetExecutor(datasource.TypeMQTT)
	if !ok {
		t.Fatalf("expected MQTT executor registered")
	}
	if _, err := mqttExec.ValidateQuery(json.RawMessage(`{"topic":""}`)); err == nil {
		t.Fatalf("expected empty MQTT topic to fail validation")
	}

	kafkaExec, ok := GetExecutor(datasource.TypeKafka)
	if !ok {
		t.Fatalf("expected Kafka executor registered")
	}
	normKafka, err := kafkaExec.ValidateQuery(json.RawMessage(`{"topic":" telemetry.raw "}`))
	if err != nil {
		t.Fatalf("expected valid KafkaQueryConfig, got: %v", err)
	}
	var parsedKafka KafkaQueryConfig
	_ = json.Unmarshal(normKafka, &parsedKafka)
	if parsedKafka.Topic != "telemetry.raw" {
		t.Fatalf("unexpected normalized KafkaQueryConfig: %+v", parsedKafka)
	}

	// 2. Live MQTT dataset execution from cached multiplexed slot + responsePath extraction.
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("listen mini mqtt for dataset test: %v", err)
	}
	defer func() { _ = ln.Close() }()
	go func() {
		for {
			c, err := ln.Accept()
			if err != nil {
				return
			}
			go func(conn net.Conn) {
				defer func() { _ = conn.Close() }()
				for {
					var hdr [1]byte
					if _, err := io.ReadFull(conn, hdr[:]); err != nil {
						return
					}
					mult, rem := 1, 0
					for i := 0; i < 4; i++ {
						var lb [1]byte
						if _, err := io.ReadFull(conn, lb[:]); err != nil {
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
						if _, err := io.ReadFull(conn, body); err != nil {
							return
						}
					}
					switch hdr[0] >> 4 {
					case 1: // CONNECT -> CONNACK
						_, _ = conn.Write([]byte{0x20, 0x02, 0x00, 0x00})
					case 8: // SUBSCRIBE -> SUBACK + Retained JSON PUBLISH
						_, _ = conn.Write([]byte{0x90, 0x03, body[0], body[1], 0x00})
						topic := "plant/chiller/status"
						payload := `{"data":{"powerKw":128.5,"running":true}}`
						pktLen := 2 + len(topic) + len(payload)
						pkt := make([]byte, 0, 2+pktLen)
						pkt = append(pkt, 0x31, byte(pktLen), 0x00, byte(len(topic)))
						pkt = append(pkt, []byte(topic)...)
						pkt = append(pkt, []byte(payload)...)
						_, _ = conn.Write(pkt)
					case 10: // UNSUBSCRIBE -> UNSUBACK
						_, _ = conn.Write([]byte{0xB0, 0x02, body[0], body[1]})
					case 14:
						return
					}
				}
			}(c)
		}
	}()

	mqttDS := &datasource.Datasource{
		ID:     "ds-mqtt-exec-1",
		Type:   datasource.TypeMQTT,
		Status: datasource.StatusEnabled,
		Config: json.RawMessage(fmt.Sprintf(`{"brokerUrl":"tcp://%s"}`, ln.Addr().String())),
	}
	res := ExecuteDataset(context.Background(), mqttDS, json.RawMessage(`{
		"topic": "plant/+/status",
		"responsePath": "data"
	}`), nil)
	if !res.OK {
		t.Fatalf("expected live MQTT dataset execution to succeed, got: %s", res.Message)
	}
	if res.DataShape != DataShapeObject || len(res.Fields) != 2 {
		t.Fatalf("expected object with 2 inferred fields (powerKw, running), got shape=%s fields=%+v", res.DataShape, res.Fields)
	}
}

func splitServerHostPort(t *testing.T, rawURL string) (string, int) {
	t.Helper()
	u, err := url.Parse(rawURL)
	if err != nil {
		t.Fatalf("parse server url: %v", err)
	}
	h, pStr, err := net.SplitHostPort(u.Host)
	if err != nil {
		t.Fatalf("split host port: %v", err)
	}
	p, _ := strconv.Atoi(pStr)
	return h, p
}

// startMiniRESPServer starts a minimal in-process RESP2 TCP server supporting HELLO/PING/GET/MGET/HMGET/HGETALL.
func startMiniRESPServer(t *testing.T, kv map[string]string, hashes map[string]map[string]string) (string, func()) {
	t.Helper()
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("listen mini redis: %v", err)
	}
	go func() {
		for {
			conn, err := ln.Accept()
			if err != nil {
				return
			}
			go handleMiniRESPConn(conn, kv, hashes)
		}
	}()
	return ln.Addr().String(), func() { _ = ln.Close() }
}

func handleMiniRESPConn(conn net.Conn, kv map[string]string, hashes map[string]map[string]string) {
	defer func() { _ = conn.Close() }()
	rd := bufio.NewReader(conn)
	for {
		args, err := readRESPArray(rd)
		if err != nil || len(args) == 0 {
			return
		}
		cmd := strings.ToUpper(args[0])
		switch cmd {
		case "HELLO":
			_, _ = conn.Write([]byte("-ERR unknown command 'HELLO'\r\n"))
		case "CLIENT", "SELECT":
			_, _ = conn.Write([]byte("+OK\r\n"))
		case "PING":
			_, _ = conn.Write([]byte("+PONG\r\n"))
		case "GET":
			if v, ok := kv[args[1]]; ok {
				_, _ = fmt.Fprintf(conn, "$%d\r\n%s\r\n", len(v), v)
			} else {
				_, _ = conn.Write([]byte("$-1\r\n"))
			}
		case "MGET":
			keys := args[1:]
			_, _ = fmt.Fprintf(conn, "*%d\r\n", len(keys))
			for _, k := range keys {
				if v, ok := kv[k]; ok {
					_, _ = fmt.Fprintf(conn, "$%d\r\n%s\r\n", len(v), v)
				} else {
					_, _ = conn.Write([]byte("$-1\r\n"))
				}
			}
		case "HMGET":
			hk := args[1]
			fields := args[2:]
			h := hashes[hk]
			_, _ = fmt.Fprintf(conn, "*%d\r\n", len(fields))
			for _, f := range fields {
				if v, ok := h[f]; ok {
					_, _ = fmt.Fprintf(conn, "$%d\r\n%s\r\n", len(v), v)
				} else {
					_, _ = conn.Write([]byte("$-1\r\n"))
				}
			}
		case "HGETALL":
			h := hashes[args[1]]
			_, _ = fmt.Fprintf(conn, "*%d\r\n", len(h)*2)
			for f, v := range h {
				_, _ = fmt.Fprintf(conn, "$%d\r\n%s\r\n$%d\r\n%s\r\n", len(f), f, len(v), v)
			}
		default:
			_, _ = conn.Write([]byte("+OK\r\n"))
		}
	}
}

func readRESPArray(rd *bufio.Reader) ([]string, error) {
	line, err := rd.ReadString('\n')
	if err != nil {
		return nil, err
	}
	line = strings.TrimRight(line, "\r\n")
	if !strings.HasPrefix(line, "*") {
		return strings.Fields(line), nil
	}
	n, err := strconv.Atoi(line[1:])
	if err != nil {
		return nil, err
	}
	out := make([]string, 0, n)
	for i := 0; i < n; i++ {
		szLine, err := rd.ReadString('\n')
		if err != nil {
			return nil, err
		}
		szLine = strings.TrimRight(szLine, "\r\n")
		sz, err := strconv.Atoi(strings.TrimPrefix(szLine, "$"))
		if err != nil {
			return nil, err
		}
		buf := make([]byte, sz+2)
		if _, err := io.ReadFull(rd, buf); err != nil {
			return nil, err
		}
		out = append(out, string(buf[:sz]))
	}
	return out, nil
}
