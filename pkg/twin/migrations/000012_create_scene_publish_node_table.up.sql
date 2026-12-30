CREATE TABLE IF NOT EXISTS `scene_publish_node` (
  `scene_id` VARCHAR(64) NOT NULL COMMENT '场景 ID',
  `node_id` VARCHAR(64) NOT NULL COMMENT '发布节点 ID',
  `node_name` VARCHAR(128) NOT NULL DEFAULT '' COMMENT '发布节点名称快照',
  `published_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '最近发布时间',
  PRIMARY KEY (`scene_id`, `node_id`),
  KEY `idx_scene_publish_node_node` (`node_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='场景与发布节点关联表';
