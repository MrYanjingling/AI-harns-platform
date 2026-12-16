package datasource

import (
	"bytes"
	"context"
	"encoding/binary"
	"encoding/json"
	"io"
	"net"
	"strconv"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/segmentio/kafka-go/protocol"
	"github.com/segmentio/kafka-go/protocol/apiversions"
	"github.com/segmentio/kafka-go/protocol/fetch"
	"github.com/segmentio/kafka-go/protocol/listoffsets"
	"github.com/segmentio/kafka-go/protocol/metadata"
	"github.com/segmentio/kafka-go/protocol/saslauthenticate"
	"github.com/segmentio/kafka-go/protocol/saslhandshake"
)

func TestMatchMQTTTopic(t *testing.T) {
	cases := []struct {
		filter string
		topic  string
		want   bool
	}{
		{"factory/line1/temp", "factory/line1/temp", true},
		{"factory/line1/temp", "factory/line2/temp", false},
		{"factory/+/temp", "factory/line1/temp", true},
		{"factory/+/temp", "factory/line1/sub/temp", false},
		{"factory/#", "factory/line1/temp", true},
		{"factory/#", "factory", true}, // per MQTT 3.1.1 §4.7.1.2, '#' includes the parent level
		{"factory/+", "factory", false},
		{"#", "factory/line1/temp", true},
		{"#", "$SYS/broker/uptime", false},
		{"+/broker/uptime", "$SYS/broker/uptime", false},
		{"$SYS/#", "$SYS/broker/uptime", true},
	}
	for _, tc := range cases {
		if got := MatchMQTTTopic(tc.filter, tc.topic); got != tc.want {
			t.Fatalf("MatchMQTTTopic(%q, %q) = %v, want %v", tc.filter, tc.topic, got, tc.want)
		}
	}
}

