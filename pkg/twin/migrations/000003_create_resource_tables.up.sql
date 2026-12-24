CREATE TABLE IF NOT EXISTS `category` (
  `id` VARCHAR(64) NOT NULL COMMENT '分类 ID',
  `name` VARCHAR(128) NOT NULL COMMENT '分类名称',
  `description` TEXT NULL COMMENT '分类描述',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_category_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='资源分类表';

CREATE TABLE IF NOT EXISTS `resource_asset` (
  `id` VARCHAR(64) NOT NULL COMMENT '资产 ID（业务主键）',
  `kind` VARCHAR(32) NOT NULL COMMENT '资源库类型: symbol/panel/model/composite-model/special/component/image/plugin/theme',
  `name` VARCHAR(128) NOT NULL COMMENT '资产名称',
  `category_id` VARCHAR(64) NULL COMMENT '关联 category.id 分类 ID',
  `description` TEXT NULL COMMENT '资产用途与悬停描述',
  `tags` JSON NULL COMMENT '标签数组 string[]',
  `fonts` JSON NULL COMMENT '资产引用的自定义字体清单 string[]',
  `canvas_mode` VARCHAR(8) NOT NULL DEFAULT '2d' COMMENT '画布模式: 2d/3d',
  `doc_file_id` VARCHAR(64) NULL COMMENT '当前版本资产 JSON 文件 ID（新建未设计时为空）',
  `thumbnail_file_id` VARCHAR(64) NULL COMMENT '封面 PNG 缩略图文件 ID',
  `image_file_path` VARCHAR(512) NULL COMMENT '图片库原图文件路径（如 images/xxx.png）',
  `state_count` INT NOT NULL DEFAULT 0 COMMENT '多状态数量',
  `data_binding_count` INT NOT NULL DEFAULT 0 COMMENT '对外数据属性数量',
  `anim_binding_count` INT NOT NULL DEFAULT 0 COMMENT '内置动画数量',
  `created_by` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '创建人 ID',
  `updated_by` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '最后修改人 ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_resource_asset_kind` (`kind`),
  KEY `idx_resource_asset_category_id` (`category_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='资源库资产表';
