# DATABASE SCHEMA — EDU TOWER DEFENSE ARENA (SQLite)

> All tables use INTEGER PRIMARY KEY AUTOINCREMENT unless noted. Timestamps are ISO-8601 strings or INTEGER (unix epoch ms) — pick one convention and use consistently (recommend ISO-8601 TEXT for readability).

## Core
### settings
- key TEXT PRIMARY KEY
- value TEXT NOT NULL
- updated_at TEXT

### subjects
- id INTEGER PRIMARY KEY
- name TEXT NOT NULL UNIQUE
- description TEXT
- active INTEGER DEFAULT 1

### classes
- id INTEGER PRIMARY KEY
- name TEXT NOT NULL
- level TEXT
- active INTEGER DEFAULT 1

### materials
- id INTEGER PRIMARY KEY
- subject_id INTEGER NOT NULL REFERENCES subjects(id)
- class_id INTEGER REFERENCES classes(id)
- name TEXT NOT NULL
- cp TEXT
- tp TEXT
- indikator TEXT

## Questions
### questions
- id INTEGER PRIMARY KEY
- subject_id INTEGER REFERENCES subjects(id)
- class_id INTEGER REFERENCES classes(id)
- material_id INTEGER REFERENCES materials(id)
- type TEXT NOT NULL CHECK(type IN ('mcq','multi','completion','matching','image','audio','video'))
- stem TEXT NOT NULL
- explanation TEXT
- difficulty TEXT CHECK(difficulty IN ('easy','medium','hard')) DEFAULT 'medium'
- bloom TEXT CHECK(bloom IN ('C1','C2','C3','C4','C5','C6'))
- cognitive TEXT CHECK(cognitive IN ('LOTS','MOTS','HOTS')) DEFAULT 'MOTS'
- time_limit_sec INTEGER
- media_json TEXT
- source TEXT
- tags TEXT
- created_at TEXT
- updated_at TEXT

### question_options
- id INTEGER PRIMARY KEY
- question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE
- label TEXT NOT NULL
- content TEXT NOT NULL
- is_correct INTEGER DEFAULT 0
- sort_order INTEGER DEFAULT 0

### question_matches
- id INTEGER PRIMARY KEY
- question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE
- left_text TEXT NOT NULL
- right_text TEXT NOT NULL
- sort_order INTEGER DEFAULT 0

### question_media
- id INTEGER PRIMARY KEY
- question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE
- kind TEXT NOT NULL CHECK(kind IN ('image','audio','video'))
- file_path TEXT NOT NULL
- mime TEXT
- caption TEXT

### question_packages
- id INTEGER PRIMARY KEY
- name TEXT NOT NULL
- description TEXT
- filters_json TEXT
- created_at TEXT

### question_package_items
- package_id INTEGER NOT NULL REFERENCES question_packages(id) ON DELETE CASCADE
- question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE
- PRIMARY KEY(package_id, question_id)

## Game Content (editable/master data)
### stages
- id INTEGER PRIMARY KEY
- number INTEGER NOT NULL UNIQUE
- name TEXT NOT NULL
- map_key TEXT NOT NULL
- background_asset TEXT
- path_data_json TEXT
- waves_json TEXT
- unlock_rule TEXT
- is_boss INTEGER DEFAULT 0
- config_json TEXT

### enemies
- id INTEGER PRIMARY KEY
- key TEXT NOT NULL UNIQUE
- name TEXT NOT NULL
- hp_base REAL NOT NULL
- speed_base REAL NOT NULL
- armor REAL DEFAULT 0
- reward_coin INTEGER DEFAULT 0
- traits_json TEXT
- asset_key TEXT

### towers
- id INTEGER PRIMARY KEY
- key TEXT NOT NULL UNIQUE
- name TEXT NOT NULL
- description TEXT
- cost_base INTEGER NOT NULL
- damage_base REAL NOT NULL
- attack_speed_base REAL NOT NULL
- range_base REAL NOT NULL
- accuracy_base REAL DEFAULT 1.0
- special_json TEXT
- asset_key TEXT

### tower_upgrades
- id INTEGER PRIMARY KEY
- tower_id INTEGER NOT NULL REFERENCES towers(id) ON DELETE CASCADE
- level INTEGER NOT NULL
- cost INTEGER NOT NULL
- damage_delta REAL DEFAULT 0
- attack_speed_delta REAL DEFAULT 0
- range_delta REAL DEFAULT 0
- accuracy_delta REAL DEFAULT 0
- special_json TEXT
- UNIQUE(tower_id, level)

## Assets Registry
### assets
- id INTEGER PRIMARY KEY
- category TEXT NOT NULL CHECK(category IN ('tower','enemy','boss','background','ui','projectile','vfx','music','sfx','video','icon'))
- key TEXT NOT NULL
- file_path TEXT NOT NULL
- mime TEXT
- meta_json TEXT
- is_default INTEGER DEFAULT 1
- created_at TEXT
- UNIQUE(category, key)

## Sessions & Results
### game_sessions
- id INTEGER PRIMARY KEY
- mode TEXT NOT NULL
- stage_id INTEGER REFERENCES stages(id)
- subject_filter_json TEXT
- settings_snapshot_json TEXT
- started_at TEXT NOT NULL
- ended_at TEXT
- status TEXT CHECK(status IN ('running','won','lost','aborted')) DEFAULT 'running'

### game_results
- id INTEGER PRIMARY KEY
- session_id INTEGER NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE
- score INTEGER DEFAULT 0
- correct_count INTEGER DEFAULT 0
- wrong_count INTEGER DEFAULT 0
- accuracy REAL DEFAULT 0
- coins_earned INTEGER DEFAULT 0
- coins_spent INTEGER DEFAULT 0
- highest_stage_cleared INTEGER DEFAULT 0
- enemies_killed INTEGER DEFAULT 0
- base_hp_left INTEGER DEFAULT 0
- time_played_sec INTEGER DEFAULT 0

### answer_logs
- id INTEGER PRIMARY KEY
- session_id INTEGER NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE
- question_id INTEGER REFERENCES questions(id)
- question_type TEXT
- subject_id INTEGER
- material_id INTEGER
- bloom TEXT
- cognitive TEXT
- is_correct INTEGER NOT NULL
- time_taken_ms INTEGER
- damage_dealt REAL DEFAULT 0
- created_at TEXT

### team_results (Classroom Battle)
- id INTEGER PRIMARY KEY
- session_id INTEGER NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE
- team_name TEXT NOT NULL
- score INTEGER DEFAULT 0
- correct_count INTEGER DEFAULT 0
- wrong_count INTEGER DEFAULT 0

## Backups log (optional)
### backups
- id INTEGER PRIMARY KEY
- file_path TEXT NOT NULL
- created_at TEXT NOT NULL
- note TEXT