ALTER TABLE `dataset`
  ADD COLUMN `purpose` INT NOT NULL DEFAULT 1
    COMMENT '数据集用途: 1=采集, 2=反控, 3=采集和反控' AFTER `type`;

UPDATE `dataset`
SET `purpose` = 3
WHERE `type` IN ('harnsGateway', 'harnsIot');
