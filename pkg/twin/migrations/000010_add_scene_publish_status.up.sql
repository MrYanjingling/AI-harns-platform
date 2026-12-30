ALTER TABLE `scene`
  ADD COLUMN `publish_status` TINYINT NOT NULL DEFAULT 0
    COMMENT '发布状态: 0=未发布, 1=已发布' AFTER `version`;
