package migrate

import "fmt"

func sqliteStatements() []string {
	return []string{
		`CREATE TABLE IF NOT EXISTS users (
			id VARCHAR(64) PRIMARY KEY,
			version INT NOT NULL DEFAULT 0,
			user_name VARCHAR(64) NOT NULL UNIQUE,
			password VARCHAR(255) NOT NULL,
			user_no VARCHAR(64) NOT NULL DEFAULT '',
			nick_name VARCHAR(128) NOT NULL DEFAULT '',
			gender VARCHAR(16) NOT NULL DEFAULT '',
			mail VARCHAR(128) NOT NULL DEFAULT '',
			phone VARCHAR(32) NOT NULL DEFAULT '',
			note TEXT NOT NULL DEFAULT '',
			last_login_time DATETIME NULL,
			login_failure_times INT NOT NULL DEFAULT 0,
			locked_until DATETIME NULL,
			expire_times INT NOT NULL DEFAULT 0,
			status VARCHAR(16) NOT NULL DEFAULT 'enabled',
			created_user VARCHAR(64) NOT NULL DEFAULT 'system',
			updated_user VARCHAR(64) NOT NULL DEFAULT 'system',
			created_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
		)`,
		fmt.Sprintf(`INSERT OR IGNORE INTO users (
			id, version, user_name, password, user_no, nick_name, gender, mail, phone, note,
			last_login_time, login_failure_times, locked_until, expire_times, status,
			created_user, updated_user, created_time, updated_time
		) VALUES (
			'%s', 0, 'admin', '%s',
			'admin', '超级管理员', '', '', '', '内置管理员账号',
			NULL, 0, NULL, 0, 'enabled',
			'system', 'system', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
		)`, defaultAdminID, defaultAdminHash),
		`CREATE TABLE IF NOT EXISTS runtime_session (
			session_id VARCHAR(64) PRIMARY KEY,
			user_id VARCHAR(64) NOT NULL,
			user_name VARCHAR(64) NOT NULL,
			ip VARCHAR(64) NOT NULL DEFAULT '',
			user_agent VARCHAR(255) NOT NULL DEFAULT '',
			login_at DATETIME NOT NULL,
			expires_at DATETIME NULL,
			created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE INDEX IF NOT EXISTS idx_rt_session_user ON runtime_session (user_id)`,
		`CREATE TABLE IF NOT EXISTS datasource (
			id VARCHAR(64) PRIMARY KEY,
			name VARCHAR(128) NOT NULL,
			type VARCHAR(32) NOT NULL,
			db_type VARCHAR(32) NULL,
			status INT NOT NULL DEFAULT 1,
			config TEXT NOT NULL,
			last_connect_status INT NOT NULL DEFAULT 0,
			last_connect_error TEXT NULL,
			last_connect_time DATETIME NULL,
			description TEXT NULL,
			local_override INT NOT NULL DEFAULT 0,
			source_updated_at DATETIME NULL,
			created_by VARCHAR(64) NOT NULL DEFAULT 'system',
			updated_by VARCHAR(64) NOT NULL DEFAULT 'system',
			created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS dataset (
			id VARCHAR(64) PRIMARY KEY,
			datasource_id VARCHAR(64) NOT NULL,
			name VARCHAR(128) NOT NULL,
			type VARCHAR(32) NOT NULL,
			purpose INT NOT NULL DEFAULT 1,
			data_shape VARCHAR(32) NOT NULL DEFAULT 'object',
			refresh_interval_ms INT NOT NULL DEFAULT 0,
			status INT NOT NULL DEFAULT 1,
			query_config TEXT NOT NULL,
			description TEXT NULL,
			source_updated_at DATETIME NULL,
			created_by VARCHAR(64) NOT NULL DEFAULT 'system',
			updated_by VARCHAR(64) NOT NULL DEFAULT 'system',
			created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE INDEX IF NOT EXISTS idx_rt_dataset_ds ON dataset (datasource_id)`,
		`CREATE TABLE IF NOT EXISTS dataset_field (
			id VARCHAR(64) PRIMARY KEY,
			dataset_id VARCHAR(64) NOT NULL,
			field_key VARCHAR(128) NOT NULL,
			field_name VARCHAR(128) NOT NULL,
			value_type VARCHAR(32) NOT NULL,
			raw_data_type VARCHAR(64) NULL,
			access_mode VARCHAR(32) NULL,
			writable INT NOT NULL DEFAULT 0,
			unit VARCHAR(32) NULL,
			sample_value TEXT NULL,
			sort_order INT NOT NULL DEFAULT 0
		)`,
		`CREATE INDEX IF NOT EXISTS idx_rt_dataset_field_dt ON dataset_field (dataset_id)`,
		`CREATE TABLE IF NOT EXISTS runtime_scene (
			id VARCHAR(64) PRIMARY KEY,
			category VARCHAR(16) NOT NULL DEFAULT 'scada',
			name VARCHAR(128) NOT NULL,
			description TEXT NOT NULL DEFAULT '',
			mode VARCHAR(16) NOT NULL DEFAULT '2d',
			node_count INT NOT NULL DEFAULT 0,
			release_version VARCHAR(32) NOT NULL DEFAULT 'v1',
			release_note VARCHAR(512) NOT NULL DEFAULT '',
			package_id VARCHAR(64) NOT NULL DEFAULT '',
			thumbnail_url TEXT NOT NULL DEFAULT '',
			scene_json TEXT NOT NULL,
			resources_json TEXT NOT NULL DEFAULT '[]',
			referenced_scene_ids TEXT NOT NULL DEFAULT '[]',
			allowed_dataset_ids TEXT NOT NULL DEFAULT '[]',
			allowed_control_targets TEXT NOT NULL DEFAULT '[]',
			status INT NOT NULL DEFAULT 1,
			source_updated_at DATETIME NOT NULL,
			imported_by VARCHAR(64) NOT NULL DEFAULT 'system',
			imported_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE INDEX IF NOT EXISTS idx_rt_scene_category ON runtime_scene (category)`,
		`CREATE TABLE IF NOT EXISTS runtime_scene_dep (
			scene_id VARCHAR(64) NOT NULL,
			dep_type VARCHAR(16) NOT NULL,
			dep_id VARCHAR(128) NOT NULL,
			PRIMARY KEY (scene_id, dep_type, dep_id)
		)`,
		`CREATE INDEX IF NOT EXISTS idx_rt_dep_target ON runtime_scene_dep (dep_type, dep_id)`,
		`CREATE TABLE IF NOT EXISTS runtime_publish_link (
			id VARCHAR(64) PRIMARY KEY,
			scene_id VARCHAR(64) NOT NULL,
			name VARCHAR(128) NOT NULL,
			publish_code VARCHAR(32) NOT NULL UNIQUE,
			auth_mode VARCHAR(16) NOT NULL DEFAULT 'public',
			access_token VARCHAR(128) NOT NULL DEFAULT '',
			ip_whitelist TEXT NOT NULL DEFAULT '',
			allow_control INT NOT NULL DEFAULT 0,
			expires_at DATETIME NULL,
			enabled INT NOT NULL DEFAULT 1,
			policy_version BIGINT NOT NULL DEFAULT 1,
			visit_count BIGINT NOT NULL DEFAULT 0,
			last_visit_at DATETIME NULL,
			last_visit_ip VARCHAR(64) NOT NULL DEFAULT '',
			created_by VARCHAR(64) NOT NULL DEFAULT 'system',
			updated_by VARCHAR(64) NOT NULL DEFAULT 'system',
			created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE INDEX IF NOT EXISTS idx_rt_link_scene ON runtime_publish_link (scene_id)`,
		`CREATE TABLE IF NOT EXISTS runtime_meta (
			singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
			id VARCHAR(64) NOT NULL,
			name VARCHAR(128) NOT NULL,
			secret VARCHAR(255) NOT NULL,
			version VARCHAR(64) NOT NULL,
			init_time DATETIME NOT NULL,
			mod_time DATETIME NOT NULL
		)`,
		`CREATE TABLE IF NOT EXISTS license (
			id VARCHAR(32) PRIMARY KEY,
			data TEXT NOT NULL
		)`,
	}
}
