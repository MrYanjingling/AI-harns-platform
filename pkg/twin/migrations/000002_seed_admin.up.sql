-- Default super administrator account: admin / harns@iot (please change after first login).
INSERT IGNORE INTO `users`
  (`id`, `version`, `user_name`, `password`, `user_no`, `nick_name`, `gender`, `mail`, `phone`, `note`,
   `last_login_time`, `login_failure_times`, `locked_until`, `expire_times`, `status`,
   `created_user`, `updated_user`, `created_time`, `updated_time`)
VALUES
  ('01M6KGSCACPFET7BPJGBQ15WMF', 0, 'admin',
   '$2y$10$yKFB6HeMaIzpkk6Lbl9HZOlFlJxais077EVLxYiso21Yvf30diNy6',
   'admin', '超级管理员', '', '', '', '内置管理员账号',
   NULL, 0, NULL, 0, 'enabled',
   'system', 'system', NOW(), NOW());
