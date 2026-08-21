import { DatabaseClient } from '../clients/database/DatabaseClient.js';

export const COMMON_SQL_INJECTION_PAYLOADS = [
  "' OR '1'='1",
  "'; DROP TABLE users; --",
  '" OR ""="',
  "admin'--",
  "1 UNION SELECT null, null, null, null, null, null, null--",
];

export interface ParameterizedCheckResult {
  isSafe: boolean;
  returnedRowCount: number;
  tablesPreserved: boolean;
}

export function executeSafeParameterizedQuery<T>(
  db: DatabaseClient,
  sql: string,
  param: string
): T[] {
  return db.query<T>(sql, [param]);
}
