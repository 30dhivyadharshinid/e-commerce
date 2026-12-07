const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');
const DATABASE_DIR = path.join(ROOT_DIR, 'database');
const DEFAULT_DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(DATABASE_DIR, 'ecommerce.db');
const SCHEMA_PATH = path.join(DATABASE_DIR, 'schema.sql');
const SEED_PATH = path.join(DATABASE_DIR, 'seed.sql');

/**
 * Wraps sql.js with convenient query helpers and file persistence.
 */
class DatabaseService {
  constructor(sqlDb, dbPath, inMemory = false) {
    this.db = sqlDb;
    this.dbPath = dbPath;
    this.inMemory = inMemory;
    this.inTransaction = false;
  }

  persist() {
    if (this.inMemory || this.inTransaction || !this.dbPath) return;
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    const data = this.db.export();
    fs.writeFileSync(this.dbPath, Buffer.from(data));
  }

  queryAll(sql, params = []) {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params);
      const rows = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  queryOne(sql, params = []) {
    const rows = this.queryAll(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  run(sql, params = []) {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params);
      stmt.step();
    } finally {
      stmt.free();
    }
    const idRow = this.queryOne('SELECT last_insert_rowid() AS id');
    const changesRow = this.queryOne('SELECT changes() AS changes');
    this.persist();
    return {
      lastInsertRowid: idRow ? Number(idRow.id) : 0,
      changes: changesRow ? Number(changesRow.changes) : 0
    };
  }

  transaction(fn) {
    this.inTransaction = true;
    this.db.run('BEGIN TRANSACTION');
    try {
      const result = fn();
      this.db.run('COMMIT');
      this.inTransaction = false;
      this.persist();
      return result;
    } catch (err) {
      try {
        this.db.run('ROLLBACK');
      } catch (_) {
        // Ignore rollback errors if transaction was already closed
      }
      this.inTransaction = false;
      throw err;
    }
  }

  close() {
    this.persist();
    this.db.close();
  }
}

/**
 * Initializes the SQLite database, applies schema.sql, and seeds default records if empty.
 */
async function createDatabase(options = {}) {
  const inMemory = Boolean(options.inMemory);
  const dbPath = options.dbPath || DEFAULT_DB_PATH;
  const SQL = await initSqlJs();

  let sqlDb;
  if (!inMemory && fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    sqlDb = new SQL.Database(fileBuffer);
  } else {
    sqlDb = new SQL.Database();
  }

  const service = new DatabaseService(sqlDb, dbPath, inMemory);

  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  sqlDb.exec(schemaSql);

  const productCount = service.queryOne('SELECT COUNT(*) AS count FROM products');
  if (!productCount || productCount.count === 0) {
    const seedSql = fs.readFileSync(SEED_PATH, 'utf8');
    sqlDb.exec(seedSql);
  }

  const userCount = service.queryOne('SELECT COUNT(*) AS count FROM users');
  if (!userCount || userCount.count === 0) {
    const adminHash = bcrypt.hashSync('admin123', 10);
    const customerHash = bcrypt.hashSync('demo123', 10);
    service.run(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      ['Verve Admin', 'admin@verve.store', adminHash, 'admin']
    );
    service.run(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      ['Alex Rivera', 'demo@verve.store', customerHash, 'customer']
    );
  }

  service.persist();
  return service;
}

module.exports = {
  createDatabase,
  DEFAULT_DB_PATH
};