func TestMQTTTestConnectionIsolationAndMultiplexing(t *testing.T) {
	CloseAllPools()
	defer CloseAllPools()

	broker := startMiniMQTTBroker(t, "iot-user", "iot-pass")
	defer broker.Close()
	broker.SetRetained("factory/line1/temp", []byte(`{"temp":26.4,"unit":"C"}`))

	ctx := context.Background()
	provider := &MQTTProvider{}

	// 1. Bad password must be rejected by real MQTT CONNECT/CONNACK handshake.
	badCfg, _ := json.Marshal(MQTTConfig{
		BrokerURL: "tcp://" + broker.Addr(),
		ClientID:  "prod-twin-client-01",
		Username:  "iot-user",
		Password:  "wrong-pass",
	})
	badRes := provider.TestConnection(ctx, "", badCfg)
	if badRes.Connected {
		t.Fatalf("expected MQTT TestConnection to fail with wrong password")
	}

	// 2. Valid credentials pass real MQTT handshake.
	goodCfg, _ := json.Marshal(MQTTConfig{
		BrokerURL: "tcp://" + broker.Addr(),
		ClientID:  "prod-twin-client-01",
		Username:  "iot-user",
		Password:  "iot-pass",
	})
	_, normCfg, err := provider.ValidateAndNormalize("", goodCfg)
	if err != nil {
		t.Fatalf("ValidateAndNormalize failed: %v", err)
	}
	goodRes := provider.TestConnection(ctx, "", normCfg)
	if !goodRes.Connected {
		t.Fatalf("expected MQTT TestConnection to succeed, got: %s", goodRes.Message)
	}

	// 3. Single-connection multi-topic multiplexing across multiple subscriptions & datasets.
	ds := &Datasource{
		ID:     "ds-mqtt-mux-1",
		Type:   TypeMQTT,
		Status: StatusEnabled,
		Config: normCfg,
	}
	mux1, err := AcquireMQTTClient(ds)
	if err != nil {
		t.Fatalf("AcquireMQTTClient failed: %v", err)
	}
	mux2, err := AcquireMQTTClient(ds)
	if err != nil || mux1 != mux2 {
		t.Fatalf("expected identical *MultiplexedMQTTClient pointer per datasource")
	}

	subTemp, err := mux1.Subscribe(ctx, "factory/line1/temp", 0)
	if err != nil {
		t.Fatalf("Subscribe temp failed: %v", err)
	}
	defer subTemp.Close()

	subWildcard, err := mux1.Subscribe(ctx, "factory/+/hum", 0)
	if err != nil {
		t.Fatalf("Subscribe wildcard failed: %v", err)
	}
	defer subWildcard.Close()

	if err := mux1.PinDatasetTopic(ctx, "dset-all", "factory/#", 1); err != nil {
		t.Fatalf("PinDatasetTopic failed: %v", err)
	}

	// Verify only 1 active persistent connection exists on the broker despite 3 topic subscriptions!
	if active := broker.ActiveSessionCount(); active != 1 {
		t.Fatalf("expected exactly 1 multiplexed MQTT connection on broker, got %d", active)
	}

	// 4. Test-Connection Isolation: running TestConnection with the SAME configured ClientID ("prod-twin-client-01")
	// MUST use an isolated ephemeral probe ClientID and MUST NOT kick the active multiplexed session!
	for i := 0; i < 3; i++ {
		probeRes := provider.TestConnection(ctx, "", normCfg)
		if !probeRes.Connected {
			t.Fatalf("isolated probe %d failed: %s", i, probeRes.Message)
		}
	}
	if kicks := broker.ClientIDKickCount(); kicks != 0 {
		t.Fatalf("expected 0 ClientID kicks during TestConnection probes, got %d", kicks)
	}

	// Retained message on factory/line1/temp should have been delivered & cached.
	var gotTemp *MQTTMessage
	if subTemp.Latest() != nil {
		gotTemp = subTemp.Latest()
	} else {
		select {
		case m := <-subTemp.C:
			gotTemp = &m
		case <-time.After(2 * time.Second):
			t.Fatalf("timed out waiting for retained MQTT message")
		}
	}
	if !bytes.Contains(gotTemp.Payload, []byte(`26.4`)) {
		t.Fatalf("unexpected retained payload: %s", string(gotTemp.Payload))
	}

	// Live publish to factory/line2/hum must fan out to BOTH subWildcard ("factory/+/hum") and pinned "factory/#" cache!
	broker.Publish("factory/line2/hum", []byte(`{"humidity":61.5}`), false)
	select {
	case m := <-subWildcard.C:
		if m.Topic != "factory/line2/hum" || !bytes.Contains(m.Payload, []byte(`61.5`)) {
			t.Fatalf("unexpected wildcard message: topic=%s payload=%s", m.Topic, string(m.Payload))
		}
	case <-time.After(2 * time.Second):
		t.Fatalf("timed out waiting for live wildcard MQTT message")
	}

	if cachedAll := mux1.CachedLatest("factory/#"); cachedAll == nil || !bytes.Contains(cachedAll.Payload, []byte(`61.5`)) {
		t.Fatalf("expected pinned factory/# slot to cache latest message, got %+v", cachedAll)
	}

	// Unpinning & closing subscribers cleans up topics; EvictDatasourcePool closes the multiplexed client.
	UnpinMQTTDataset(ds.ID, "dset-all")
	subTemp.Close()
	subWildcard.Close()
	if mux1.ActiveTopicCount() != 0 {
		t.Fatalf("expected 0 active topics after unpin & close, got %d", mux1.ActiveTopicCount())
	}

	EvictDatasourcePool(ds.ID)
	mqttCnt, _ := DefaultPoolManager().HubStats()
	if mqttCnt != 0 {
		t.Fatalf("expected 0 cached MQTT clients after EvictDatasourcePool, got %d", mqttCnt)
	}
}

