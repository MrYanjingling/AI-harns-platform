CREATE TABLE IF NOT EXISTS `scene` (
  `id` VARCHAR(64) NOT NULL COMMENT '场景 ID（ULID 业务主键）',
  `category` VARCHAR(16) NOT NULL COMMENT '场景分类: dashboard(数据大屏)/scada(工业组态)/scene3d(三维场景)',
  `name` VARCHAR(128) NOT NULL COMMENT '场景名称',
  `description` TEXT NULL COMMENT '场景描述',
  `mode` VARCHAR(8) NOT NULL DEFAULT '2d' COMMENT '画布模式: 2d/3d/report',
  `thumbnail_url` MEDIUMTEXT NULL COMMENT '场景缩略图',
  `version` VARCHAR(32) NOT NULL DEFAULT '1.0.0' COMMENT '场景版本',
  `content` JSON NOT NULL COMMENT '场景完整文档 JSON（SceneDocument）',
  `node_count` INT NOT NULL DEFAULT 0 COMMENT '场景节点数量（2D/3D 节点合计）',
  `created_by` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '创建人 ID',
  `updated_by` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '最后修改人 ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_scene_category_updated` (`category`, `updated_at`),
  KEY `idx_scene_updated_at` (`updated_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='场景表（数据大屏/工业组态/三维场景共用）';
