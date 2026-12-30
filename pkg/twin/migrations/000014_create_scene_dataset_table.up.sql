CREATE TABLE IF NOT EXISTS `scene_dataset` (
  `scene_id` VARCHAR(64) NOT NULL COMMENT '场景 ID',
  `dataset_id` VARCHAR(64) NOT NULL COMMENT '数据集 ID',
  PRIMARY KEY (`scene_id`, `dataset_id`),
  KEY `idx_scene_dataset_dataset` (`dataset_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='场景与数据集关联表';
