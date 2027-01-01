CREATE TABLE IF NOT EXISTS `resource_file` (
  `id` VARCHAR(64) NOT NULL COMMENT '文件资源 ID',
  `name` VARCHAR(255) NOT NULL COMMENT '文件显示名称',
  `description` TEXT NULL COMMENT '文件描述',
  `file_name` VARCHAR(255) NOT NULL COMMENT '原始文件名',
  `file_path` VARCHAR(512) NOT NULL COMMENT '对象存储路径，如 files/xxx.pdf',
  `file_size` BIGINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '文件大小（字节）',
  `file_type` VARCHAR(32) NOT NULL DEFAULT 'other' COMMENT '文件类型编码',
  `postfix` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '文件后缀',
  `mime_type` VARCHAR(128) NOT NULL DEFAULT '' COMMENT 'MIME 类型',
  `created_by` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '创建人 ID',
  `updated_by` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '最后修改人 ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_resource_file_file_type` (`file_type`),
  KEY `idx_resource_file_updated_at` (`updated_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='文件库资源表';