func TestKafkaProtocolAuthIsolationAndSampleFetch(t *testing.T) {
	CloseAllPools()
	defer CloseAllPools()

	kServer := startMiniKafkaBroker(t, "kafka-admin", "kafka-secret")
	defer kServer.Close()
	kServer.AppendRecord("iot-telemetry", `{"deviceId":"pump-07","pressure":1.85}`)
	kServer.AppendRecord("iot-telemetry", `{"deviceId":"pump-07","pressure":2.04}`)

	ctx := context.Background()
	provider := &KafkaProvider{}

	// 1. Wrong SASL password fails TestConnection.
	badCfg, _ := json.Marshal(KafkaConfig{
		Brokers:       []string{kServer.Addr()},
		SASLMechanism: KafkaSASLPlain,
		Username:      "kafka-admin",
		Password:      "wrong",
	})
	if res := provider.TestConnection(ctx, "", badCfg); res.Connected {
		t.Fatalf("expected Kafka TestConnection to fail on wrong SASL password")
	}

	// 2. Valid SASL PLAIN credentials pass real Metadata handshake.
	goodCfg, _ := json.Marshal(KafkaConfig{
		Brokers:  []string{kServer.Addr()},
		GroupID:  "prod-consumer-group",
		Username: "kafka-admin",
		Password: "kafka-secret",
	})
	_, normCfg, err := provider.ValidateAndNormalize("", goodCfg)
	if err != nil {
		t.Fatalf("Kafka ValidateAndNormalize failed: %v", err)
	}
	goodRes := provider.TestConnection(ctx, "", normCfg)
	if !goodRes.Connected {
		t.Fatalf("expected Kafka TestConnection to succeed, got: %s", goodRes.Message)
	}

	// 3. Multiplexed client reuse & isolated group-less latest-record fetch (reads offset 1 = newest message, 0 group joins!).
	ds := &Datasource{
		ID:     "ds-kafka-mux-1",
		Type:   TypeKafka,
		Status: StatusEnabled,
		Config: normCfg,
	}
	kc1, err := AcquireKafkaClient(ds)
	if err != nil {
		t.Fatalf("AcquireKafkaClient failed: %v", err)
	}
	kc2, err := AcquireKafkaClient(ds)
	if err != nil || kc1 != kc2 {
		t.Fatalf("expected identical *MultiplexedKafkaClient per datasource")
	}

	sample, err := FetchKafkaTopicSample(ctx, ds, "iot-telemetry", 500*time.Millisecond)
	if err != nil {
		t.Fatalf("FetchKafkaTopicSample failed: %v", err)
	}
	if sample == nil || sample.Offset != 1 || !bytes.Contains(sample.Payload, []byte(`2.04`)) {
		t.Fatalf("expected latest Kafka record at offset=1 with pressure=2.04, got %+v", sample)
	}
	if joins := kServer.GroupJoinCount(); joins != 0 {
		t.Fatalf("expected 0 Consumer Group joins/rebalances during dataset sample fetch, got %d", joins)
	}

	EvictDatasourcePool(ds.ID)
	_, kafkaCnt := DefaultPoolManager().HubStats()
	if kafkaCnt != 0 {
		t.Fatalf("expected 0 cached Kafka clients after EvictDatasourcePool, got %d", kafkaCnt)
	}
}

// ============================================================================
// Minimal In-Process MQTT v3.1.1 Test Broker
// ============================================================================

type miniMQTTBroker struct {
	ln           net.Listener
	expectedUser string
	expectedPass string

	mu            sync.Mutex
	closed        bool
	sessions      map[string]*miniMQTTSession
	retained      map[string][]byte
	clientIDKicks atomic.Int32
}

type miniMQTTSession struct {
	clientID string
	conn     net.Conn
	writeMu  sync.Mutex
	subs     map[string]byte
}

func startMiniMQTTBroker(t *testing.T, user, pass string) *miniMQTTBroker {
	t.Helper()
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("listen mini mqtt: %v", err)
	}
	b := &miniMQTTBroker{
		ln:           ln,
		expectedUser: user,
		expectedPass: pass,
		sessions:     make(map[string]*miniMQTTSession),
		retained:     make(map[string][]byte),
	}
	go b.acceptLoop()
	return b
}

func (b *miniMQTTBroker) Addr() string { return b.ln.Addr().String() }

func (b *miniMQTTBroker) ActiveSessionCount() int {
	b.mu.Lock()
	defer b.mu.Unlock()
	return len(b.sessions)
}

func (b *miniMQTTBroker) ClientIDKickCount() int32 {
	return b.clientIDKicks.Load()
}

func (b *miniMQTTBroker) SetRetained(topic string, payload []byte) {
	b.mu.Lock()
	b.retained[topic] = append([]byte(nil), payload...)
	b.mu.Unlock()
}

