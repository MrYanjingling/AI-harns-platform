CREATE TABLE IF NOT EXISTS `datasource` (
  `id` VARCHAR(64) NOT NULL COMMENT '数据源 ID（ULID 业务主键）',
  `name` VARCHAR(128) NOT NULL COMMENT '数据源名称',
  `type` VARCHAR(32) NOT NULL COMMENT '数据源类型: http/database/websocket/mqtt/redis/kafka/harnsGateway/harnsIot',
  `db_type` VARCHAR(32) NULL COMMENT '数据库子类型（type=database 时有效）: mysql/postgresql/oracle/sqlserver/tdengine/influxdb/clickhouse/dm/kingbase',
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '启停状态: 1=启用, 0=禁用',
  `config` JSON NOT NULL COMMENT '连接配置 JSON（含各协议参数与凭据）',
  `last_connect_status` TINYINT NOT NULL DEFAULT 0 COMMENT '最近连接状态: 0=未测试, 1=成功, 2=失败',
  `last_connect_error` VARCHAR(512) NULL COMMENT '最近连接失败原因',
  `last_connect_time` DATETIME NULL COMMENT '最近连接时间',
  `description` VARCHAR(512) NULL COMMENT '备注描述',
  `created_by` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '创建人 ID',
  `updated_by` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '最后修改人 ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_datasource_type` (`type`),
  KEY `idx_datasource_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='数据源管理表';

CREATE TABLE IF NOT EXISTS `dataset` (
  `id` VARCHAR(64) NOT NULL COMMENT '数据集 ID（ULID 业务主键）',
  `datasource_id` VARCHAR(64) NOT NULL COMMENT '关联 datasource.id',
  `name` VARCHAR(128) NOT NULL COMMENT '数据集名称',
  `type` VARCHAR(32) NOT NULL COMMENT '所属数据源类型: http/database/websocket/mqtt/redis/kafka/harnsGateway/harnsIot',
  `data_shape` VARCHAR(16) NOT NULL DEFAULT 'array' COMMENT '返回数据形态: object/array',
  `refresh_interval_ms` INT NOT NULL DEFAULT 0 COMMENT '轮询刷新频率（毫秒，0 表示不自动轮询；适用于 http/database/redis 等拉取型）',
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '启停状态: 1=启用, 0=禁用',
  `query_config` JSON NOT NULL COMMENT '查询/订阅配置 JSON（SQL/HTTP接口/Topic/Key/网关或IoT查询条件、提取路径与后处理脚本）',
  `description` VARCHAR(512) NULL COMMENT '备注描述',
  `created_by` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '创建人 ID',
  `updated_by` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '最后修改人 ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_dataset_datasource_id` (`datasource_id`),
  KEY `idx_dataset_type` (`type`),
  KEY `idx_dataset_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='数据集管理表';
