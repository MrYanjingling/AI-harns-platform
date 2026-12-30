CREATE TABLE IF NOT EXISTS `publish_node` (
  `id`                    CHAR(32)      NOT NULL COMMENT 'ULID',
  `name`                  VARCHAR(128)  NOT NULL COMMENT '节点名称',
  `endpoint`              VARCHAR(255)  NOT NULL COMMENT 'Runtime 根地址，如 http://192.168.1.10:32410',
  `runtime_id`            VARCHAR(64)   NOT NULL COMMENT 'Runtime 唯一标识',
  `secret`                VARCHAR(512)  NOT NULL COMMENT 'Runtime 通信密钥',
  `status`                VARCHAR(16)   NOT NULL DEFAULT 'enabled' COMMENT '状态 enabled/disabled',
  `remark`                VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '备注',
  `last_connect_status`   TINYINT       NOT NULL DEFAULT 0 COMMENT '最近连接状态: 0=未知, 1=成功, 2=失败',
  `last_connect_time`     DATETIME      NULL COMMENT '最近连接时间',
  `created_user`          VARCHAR(64)   NOT NULL DEFAULT '' COMMENT '创建人',
  `updated_user`          VARCHAR(64)   NOT NULL DEFAULT '' COMMENT '更新人',
  `created_time`          DATETIME      NOT NULL COMMENT '创建时间',
  `updated_time`          DATETIME      NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_publish_node_name` (`name`),
  UNIQUE KEY `uk_publish_node_runtime_id` (`runtime_id`),
  KEY `idx_publish_node_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Twin Runtime 发布节点';