func (b *miniMQTTBroker) Publish(topic string, payload []byte, retain bool) {
	b.mu.Lock()
	if retain {
		b.retained[topic] = append([]byte(nil), payload...)
	}
	targets := make([]*miniMQTTSession, 0, len(b.sessions))
	for _, sess := range b.sessions {
		for filter := range sess.subs {
			if MatchMQTTTopic(filter, topic) {
				targets = append(targets, sess)
				break
			}
		}
	}
	b.mu.Unlock()

	pkt := encodeMQTTPublishQoS0(topic, payload, retain)
	for _, sess := range targets {
		sess.writePacket(pkt)
	}
}

func (b *miniMQTTBroker) Close() {
	b.mu.Lock()
	b.closed = true
	conns := make([]net.Conn, 0, len(b.sessions))
	for k, s := range b.sessions {
		conns = append(conns, s.conn)
		delete(b.sessions, k)
	}
	b.mu.Unlock()
	_ = b.ln.Close()
	for _, c := range conns {
		_ = c.Close()
	}
}

func (b *miniMQTTBroker) acceptLoop() {
	for {
		conn, err := b.ln.Accept()
		if err != nil {
			return
		}
		go b.handleConn(conn)
	}
}

func (s *miniMQTTSession) writePacket(pkt []byte) {
	s.writeMu.Lock()
	defer s.writeMu.Unlock()
	_, _ = s.conn.Write(pkt)
}

func (b *miniMQTTBroker) handleConn(conn net.Conn) {
	var sess *miniMQTTSession
	defer func() {
		_ = conn.Close()
		if sess != nil {
			b.mu.Lock()
			if cur, ok := b.sessions[sess.clientID]; ok && cur == sess {
				delete(b.sessions, sess.clientID)
			}
			b.mu.Unlock()
		}
	}()

	for {
		hdr, body, err := readMQTTPacket(conn)
		if err != nil {
			return
		}
		pktType := hdr >> 4
		switch pktType {
		case 1: // CONNECT
			clientID, user, pass, ok := parseMQTTConnect(body)
			if !ok {
				_, _ = conn.Write([]byte{0x20, 0x02, 0x00, 0x02})
				return
			}
			if b.expectedUser != "" && (user != b.expectedUser || pass != b.expectedPass) {
				_, _ = conn.Write([]byte{0x20, 0x02, 0x00, 0x05}) // Not authorized
				return
			}
			sess = &miniMQTTSession{
				clientID: clientID,
				conn:     conn,
				subs:     make(map[string]byte),
			}
			var kicked net.Conn
			b.mu.Lock()
			if prev, exists := b.sessions[clientID]; exists {
				kicked = prev.conn
				b.clientIDKicks.Add(1)
			}
			b.sessions[clientID] = sess
			b.mu.Unlock()
			if kicked != nil {
				_ = kicked.Close()
			}
			sess.writePacket([]byte{0x20, 0x02, 0x00, 0x00}) // CONNACK accepted

		case 8: // SUBSCRIBE
			if sess == nil || len(body) < 2 {
				return
			}
			pktIDHi, pktIDLo := body[0], body[1]
			pos := 2
			var granted []byte
			var newFilters []string
			for pos < len(body) {
				filter, next, ok := readMQTTString(body, pos)
				if !ok || next >= len(body) {
					break
				}
				qos := body[next] & 0x03
				pos = next + 1
				b.mu.Lock()
				sess.subs[filter] = qos
				b.mu.Unlock()
				granted = append(granted, 0x00) // grant QoS 0
				newFilters = append(newFilters, filter)
			}
			subackBody := append([]byte{pktIDHi, pktIDLo}, granted...)
			sess.writePacket(encodeMQTTPacket(0x90, subackBody))

			// Deliver any matching retained messages.
			b.mu.Lock()
			type retMsg struct {
				topic   string
				payload []byte
			}
			var toDeliver []retMsg
			for rTopic, rPay := range b.retained {
				for _, f := range newFilters {
					if MatchMQTTTopic(f, rTopic) {
						toDeliver = append(toDeliver, retMsg{topic: rTopic, payload: append([]byte(nil), rPay...)})
						break
					}
				}
			}
			b.mu.Unlock()
			for _, rm := range toDeliver {
				sess.writePacket(encodeMQTTPublishQoS0(rm.topic, rm.payload, true))
			}

		case 10: // UNSUBSCRIBE
			if sess == nil || len(body) < 2 {
				return
			}
			pktIDHi, pktIDLo := body[0], body[1]
			pos := 2
			for pos < len(body) {
				filter, next, ok := readMQTTString(body, pos)
				if !ok {
					break
				}
				pos = next
				b.mu.Lock()
				delete(sess.subs, filter)
				b.mu.Unlock()
			}
			sess.writePacket([]byte{0xB0, 0x02, pktIDHi, pktIDLo})

		case 12: // PINGREQ
			if sess != nil {
				sess.writePacket([]byte{0xD0, 0x00})
			}

		case 14: // DISCONNECT
			return
		}
	}
}

