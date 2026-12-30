CREATE TABLE IF NOT EXISTS `dataset_field` (
  `id` VARCHAR(64) NOT NULL COMMENT '字段 ID（ULID）',
  `dataset_id` VARCHAR(64) NOT NULL COMMENT '关联 dataset.id',
  `field_key` VARCHAR(128) NOT NULL COMMENT '字段 key',
  `field_name` VARCHAR(128) NOT NULL COMMENT '字段显示名',
  `value_type` VARCHAR(32) NOT NULL DEFAULT 'string' COMMENT '值类型: string/number/boolean/object/array 等',
  `raw_data_type` VARCHAR(64) NULL COMMENT '原始数据类型，如 float32/bool/int16',
  `access_mode` VARCHAR(16) NULL COMMENT '读写模式: r/w/rw',
  `writable` TINYINT NOT NULL DEFAULT 0 COMMENT '是否可反控写入',
  `unit` VARCHAR(32) NULL COMMENT '单位',
  `sample_value` JSON NULL COMMENT '示例值',
  `sort_order` INT NOT NULL DEFAULT 0 COMMENT '字段排序',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_dataset_field_key` (`dataset_id`, `field_key`),
  KEY `idx_dataset_field_dataset` (`dataset_id`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='数据集字段定义表';
