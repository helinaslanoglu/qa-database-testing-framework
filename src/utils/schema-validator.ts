import { DatabaseClient } from '../clients/database/DatabaseClient.js';
import { getTableColumns } from './db-helpers.js';

export interface ColumnMetadata {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
}

export interface ForeignKeyMetadata {
  id: number;
  seq: number;
  table: string;
  from: string;
  to: string;
  on_update: string;
  on_delete: string;
  match: string;
}

export interface SchemaValidationResult {
  isValid: boolean;
  version: string | null;
  errors: string[];
}

export function getSchemaVersion(db: DatabaseClient): string | null {
  try {
    const row = db.queryOne<{ version: string }>('SELECT version FROM schema_version LIMIT 1;');
    return row?.version || null;
  } catch {
    return null;
  }
}

export function validateTableColumns(
  db: DatabaseClient,
  tableName: string,
  expectedColumns: Record<string, { type: string; notnull?: boolean; pk?: boolean }>
): string[] {
  const errors: string[] = [];
  const rows = db.query<ColumnMetadata>(`PRAGMA table_info(${tableName});`);
  const actualColumnNames = getTableColumns(db, tableName);

  for (const [colName, expected] of Object.entries(expectedColumns)) {
    if (!actualColumnNames.includes(colName)) {
      errors.push(`Table '${tableName}' is missing column '${colName}'.`);
      continue;
    }

    const colMeta = rows.find((r) => r.name === colName);
    if (!colMeta) continue;

    if (colMeta.type.toUpperCase() !== expected.type.toUpperCase()) {
      errors.push(
        `Table '${tableName}' column '${colName}' type mismatch: expected '${expected.type}', found '${colMeta.type}'.`
      );
    }

    if (expected.notnull !== undefined && (colMeta.notnull === 1) !== expected.notnull) {
      errors.push(
        `Table '${tableName}' column '${colName}' notnull mismatch: expected ${expected.notnull}, found ${colMeta.notnull === 1}.`
      );
    }

    if (expected.pk !== undefined && (colMeta.pk > 0) !== expected.pk) {
      errors.push(
        `Table '${tableName}' column '${colName}' primary key mismatch: expected ${expected.pk}, found ${colMeta.pk > 0}.`
      );
    }
  }

  return errors;
}

export function validateForeignKeyConstraint(
  db: DatabaseClient,
  childTable: string,
  parentTable: string,
  expectedOnDelete: string = 'CASCADE'
): string[] {
  const errors: string[] = [];
  const fkList = db.query<ForeignKeyMetadata>(`PRAGMA foreign_key_list(${childTable});`);
  const fk = fkList.find((item) => item.table === parentTable);

  if (!fk) {
    errors.push(`Table '${childTable}' does not have a foreign key referencing '${parentTable}'.`);
    return errors;
  }

  if (fk.on_delete.toUpperCase() !== expectedOnDelete.toUpperCase()) {
    errors.push(
      `Table '${childTable}' FK to '${parentTable}' ON DELETE mismatch: expected '${expectedOnDelete}', found '${fk.on_delete}'.`
    );
  }

  return errors;
}

export function validateRuntimeSchema(db: DatabaseClient): SchemaValidationResult {
  const errors: string[] = [];
  const version = getSchemaVersion(db);

  if (version !== '1.0.0') {
    errors.push(`Schema version mismatch: expected '1.0.0', found '${version}'.`);
  }

  const userColErrors = validateTableColumns(db, 'users', {
    id: { type: 'INTEGER', pk: true },
    first_name: { type: 'TEXT', notnull: true },
    last_name: { type: 'TEXT', notnull: true },
    email: { type: 'TEXT', notnull: true },
    is_active: { type: 'INTEGER', notnull: true },
  });
  errors.push(...userColErrors);

  const postColErrors = validateTableColumns(db, 'posts', {
    id: { type: 'INTEGER', pk: true },
    user_id: { type: 'INTEGER', notnull: true },
    title: { type: 'TEXT', notnull: true },
    content: { type: 'TEXT', notnull: true },
  });
  errors.push(...postColErrors);

  const fkErrors = validateForeignKeyConstraint(db, 'posts', 'users', 'CASCADE');
  errors.push(...fkErrors);

  return {
    isValid: errors.length === 0,
    version,
    errors,
  };
}
