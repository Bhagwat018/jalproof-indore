import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'jalproof.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    profile_pic_url TEXT,
    indore_ward TEXT NOT NULL,
    total_litres INTEGER NOT NULL DEFAULT 0,
    total_points INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS verified_hashes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    sha256_hash TEXT NOT NULL UNIQUE,
    action_name TEXT NOT NULL,
    litres_saved INTEGER NOT NULL,
    points INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS water_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    action_name TEXT NOT NULL,
    litres_saved INTEGER NOT NULL,
    points INTEGER NOT NULL,
    sha256_hash TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_users_rank ON users(total_points DESC, total_litres DESC);
  CREATE INDEX IF NOT EXISTS idx_water_logs_user_date ON water_logs(user_id, created_at DESC);
`);

// Safe column migrations for Week 3
const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
const colNames = new Set(userCols.map((c) => c.name));
if (!colNames.has('current_streak')) {
  db.exec('ALTER TABLE users ADD COLUMN current_streak INTEGER NOT NULL DEFAULT 0');
}
if (!colNames.has('longest_streak')) {
  db.exec('ALTER TABLE users ADD COLUMN longest_streak INTEGER NOT NULL DEFAULT 0');
}
if (!colNames.has('last_verified_date')) {
  db.exec('ALTER TABLE users ADD COLUMN last_verified_date TEXT');
}
if (!colNames.has('verified_count')) {
  db.exec('ALTER TABLE users ADD COLUMN verified_count INTEGER NOT NULL DEFAULT 0');
}

export interface IndoreWard {
  id: string;
  number: number;
  name: string;
  zone: string;
}

export const INDORE_WARDS: IndoreWard[] = [
  { id: 'IMC-W54', number: 54, name: 'Vijay Nagar', zone: 'Zone 11' },
  { id: 'IMC-W62', number: 62, name: 'Bhawarkua', zone: 'Zone 13' },
  { id: 'IMC-W45', number: 45, name: 'New Palasia', zone: 'Zone 10' },
  { id: 'IMC-W68', number: 68, name: 'Rajwada', zone: 'Zone 03' },
  { id: 'IMC-W36', number: 36, name: 'Nipania', zone: 'Zone 19' },
  { id: 'IMC-W14', number: 14, name: 'Marimata Square', zone: 'Zone 04' },
  { id: 'IMC-W74', number: 74, name: 'Vishnupuri', zone: 'Zone 13' },
  { id: 'IMC-W41', number: 41, name: 'Khajrana', zone: 'Zone 10' },
  { id: 'IMC-W58', number: 58, name: 'Tilak Nagar', zone: 'Zone 11' },
  { id: 'IMC-W22', number: 22, name: 'Sudama Nagar', zone: 'Zone 14' },
];

export default db;
