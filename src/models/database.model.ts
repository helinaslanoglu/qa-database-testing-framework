export interface QueryResultInfo {
  changes: number;
  lastInsertRowid: number | bigint;
}

export type SqlParam = string | number | bigint | boolean | null | undefined | Buffer;

export interface DatabaseClientConfig {
  dbPath: string;
  verbose?: boolean;
}
