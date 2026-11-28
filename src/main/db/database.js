const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

let db = null;

function getDbPath(userDataPath) {
  const dataDir = path.join(userDataPath, 'data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  return path.join(dataDir, 'edu_tda.sqlite');
}

function initDb(userDataPath) {
  if (db) return db;
  const dbPath = getDbPath(userDataPath);
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  runMigrations(db);
  seedDefaults(db);
  return db;
}

function runMigrations(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      level TEXT,
      active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id INTEGER,
      class_id INTEGER,
      material_id INTEGER,
      type TEXT NOT NULL CHECK(type IN ('mcq','multi','completion','matching','image','audio','video')),
      stem TEXT NOT NULL,
      explanation TEXT,
      difficulty TEXT CHECK(difficulty IN ('easy','medium','hard')) DEFAULT 'medium',
      bloom TEXT CHECK(bloom IN ('C1','C2','C3','C4','C5','C6')),
      cognitive TEXT CHECK(cognitive IN ('LOTS','MOTS','HOTS')) DEFAULT 'MOTS',
      time_limit_sec INTEGER,
      media_json TEXT,
      source TEXT,
      tags TEXT,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS question_options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id INTEGER NOT NULL,
      label TEXT NOT NULL,
      content TEXT NOT NULL,
      is_correct INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY(question_id) REFERENCES questions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS towers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT,
      cost_base INTEGER NOT NULL DEFAULT 50,
      damage_base REAL NOT NULL DEFAULT 20,
      attack_speed_base REAL NOT NULL DEFAULT 1.0,
      range_base REAL NOT NULL DEFAULT 200,
      accuracy_base REAL DEFAULT 1.0,
      special_json TEXT,
      asset_key TEXT
    );

    CREATE TABLE IF NOT EXISTS enemies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      hp_base REAL NOT NULL DEFAULT 30,
      speed_base REAL NOT NULL DEFAULT 80,
      armor REAL DEFAULT 0,
      reward_coin INTEGER DEFAULT 10,
      traits_json TEXT,
      asset_key TEXT
    );

    CREATE TABLE IF NOT EXISTS stages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      number INTEGER NOT NULL UNIQUE,
      name TEXT NOT NULL,
      map_key TEXT NOT NULL DEFAULT 'default',
      config_json TEXT
    );

    CREATE TABLE IF NOT EXISTS game_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mode TEXT NOT NULL,
      stage_id INTEGER,
      subject_filter_json TEXT,
      settings_snapshot_json TEXT,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      status TEXT CHECK(status IN ('running','won','lost','aborted')) DEFAULT 'running'
    );

    CREATE TABLE IF NOT EXISTS game_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      score INTEGER DEFAULT 0,
      correct_count INTEGER DEFAULT 0,
      wrong_count INTEGER DEFAULT 0,
      accuracy REAL DEFAULT 0,
      coins_earned INTEGER DEFAULT 0,
      coins_spent INTEGER DEFAULT 0,
      highest_stage_cleared INTEGER DEFAULT 0,
      enemies_killed INTEGER DEFAULT 0,
      base_hp_left INTEGER DEFAULT 0,
      time_played_sec INTEGER DEFAULT 0,
      FOREIGN KEY(session_id) REFERENCES game_sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS answer_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      question_id INTEGER,
      question_type TEXT,
      subject_id INTEGER,
      material_id INTEGER,
      bloom TEXT,
      cognitive TEXT,
      is_correct INTEGER NOT NULL,
      time_taken_ms INTEGER,
      damage_dealt REAL DEFAULT 0,
      created_at TEXT,
      FOREIGN KEY(session_id) REFERENCES game_sessions(id) ON DELETE CASCADE
    );
  `);
}

function seedDefaults(database) {
  const subjCount = database.prepare('SELECT COUNT(*) as c FROM subjects').get().c;
  if (subjCount === 0) {
    const insert = database.prepare('INSERT INTO subjects (name, description, active) VALUES (?, ?, 1)');
    insert.run('Matematika', 'Soal Matematika SMP/SMA/SMK');
    insert.run('Bahasa Indonesia', 'Soal Bahasa Indonesia');
    insert.run('IPA/IPAS', 'Soal IPA/IPAS');
    insert.run('Bahasa Inggris', 'Soal Bahasa Inggris');
    insert.run('Informatika', 'Soal Informatika');
  }
  const qCount = database.prepare('SELECT COUNT(*) as c FROM questions').get().c;
  if (qCount === 0) {
    const insQ = database.prepare(`INSERT INTO questions (type, stem, explanation, difficulty, cognitive, created_at) VALUES (?, ?, ?, ?, ?, ?)`);
    const now = new Date().toISOString();
    const insO = database.prepare('INSERT INTO question_options (question_id, label, content, is_correct, sort_order) VALUES (?, ?, ?, ?, ?)');
    const addMcq = (stem, explanation, diff, cog, opts, correctIdx) => {
      const r = insQ.run('mcq', stem, explanation, diff, cog, now);
      opts.forEach((t, i) => insO.run(r.lastInsertRowid, String.fromCharCode(65+i), t, i===correctIdx?1:0, i));
    };
    addMcq('Hasil dari 7 + 5 × 2 adalah ...', 'Perkalian dulu: 5×2=10, lalu 7+10=17.', 'easy', 'LOTS', ['24','17','19','14'], 1);
    addMcq('Luas segitiga alas 10 cm, tinggi 6 cm adalah ... cm²', '1/2×10×6=30.', 'easy', 'MOTS', ['30','60','16','20'], 0);
    addMcq('Jika x + 3 = 11, maka x = ...', 'x=11-3=8.', 'easy', 'LOTS', ['14','8','7','33'], 1);
    addMcq('2³ = ...', '2×2×2=8.', 'easy', 'LOTS', ['6','8','9','4'], 1);
    addMcq('Hasil 15% dari 200 adalah ...', '0.15×200=30.', 'medium', 'MOTS', ['20','25','30','35'], 2);
    addMcq('Sinonim kata "cepat" adalah ...', 'Cepat sinonimnya laju/kilat.', 'easy', 'LOTS', ['Lambat','Laju','Pelan','Diam'], 1);
    addMcq('Ibu kota Indonesia adalah ...', 'Jakarta (Saat ini pemerintahan berpindah bertahap, tapi jawaban umum Jakarta).', 'easy', 'LOTS', ['Bandung','Surabaya','Jakarta','Medan'], 2);
    addMcq('Hewan yang bernapas dengan insang adalah ...', 'Ikan bernapas dengan insang.', 'easy', 'LOTS', ['Kucing','Ikan','Burung','Sapi'], 1);
  }
  const tCount = database.prepare('SELECT COUNT(*) as c FROM towers').get().c;
  if (tCount === 0) {
    const ins = database.prepare('INSERT INTO towers (key,name,description,cost_base,damage_base,attack_speed_base,range_base) VALUES (?,?,?,?,?,?,?)');
    ins.run('arrow','Arrow Tower','Serangan cepat, damage rendah, biaya murah.',50,12,1.4,220);
    ins.run('cannon','Cannon Tower','Damage besar, agak lambat.',120,35,0.7,200);
    ins.run('ice','Ice Tower','Melambatkan musuh (efek sederhana).',90,10,1.0,210);
    ins.run('lightning','Lightning Tower','Serangan listrik cepat.',150,18,1.8,230);
    ins.run('laser','Laser Tower','Presisi, jangkauan jauh.',180,22,1.2,320);
    ins.run('fire','Fire Tower','Damage area kecil (sederhana).',160,16,1.0,200);
    ins.run('magic','Magic Tower','Kemampuan khusus sederhana.',200,20,1.1,240);
    ins.run('plasma','Plasma Tower','Damage tinggi, biaya mahal.',300,45,0.9,260);
  }
  const eCount = database.prepare('SELECT COUNT(*) as c FROM enemies').get().c;
  if (eCount === 0) {
    const ins = database.prepare('INSERT INTO enemies (key,name,hp_base,speed_base,armor,reward_coin) VALUES (?,?,?,?,?,?)');
    ins.run('scout','Scout',25,140,0,8);
    ins.run('soldier','Soldier',45,90,0,12);
    ins.run('tank','Tank',140,55,2,25);
    ins.run('runner','Runner',30,180,0,10);
    ins.run('shield','Shield',80,70,4,18);
    ins.run('healer','Healer',60,75,0,20);
    ins.run('flying','Flying',35,110,0,15);
    ins.run('armored','Armored',90,65,5,22);
    ins.run('elite','Elite',120,85,3,30);
    ins.run('boss','Boss',500,45,6,100);
  }
  const sCount = database.prepare('SELECT COUNT(*) as c FROM stages').get().c;
  if (sCount === 0) {
    const ins = database.prepare('INSERT INTO stages (number,name,map_key,config_json) VALUES (?,?,?,?)');
    const stages = [
      [1,'Training Ground','stage1',JSON.stringify({baseHp:20,waves:3})],
      [2,'Forest Outpost','stage2',JSON.stringify({baseHp:20,waves:4})],
      [3,'Desert Fortress','stage3',JSON.stringify({baseHp:18,waves:4})],
      [4,'Frozen Valley','stage4',JSON.stringify({baseHp:18,waves:5})],
      [5,'Ancient Ruins','stage5',JSON.stringify({baseHp:15,waves:5,boss:true})],
      [6,'Volcano Defense','stage6',JSON.stringify({baseHp:15,waves:6})],
      [7,'Cyber City','stage7',JSON.stringify({baseHp:12,waves:6})],
      [8,'Sky Fortress','stage8',JSON.stringify({baseHp:12,waves:6})],
      [9,'Dark Kingdom','stage9',JSON.stringify({baseHp:10,waves:7})],
      [10,'Ultimate Defense','stage10',JSON.stringify({baseHp:10,waves:8,boss:true})],
    ];
    stages.forEach(s => ins.run(s[0],s[1],s[2],s[3]));
  }
}

function getRandomQuestion() {
  if (!db) return null;
  const q = db.prepare('SELECT * FROM questions ORDER BY RANDOM() LIMIT 1').get();
  if (!q) return null;
  const options = db.prepare('SELECT id, label, content, is_correct, sort_order FROM question_options WHERE question_id = ? ORDER BY sort_order').all(q.id);
  return { ...q, options };
}

function createSession(mode, stageId = null) {
  if (!db) return null;
  const startedAt = new Date().toISOString();
  const info = db.prepare('INSERT INTO game_sessions (mode, stage_id, started_at, status) VALUES (?, ?, ?, ?)').run(mode, stageId, startedAt, 'running');
  return { id: info.lastInsertRowid, mode, stage_id: stageId, started_at: startedAt, status: 'running' };
}

function endSession(sessionId, status) {
  if (!db) return;
  const endedAt = new Date().toISOString();
  db.prepare('UPDATE game_sessions SET ended_at = ?, status = ? WHERE id = ?').run(endedAt, status, sessionId);
}

function logAnswer(payload) {
  if (!db) return;
  const { session_id, question_id, question_type, is_correct, time_taken_ms, damage_dealt } = payload;
  db.prepare(`INSERT INTO answer_logs (session_id, question_id, question_type, is_correct, time_taken_ms, damage_dealt, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)`).run(session_id, question_id || null, question_type || null, is_correct ? 1 : 0, time_taken_ms || 0, damage_dealt || 0, new Date().toISOString());
}

function saveResult(payload) {
  if (!db) return;
  const { session_id, score, correct_count, wrong_count, accuracy, coins_earned, coins_spent, enemies_killed, base_hp_left, highest_stage_cleared } = payload;
  db.prepare(`INSERT INTO game_results (session_id, score, correct_count, wrong_count, accuracy, coins_earned, coins_spent, enemies_killed, base_hp_left)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(session_id, score||0, correct_count||0, wrong_count||0, accuracy||0, coins_earned||0, coins_spent||0, enemies_killed||0, base_hp_left||0);
  if (highest_stage_cleared && highest_stage_cleared > 0) {
    const cur = getSetting('highest_stage_cleared');
    const curN = cur ? parseInt(cur,10) : 0;
    if (highest_stage_cleared > curN) setSetting('highest_stage_cleared', String(highest_stage_cleared));
  }
}
function getSetting(key) {
  if (!db) return null;
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : null;
}
function setSetting(key, value) {
  if (!db) return;
  db.prepare('INSERT INTO settings (key,value,updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at').run(key, String(value), new Date().toISOString());
}
function getAllResults() {
  if (!db) return [];
  return db.prepare('SELECT gr.*, gs.mode, gs.stage_id, gs.started_at, gs.ended_at FROM game_results gr JOIN game_sessions gs ON gs.id = gr.session_id ORDER BY gr.id DESC LIMIT 500').all();
}

function getTowers() {
  if (!db) return [];
  return db.prepare('SELECT * FROM towers ORDER BY id').all();
}
function getStages() {
  if (!db) return [];
  return db.prepare('SELECT * FROM stages ORDER BY number').all();
}

module.exports = {
  initDb,
  getRandomQuestion,
  createSession,
  endSession,
  logAnswer,
  saveResult,
  getTowers,
  getStages,
};
