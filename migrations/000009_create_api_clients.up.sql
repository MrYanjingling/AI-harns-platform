CREATE TABLE IF NOT EXISTS `api_clients` (
  `id`          CHAR(32)     NOT NULL COMMENT 'ULID',
  `version`     BIGINT       NOT NULL DEFAULT 0 COMMENT '乐观锁版本号',
  `name`        VARCHAR(128) NOT NULL COMMENT '客户端名称',
  `client_id`   VARCHAR(64)  COLLATE utf8mb4_bin NOT NULL COMMENT 'Client ID',
  `client_secret` TEXT       NOT NULL COMMENT '加密后的 Client Secret',
  `expires_at`  DATETIME     NULL COMMENT '凭证有效期',
  `status`      VARCHAR(16)  NOT NULL DEFAULT 'enabled' COMMENT '状态 enabled/disabled',
  `remark`      VARCHAR(255) NOT NULL DEFAULT '' COMMENT '备注',
  `created_user` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '创建人',
  `updated_user` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '更新人',
  `created_time` DATETIME    NOT NULL COMMENT '创建时间',
  `updated_time` DATETIME    NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_api_clients_client_id` (`client_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='API 开放客户端';
