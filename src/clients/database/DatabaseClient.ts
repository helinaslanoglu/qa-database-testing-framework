import { QueryResultInfo, SqlParam } from '../../models/database.model.js';

export interface DatabaseClient {
  connect(): void;
  close(): void;
  isOpen(): boolean;
  execute(sql: string, params?: SqlParam[]): QueryResultInfo;
  query<T>(sql: string, params?: SqlParam[]): T[];
  queryOne<T>(sql: string, params?: SqlParam[]): T | null;
  transaction<T>(fn: () => T): T;
  initializeSchema(schemaSql: string): void;
}
