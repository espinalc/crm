const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'crm.db');
const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

let db;

function getDB() {
  if (!db) {
    db = new DatabaseSync(DB_PATH);
    db.exec('PRAGMA journal_mode = WAL');
    db.exec('PRAGMA foreign_keys = ON');
  }
  return db;
}

function initDB() {
  const db = getDB();

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version    TEXT PRIMARY KEY,
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const applied = new Set(
    db.prepare('SELECT version FROM schema_migrations ORDER BY version').all().map(r => r.version)
  );

  const files = fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    if (!applied.has(file)) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      try {
        db.exec('BEGIN');
        db.exec(sql);
        db.prepare('INSERT INTO schema_migrations(version) VALUES (?)').run(file);
        db.exec('COMMIT');
        console.log(`Migration applied: ${file}`);
      } catch (err) {
        db.exec('ROLLBACK');
        throw new Error(`Migration ${file} failed: ${err.message}`);
      }
    }
  }
}

module.exports = { getDB, initDB };