func readMQTTPacket(r io.Reader) (byte, []byte, error) {
	var hdr [1]byte
	if _, err := io.ReadFull(r, hdr[:]); err != nil {
		return 0, nil, err
	}
	multiplier := 1
	remLen := 0
	for i := 0; i < 4; i++ {
		var b [1]byte
		if _, err := io.ReadFull(r, b[:]); err != nil {
			return 0, nil, err
		}
		remLen += int(b[0]&127) * multiplier
		if (b[0] & 128) == 0 {
			break
		}
		multiplier *= 128
	}
	body := make([]byte, remLen)
	if remLen > 0 {
		if _, err := io.ReadFull(r, body); err != nil {
			return 0, nil, err
		}
	}
	return hdr[0], body, nil
}

func readMQTTString(buf []byte, offset int) (string, int, bool) {
	if offset+2 > len(buf) {
		return "", offset, false
	}
	n := int(binary.BigEndian.Uint16(buf[offset : offset+2]))
	offset += 2
	if offset+n > len(buf) {
		return "", offset, false
	}
	return string(buf[offset : offset+n]), offset + n, true
}

func parseMQTTConnect(body []byte) (clientID, user, pass string, ok bool) {
	_, pos, ok := readMQTTString(body, 0) // protocol name
	if !ok || pos+4 > len(body) {
		return "", "", "", false
	}
	flags := body[pos+1]
	pos += 4 // level (1) + flags (1) + keepalive (2)
	clientID, pos, ok = readMQTTString(body, pos)
	if !ok {
		return "", "", "", false
	}
	if (flags & 0x04) != 0 { // Will flag
		if _, pos, ok = readMQTTString(body, pos); !ok {
			return "", "", "", false
		}
		if _, pos, ok = readMQTTString(body, pos); !ok {
			return "", "", "", false
		}
	}
	if (flags & 0x80) != 0 { // Username flag
		if user, pos, ok = readMQTTString(body, pos); !ok {
			return "", "", "", false
		}
	}
	if (flags & 0x40) != 0 { // Password flag
		if pass, _, ok = readMQTTString(body, pos); !ok {
			return "", "", "", false
		}
	}
	return clientID, user, pass, true
}

func encodeMQTTPacket(header byte, body []byte) []byte {
	var out bytes.Buffer
	out.WriteByte(header)
	x := len(body)
	for {
		enc := byte(x % 128)
		x /= 128
		if x > 0 {
			enc |= 128
		}
		out.WriteByte(enc)
		if x == 0 {
			break
		}
	}
	out.Write(body)
	return out.Bytes()
}

func encodeMQTTPublishQoS0(topic string, payload []byte, retain bool) []byte {
	var body bytes.Buffer
	var tLen [2]byte
	binary.BigEndian.PutUint16(tLen[:], uint16(len(topic)))
	body.Write(tLen[:])
	body.WriteString(topic)
	body.Write(payload)
	hdr := byte(0x30)
	if retain {
		hdr |= 0x01
	}
	return encodeMQTTPacket(hdr, body.Bytes())
}

// ============================================================================
// Minimal In-Process Kafka Wire-Protocol Test Broker
// ============================================================================

