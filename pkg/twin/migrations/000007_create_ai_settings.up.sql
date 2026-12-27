CREATE TABLE IF NOT EXISTS `ai_settings` (
  `id` CHAR(32) NOT NULL COMMENT '固定配置 ID',
  `version` BIGINT NOT NULL DEFAULT 1 COMMENT '乐观锁版本号',
  `assistant_enabled` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'AI 助手开关: 1=开启, 0=关闭',
  `vision_enabled` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '多模态开关: 1=开启, 0=关闭',
  `mcp_enabled` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'MCP 配置开关: 1=开启, 0=关闭',
  `name` VARCHAR(128) NOT NULL DEFAULT '' COMMENT '大模型配置名称',
  `remark` VARCHAR(512) NOT NULL DEFAULT '' COMMENT '备注',
  `model` VARCHAR(128) NOT NULL DEFAULT '' COMMENT '模型名称',
  `endpoint_url` VARCHAR(512) NOT NULL DEFAULT '' COMMENT '模型接口地址',
  `api_key_cipher` VARBINARY(1024) NULL COMMENT '加密后的 API Key',
  `mcp_token` VARCHAR(128) NOT NULL DEFAULT '' COMMENT 'MCP Token',
  `image_model` VARCHAR(128) NOT NULL DEFAULT '' COMMENT '图片模型名称',
  `image_endpoint_url` VARCHAR(512) NOT NULL DEFAULT '' COMMENT '图片模型请求地址',
  `image_api_key_cipher` VARBINARY(1024) NULL COMMENT '加密后的图片模型 API Key',
  `created_user` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '创建人',
  `updated_user` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '更新人',
  `created_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='AI 配置表';

INSERT IGNORE INTO `ai_settings` (`id`) VALUES ('00000000000000000000000000000001');
