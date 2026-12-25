ALTER TABLE `scene`
  ADD COLUMN `mode` VARCHAR(8) NOT NULL DEFAULT '2d' COMMENT '画布模式: 2d/3d/report' AFTER `description`;
