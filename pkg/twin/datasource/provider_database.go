package datasource

import (
	"context"
	"crypto/sha256"
	"crypto/tls"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"time"

	_ "gitee.com/chunanyong/dm"
	mysqldrv "github.com/go-sql-driver/mysql"
	"github.com/jackc/pgx/v5"
	pgxstdlib "github.com/jackc/pgx/v5/stdlib"
	mssql "github.com/microsoft/go-mssqldb"
	"github.com/microsoft/go-mssqldb/msdsn"
	go_ora "github.com/sijms/go-ora/v2"

	"harns-platform/pkg/twin/validation"
)

func init() {
	RegisterProvider(&DatabaseProvider{})
}

// DatabaseProvider handles validation, normalization, and connectivity checks for SQL/TSDB datasources.
type DatabaseProvider struct {
	BaseProvider
}

func (p *DatabaseProvider) Type() string { return TypeDatabase }

func (p *DatabaseProvider) ValidateAndNormalize(dbType string, rawConfig json.RawMessage) (string, json.RawMessage, error) {
	dt := strings.ToLower(strings.TrimSpace(dbType))
	if dt == "" {
		dt = DBTypeMySQL
	}

	var cfg DatabaseConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config", MsgID: "validate.datasource_config_invalid"},
		})
	}
	cfg.Address = strings.TrimSpace(cfg.Address)
	cfg.Database = strings.TrimSpace(cfg.Database)
	cfg.Username = strings.TrimSpace(cfg.Username)
	cfg.TLS = NormalizeTLSClientConfig(cfg.TLS)
	if cfg.MaxOpenConns <= 0 {
		cfg.MaxOpenConns = DefaultSQLMaxOpenConns
	}

	issues := make([]validation.FieldIssue, 0)
	issues = append(issues, ValidateTLSClientConfig(cfg.TLS)...)
	if !IsValidDBType(dt) {
		issues = append(issues, validation.FieldIssue{Field: "dbType", MsgID: "validate.datasource_db_type_invalid"})
	}
	if cfg.Address == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.address", MsgID: "validate.db_address_required"})
	} else if normalizedAddr, addrErr := NormalizeAddress(cfg.Address, defaultPortForDBType(dt)); addrErr != nil {
		issues = append(issues, validation.FieldIssue{Field: "config.address", MsgID: "validate.db_address_invalid"})
	} else {
		cfg.Address = normalizedAddr
	}
	if cfg.Database == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.database", MsgID: "validate.db_name_required"})
	}
	if dt == DBTypeMySQL && cfg.Username == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.username", MsgID: "validate.db_username_required"})
	}
	if dt == DBTypeDM && cfg.TLSEnabled() {
		issues = append(issues, validation.FieldIssue{Field: "config.tls", MsgID: "validate.datasource_tls_unsupported"})
	}
	if err := validation.New(issues); err != nil {
		return "", nil, err
	}
	normalized, _ := json.Marshal(cfg)
	return dt, normalized, nil
}

func (p *DatabaseProvider) TestConnection(ctx context.Context, dbType string, rawConfig json.RawMessage) TestResult {
	start := time.Now()
	dt := strings.ToLower(strings.TrimSpace(dbType))
	if dt == "" {
		dt = DBTypeMySQL
	}
	if !IsValidDBType(dt) {
		return failResult(start, start, fmt.Sprintf("不支持的数据库类型: %s", dt))
	}

	var cfg DatabaseConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return failResult(start, start, fmt.Sprintf("数据库配置解析失败: %v", err))
	}
	if strings.TrimSpace(cfg.Address) == "" {
		return failResult(start, start, "数据库 address 不能为空")
	}
	if strings.TrimSpace(cfg.Database) == "" {
		return failResult(start, start, "数据库 database 不能为空")
	}
	host, port, parseErr := ParseHostPort(cfg.Address, defaultPortForDBType(dt))
	if parseErr != nil {
		return failResult(start, start, fmt.Sprintf("数据库 address 无效: %v", parseErr))
	}

	if IsSQLDriverDBType(dt) {
		db, err := OpenSQLDatabase(dt, cfg)
		if err != nil {
			return failResult(start, start, err.Error())
		}
		defer func() { _ = db.Close() }()
		if err := db.PingContext(ctx); err != nil {
			return failResult(start, start, fmt.Sprintf("%s 连接测试失败: %v", dt, err))
		}
		return okResult(start, fmt.Sprintf("%s 连接成功", dt))
	}

	addr := net.JoinHostPort(host, strconv.Itoa(port))
	if err := dialTCP(ctx, addr); err != nil {
		return failResult(start, start, fmt.Sprintf("%s 网络探活失败 (%s): %v", dt, addr, err))
	}
	return okResult(start, fmt.Sprintf("%s 网络端口可达 (%s)", dt, addr))
}