type miniKafkaBroker struct {
	ln           net.Listener
	host         string
	port         int32
	expectedUser string
	expectedPass string

	mu         sync.Mutex
	topics     map[string][]string
	groupJoins atomic.Int32
}

func startMiniKafkaBroker(t *testing.T, user, pass string) *miniKafkaBroker {
	t.Helper()
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("listen mini kafka: %v", err)
	}
	h, pStr, _ := net.SplitHostPort(ln.Addr().String())
	p, _ := strconv.Atoi(pStr)
	b := &miniKafkaBroker{
		ln:           ln,
		host:         h,
		port:         int32(p),
		expectedUser: user,
		expectedPass: pass,
		topics:       make(map[string][]string),
	}
	go b.acceptLoop()
	return b
}

func (b *miniKafkaBroker) Addr() string          { return b.ln.Addr().String() }
func (b *miniKafkaBroker) GroupJoinCount() int32 { return b.groupJoins.Load() }
func (b *miniKafkaBroker) Close()                { _ = b.ln.Close() }

func (b *miniKafkaBroker) AppendRecord(topic, jsonPayload string) {
	b.mu.Lock()
	b.topics[topic] = append(b.topics[topic], jsonPayload)
	b.mu.Unlock()
}

func (b *miniKafkaBroker) acceptLoop() {
	for {
		conn, err := b.ln.Accept()
		if err != nil {
			return
		}
		go b.handleConn(conn)
	}
}

