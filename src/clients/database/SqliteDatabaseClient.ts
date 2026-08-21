import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { DatabaseClient } from './DatabaseClient.js';
import { QueryResultInfo, SqlParam } from '../../models/database.model.js';

export class SqliteDatabaseClient implements DatabaseClient {
  private db: Database.Database | null = null;
  private readonly dbPath: string;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
  }

  public connect(): void {
    if (this.db && this.db.open) {
      return;
    }

    if (this.dbPath !== ':memory:') {
      const dir = path.dirname(this.dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }

    this.db = new Database(this.dbPath);
    this.db.pragma('foreign_keys = ON');
  }

  public close(): void {
    if (this.db && this.db.open) {
      this.db.close();
      this.db = null;
    }
  }

  public isOpen(): boolean {
    return this.db !== null && this.db.open;
  }

  private ensureConnected(): Database.Database {
    if (!this.db || !this.db.open) {
      this.connect();
    }
    return this.db!;
  }

  public execute(sql: string, params: SqlParam[] = []): QueryResultInfo {
    const db = this.ensureConnected();
    const stmt = db.prepare(sql);
    const result = stmt.run(...params);
    return {
      changes: result.changes,
      lastInsertRowid: result.lastInsertRowid,
    };
  }

  public query<T>(sql: string, params: SqlParam[] = []): T[] {
    const db = this.ensureConnected();
    const stmt = db.prepare(sql);
    return stmt.all(...params) as T[];
  }

  public queryOne<T>(sql: string, params: SqlParam[] = []): T | null {
    const db = this.ensureConnected();
    const stmt = db.prepare(sql);
    const result = stmt.get(...params);
    return (result as T) || null;
  }

  public transaction<T>(fn: () => T): T {
    const db = this.ensureConnected();
    const trx = db.transaction(fn);
    return trx();
  }

  public initializeSchema(schemaSql: string): void {
    const db = this.ensureConnected();
    db.exec(schemaSql);
  }
}