func (p *DatabaseProvider) OnUpdated(_ context.Context, _, newDS *Datasource) error {
	if newDS != nil {
		EvictDatasourcePool(newDS.ID)
		if !IsSQLDriverDBType(newDS.DBType) {
			CloseIdleHTTPConnections()
		}
	}
	return nil
}

func (p *DatabaseProvider) OnStatusChanged(_ context.Context, ds *Datasource, status int) error {
	if ds != nil && status == StatusDisabled {
		EvictDatasourcePool(ds.ID)
		if !IsSQLDriverDBType(ds.DBType) {
			CloseIdleHTTPConnections()
		}
	}
	return nil
}

func (p *DatabaseProvider) OnDeleted(_ context.Context, ds *Datasource) error {
	if ds != nil {
		EvictDatasourcePool(ds.ID)
		if !IsSQLDriverDBType(ds.DBType) {
			CloseIdleHTTPConnections()
		}
	}
	return nil
}

// IsSQLDriverDBType reports whether dbType is backed by a standard database/sql driver.
func IsSQLDriverDBType(dbType string) bool {
	switch strings.ToLower(strings.TrimSpace(dbType)) {
	case DBTypeMySQL, DBTypePostgreSQL, DBTypeKingbase, DBTypeSQLServer, DBTypeOracle, DBTypeDM:
		return true
	default:
		return false
	}
}

// OpenSQLDatabase opens a database/sql connection pool for relational database sub-types.
func OpenSQLDatabase(dbType string, cfg DatabaseConfig) (*sql.DB, error) {
	dt := strings.ToLower(strings.TrimSpace(dbType))
	if dt == "" {
		dt = DBTypeMySQL
	}
	var (
		driverName string
		dsn        string
		err        error
	)
	switch dt {
	case DBTypeMySQL:
		driverName = "mysql"
		dsn, err = BuildMySQLDSN(cfg)
	case DBTypePostgreSQL, DBTypeKingbase:
		driverName = "pgx"
		dsn, err = BuildPostgresDSN(dt, cfg)
	case DBTypeSQLServer:
		driverName = "sqlserver"
		dsn, err = BuildSQLServerDSN(cfg)
	case DBTypeOracle:
		driverName = "oracle"
		dsn, err = BuildOracleDSN(cfg)
	case DBTypeDM:
		driverName = "dm"
		dsn, err = BuildDMDSN(cfg)
	default:
		return nil, fmt.Errorf("数据库类型 %s 不走标准 database/sql 驱动", dt)
	}
	if err != nil {
		return nil, err
	}
	var db *sql.DB
	var tlsCfg *tls.Config
	if cfg.TLSEnabled() {
		var tlsErr error
		tlsCfg, tlsErr = BuildTLSConfig(cfg.TLS)
		if tlsErr != nil {
			return nil, fmt.Errorf("%s TLS 配置无效: %w", dt, tlsErr)
		}
	}
	switch dt {
	case DBTypePostgreSQL, DBTypeKingbase:
		if tlsCfg != nil {
			connCfg, parseErr := pgx.ParseConfig(dsn)
			if parseErr != nil {
				return nil, fmt.Errorf("解析 %s 连接配置失败: %w", dt, parseErr)
			}
			connCfg.TLSConfig = tlsCfg
			connCfg.Fallbacks = nil
			db = pgxstdlib.OpenDB(*connCfg)
		} else {
			db, err = sql.Open(driverName, dsn)
		}
	case DBTypeSQLServer:
		if tlsCfg != nil {
			params, parseErr := msdsn.Parse(dsn)
			if parseErr != nil {
				return nil, fmt.Errorf("解析 SQL Server 连接配置失败: %w", parseErr)
			}
			params.Encryption = msdsn.EncryptionRequired
			params.TLSConfig = tlsCfg
			params.HostInCertificateProvided = strings.TrimSpace(cfg.TLS.ServerName) != ""
			db = sql.OpenDB(mssql.NewConnectorConfig(params))
		} else {
			db, err = sql.Open(driverName, dsn)
		}
	case DBTypeOracle:
		if tlsCfg != nil {
			connector, connErr := go_ora.NewDriver().OpenConnector(dsn)
			if connErr != nil {
				return nil, fmt.Errorf("创建 Oracle 连接器失败: %w", connErr)
			}
			if oracleConn, ok := connector.(*go_ora.OracleConnector); ok {
				oracleConn.WithTLSConfig(tlsCfg)
			}
			db = sql.OpenDB(connector)
		} else {
			db, err = sql.Open(driverName, dsn)
		}
	case DBTypeDM:
		if tlsCfg != nil {
			return nil, fmt.Errorf("达梦数据库暂不支持内联 TLS 证书配置")
		}
		db, err = sql.Open(driverName, dsn)
	default:
		db, err = sql.Open(driverName, dsn)
	}
	if err != nil {
		return nil, fmt.Errorf("打开 %s 连接失败: %w", dt, err)
	}
	if cfg.MaxOpenConns > 0 {
		db.SetMaxOpenConns(cfg.MaxOpenConns)
	}
	return db, nil
}