func (b *miniKafkaBroker) handleConn(conn net.Conn) {
	defer func() { _ = conn.Close() }()
	authenticated := b.expectedUser == ""
	awaitRawSASL := false

	for {
		if awaitRawSASL {
			awaitRawSASL = false
			var szBuf [4]byte
			if _, err := io.ReadFull(conn, szBuf[:]); err != nil {
				return
			}
			sz := binary.BigEndian.Uint32(szBuf[:])
			authBytes := make([]byte, sz)
			if _, err := io.ReadFull(conn, authBytes); err != nil {
				return
			}
			if !b.verifyPlainSASL(authBytes) {
				return
			}
			authenticated = true
			var zero [4]byte
			_, _ = conn.Write(zero[:])
			continue
		}

		apiVer, corrID, _, msg, err := protocol.ReadRequest(conn)
		if err != nil {
			return
		}

		switch req := msg.(type) {
		case *apiversions.Request:
			resp := &apiversions.Response{
				ErrorCode: 0,
				ApiKeys: []apiversions.ApiKeyResponse{
					{ApiKey: int16(protocol.Fetch), MinVersion: 0, MaxVersion: 11},
					{ApiKey: int16(protocol.ListOffsets), MinVersion: 1, MaxVersion: 5},
					{ApiKey: int16(protocol.Metadata), MinVersion: 0, MaxVersion: 6},
					{ApiKey: int16(protocol.SaslHandshake), MinVersion: 0, MaxVersion: 1},
					{ApiKey: int16(protocol.ApiVersions), MinVersion: 0, MaxVersion: 2},
					{ApiKey: int16(protocol.SaslAuthenticate), MinVersion: 0, MaxVersion: 1},
				},
			}
			_ = protocol.WriteResponse(conn, apiVer, corrID, resp)

		case *saslhandshake.Request:
			resp := &saslhandshake.Response{
				ErrorCode:  0,
				Mechanisms: []string{"PLAIN"},
			}
			_ = protocol.WriteResponse(conn, apiVer, corrID, resp)
			if apiVer == 0 {
				awaitRawSASL = true
			}

		case *saslauthenticate.Request:
			var errCode int16
			var errMsg string
			if b.verifyPlainSASL(req.AuthBytes) {
				authenticated = true
			} else {
				errCode = 58 // SASL_AUTHENTICATION_FAILED
				errMsg = "SASL authentication failed"
			}
			resp := &saslauthenticate.Response{
				ErrorCode:    errCode,
				ErrorMessage: errMsg,
			}
			_ = protocol.WriteResponse(conn, apiVer, corrID, resp)
			if errCode != 0 {
				return
			}

		case *metadata.Request:
			if !authenticated {
				return
			}
			b.mu.Lock()
			names := req.TopicNames
			if len(names) == 0 {
				for k := range b.topics {
					names = append(names, k)
				}
			}
			topicsResp := make([]metadata.ResponseTopic, 0, len(names))
			for _, name := range names {
				topicsResp = append(topicsResp, metadata.ResponseTopic{
					ErrorCode: 0,
					Name:      name,
					Partitions: []metadata.ResponsePartition{
						{
							ErrorCode:      0,
							PartitionIndex: 0,
							LeaderID:       1,
							ReplicaNodes:   []int32{1},
							IsrNodes:       []int32{1},
						},
					},
				})
			}
			b.mu.Unlock()
			resp := &metadata.Response{
				Brokers: []metadata.ResponseBroker{
					{NodeID: 1, Host: b.host, Port: b.port},
				},
				ControllerID: 1,
				Topics:       topicsResp,
			}
			_ = protocol.WriteResponse(conn, apiVer, corrID, resp)

		case *listoffsets.Request:
			if !authenticated {
				return
			}
			b.mu.Lock()
			respTopics := make([]listoffsets.ResponseTopic, 0, len(req.Topics))
			for _, rt := range req.Topics {
				recs := b.topics[rt.Topic]
				parts := make([]listoffsets.ResponsePartition, 0, len(rt.Partitions))
				for _, rp := range rt.Partitions {
					off := int64(0)
					if rp.Timestamp == -1 { // LastOffset
						off = int64(len(recs))
					} else if rp.Timestamp == -2 { // FirstOffset
						off = 0
					}
					parts = append(parts, listoffsets.ResponsePartition{
						Partition: rp.Partition,
						ErrorCode: 0,
						Timestamp: rp.Timestamp,
						Offset:    off,
					})
				}
				respTopics = append(respTopics, listoffsets.ResponseTopic{
					Topic:      rt.Topic,
					Partitions: parts,
				})
			}
			b.mu.Unlock()
			_ = protocol.WriteResponse(conn, apiVer, corrID, &listoffsets.Response{Topics: respTopics})

		case *fetch.Request:
			if !authenticated {
				return
			}
			b.mu.Lock()
			respTopics := make([]fetch.ResponseTopic, 0, len(req.Topics))
			for _, rt := range req.Topics {
				recs := b.topics[rt.Topic]
				parts := make([]fetch.ResponsePartition, 0, len(rt.Partitions))
				for _, rp := range rt.Partitions {
					var protoRecs []protocol.Record
					if rp.FetchOffset >= 0 && int(rp.FetchOffset) < len(recs) {
						for idx := 0; idx < len(recs); idx++ {
							protoRecs = append(protoRecs, protocol.Record{
								Offset: int64(idx),
								Time:   time.Now(),
								Value:  protocol.NewBytes([]byte(recs[idx])),
							})
						}
					}
					var rset protocol.RecordSet
					if len(protoRecs) > 0 {
						recVer := int8(1)
						if apiVer >= 4 {
							recVer = 2
						}
						rset = protocol.RecordSet{
							Version: recVer,
							Records: protocol.NewRecordReader(protoRecs...),
						}
					}
					parts = append(parts, fetch.ResponsePartition{
						Partition:        rp.Partition,
						ErrorCode:        0,
						HighWatermark:    int64(len(recs)),
						LastStableOffset: int64(len(recs)),
						RecordSet:        rset,
					})
				}
				respTopics = append(respTopics, fetch.ResponseTopic{
					Topic:      rt.Topic,
					Partitions: parts,
				})
			}
			b.mu.Unlock()
			_ = protocol.WriteResponse(conn, apiVer, corrID, &fetch.Response{Topics: respTopics})

		default:
			if msg.ApiKey() == protocol.JoinGroup || msg.ApiKey() == protocol.FindCoordinator {
				b.groupJoins.Add(1)
			}
			return
		}
	}
}

func (b *miniKafkaBroker) verifyPlainSASL(authBytes []byte) bool {
	if b.expectedUser == "" {
		return true
	}
	parts := bytes.Split(authBytes, []byte{0})
	if len(parts) < 3 {
		return false
	}
	return string(parts[1]) == b.expectedUser && string(parts[2]) == b.expectedPass
}