// DefaultPortForDBType returns the default port for a given database sub-type.
func DefaultPortForDBType(dbType string) int {
	return defaultPortForDBType(dbType)
}

// BuildPostgresDSN builds a pgx connection URI for PostgreSQL and KingbaseES.
func BuildPostgresDSN(dbType string, cfg DatabaseConfig) (string, error) {
	host, port, err := ParseHostPort(cfg.Address, defaultPortForDBType(dbType))
	if err != nil {
		return "", fmt.Errorf("数据库 address 无效: %v", err)
	}
	if strings.TrimSpace(cfg.Database) == "" {
		return "", fmt.Errorf("数据库 database 不能为空")
	}
	qv := url.Values{}
	qv.Set("connect_timeout", "5")
	qv.Set("sslmode", "disable")
	if schema := strings.TrimSpace(cfg.Schema); schema != "" {
		qv.Set("search_path", schema)
	}
	mergeRawQueryParams(qv, cfg.Params)

	u := &url.URL{
		Scheme:   "postgres",
		Host:     net.JoinHostPort(host, strconv.Itoa(port)),
		Path:     "/" + strings.TrimSpace(cfg.Database),
		RawQuery: qv.Encode(),
	}
	if strings.TrimSpace(cfg.Username) != "" {
		u.User = url.UserPassword(strings.TrimSpace(cfg.Username), cfg.Password)
	}
	return u.String(), nil
}

// BuildSQLServerDSN builds a go-mssqldb connection URI for Microsoft SQL Server.
func BuildSQLServerDSN(cfg DatabaseConfig) (string, error) {
	host, port, err := ParseHostPort(cfg.Address, defaultPortForDBType(DBTypeSQLServer))
	if err != nil {
		return "", fmt.Errorf("数据库 address 无效: %v", err)
	}
	if strings.TrimSpace(cfg.Database) == "" {
		return "", fmt.Errorf("数据库 database 不能为空")
	}
	qv := url.Values{}
	qv.Set("database", strings.TrimSpace(cfg.Database))
	qv.Set("connection timeout", "5")
	mergeRawQueryParams(qv, cfg.Params)

	u := &url.URL{
		Scheme:   "sqlserver",
		Host:     net.JoinHostPort(host, strconv.Itoa(port)),
		RawQuery: qv.Encode(),
	}
	if strings.TrimSpace(cfg.Username) != "" {
		u.User = url.UserPassword(strings.TrimSpace(cfg.Username), cfg.Password)
	}
	return u.String(), nil
}

// BuildOracleDSN builds a pure-Go go-ora connection URL for Oracle.
func BuildOracleDSN(cfg DatabaseConfig) (string, error) {
	host, port, err := ParseHostPort(cfg.Address, defaultPortForDBType(DBTypeOracle))
	if err != nil {
		return "", fmt.Errorf("数据库 address 无效: %v", err)
	}
	if strings.TrimSpace(cfg.Database) == "" {
		return "", fmt.Errorf("数据库 database(服务名/SID) 不能为空")
	}
	opts := map[string]string{
		"CONNECTION TIMEOUT": "5",
	}
	if cfg.TLSEnabled() {
		opts["SSL"] = "true"
		opts["SSL VERIFY"] = "true"
	}
	if p := strings.TrimSpace(cfg.Params); p != "" {
		if q, err := url.ParseQuery(p); err == nil {
			for k, vals := range q {
				if len(vals) > 0 {
					opts[k] = vals[0]
				}
			}
		}
	}
	return go_ora.BuildUrl(host, port, strings.TrimSpace(cfg.Database), strings.TrimSpace(cfg.Username), cfg.Password, opts), nil
}

// BuildDMDSN builds a pure-Go Dameng (DM8) connection URL.
func BuildDMDSN(cfg DatabaseConfig) (string, error) {
	host, port, err := ParseHostPort(cfg.Address, defaultPortForDBType(DBTypeDM))
	if err != nil {
		return "", fmt.Errorf("数据库 address 无效: %v", err)
	}
	qv := url.Values{}
	qv.Set("connectTimeout", "5000")
	schema := strings.TrimSpace(cfg.Schema)
	if schema == "" {
		schema = strings.TrimSpace(cfg.Database)
	}
	if schema != "" {
		qv.Set("schema", schema)
	}
	mergeRawQueryParams(qv, cfg.Params)

	u := &url.URL{
		Scheme:   "dm",
		Host:     net.JoinHostPort(host, strconv.Itoa(port)),
		RawQuery: qv.Encode(),
	}
	if strings.TrimSpace(cfg.Username) != "" {
		u.User = url.UserPassword(strings.TrimSpace(cfg.Username), cfg.Password)
	}
	return u.String(), nil
}

func mergeRawQueryParams(dst url.Values, rawParams string) {
	p := strings.TrimSpace(rawParams)
	if p == "" {
		return
	}
	if q, err := url.ParseQuery(p); err == nil {
		for k, vals := range q {
			if len(vals) > 0 {
				dst.Set(k, vals[0])
			}
		}
	}
}

// BuildMySQLDSN builds a go-sql-driver/mysql DSN from DatabaseConfig.
func BuildMySQLDSN(cfg DatabaseConfig) (string, error) {
	host, port, err := ParseHostPort(cfg.Address, defaultPortForDBType(DBTypeMySQL))
	if err != nil {
		return "", fmt.Errorf("数据库 address 无效: %v", err)
	}
	if strings.TrimSpace(cfg.Username) == "" {
		return "", fmt.Errorf("数据库 username 不能为空")
	}
	if strings.TrimSpace(cfg.Database) == "" {
		return "", fmt.Errorf("数据库 database 不能为空")
	}

	mc := mysqldrv.NewConfig()
	mc.User = cfg.Username
	mc.Passwd = cfg.Password
	mc.Net = "tcp"
	mc.Addr = net.JoinHostPort(host, strconv.Itoa(port))
	mc.DBName = cfg.Database
	mc.Timeout = 5 * time.Second
	mc.ReadTimeout = 10 * time.Second
	mc.WriteTimeout = 10 * time.Second
	mc.ParseTime = true
	mc.Params = map[string]string{"charset": "utf8mb4"}
	if cfg.TLSEnabled() {
		tlsCfg, tlsErr := BuildTLSConfig(cfg.TLS)
		if tlsErr != nil {
			return "", fmt.Errorf("MySQL TLS 配置无效: %w", tlsErr)
		}
		name, regErr := registerMySQLTLSConfig(tlsCfg, cfg.TLS)
		if regErr != nil {
			return "", regErr
		}
		mc.TLSConfig = name
	}

	if p := strings.TrimSpace(cfg.Params); p != "" {
		if q, err := url.ParseQuery(p); err == nil {
			for k, vals := range q {
				if len(vals) > 0 {
					mc.Params[k] = vals[0]
				}
			}
		}
	}
	return mc.FormatDSN(), nil
}

var (
	mysqlTLSMu       sync.Mutex
	mysqlTLSRegistry = map[string]bool{}
)

func registerMySQLTLSConfig(tlsCfg *tls.Config, cfg *TLSClientConfig) (string, error) {
	raw, _ := json.Marshal(cfg)
	sum := sha256.Sum256(raw)
	name := "twin-" + hex.EncodeToString(sum[:12])
	mysqlTLSMu.Lock()
	defer mysqlTLSMu.Unlock()
	if mysqlTLSRegistry[name] {
		return name, nil
	}
	if err := mysqldrv.RegisterTLSConfig(name, tlsCfg); err != nil {
		return "", fmt.Errorf("注册 MySQL TLS 配置失败: %w", err)
	}
	mysqlTLSRegistry[name] = true
	return name, nil
}

func defaultPortForDBType(dbType string) int {
	switch strings.ToLower(dbType) {
	case DBTypeMySQL:
		return 3306
	case DBTypePostgreSQL:
		return 5432
	case DBTypeOracle:
		return 1521
	case DBTypeSQLServer:
		return 1433
	case DBTypeTDengine:
		return 6030
	case DBTypeInfluxDB:
		return 8086
	case DBTypeClickHouse:
		return 8123
	case DBTypeDM:
		return 5236
	case DBTypeKingbase:
		return 54321
	default:
		return 3306
	}
}
