import { expect } from '@playwright/test';
import { DatabaseClient } from '../clients/database/DatabaseClient.js';
import { UserRecord } from '../models/user.model.js';
import { PostRecord } from '../models/post.model.js';
import { countRows } from './db-helpers.js';

export function assertUserExists(db: DatabaseClient, userId: number): UserRecord {
  const sql = `SELECT * FROM users WHERE id = ?;`;
  const user = db.queryOne<UserRecord>(sql, [userId]);
  expect(user, `User with ID ${userId} should exist in database`).not.toBeNull();
  return user!;
}

export function assertUserNotExists(db: DatabaseClient, userId: number): void {
  const sql = `SELECT * FROM users WHERE id = ?;`;
  const user = db.queryOne<UserRecord>(sql, [userId]);
  expect(user, `User with ID ${userId} should NOT exist in database`).toBeNull();
}

export function assertUserMatches(actual: UserRecord, expected: Partial<UserRecord>): void {
  assertRecordMatches(actual as unknown as Record<string, unknown>, expected as unknown as Record<string, unknown>);
}

export function assertPostExists(db: DatabaseClient, postId: number): PostRecord {
  const sql = `SELECT * FROM posts WHERE id = ?;`;
  const post = db.queryOne<PostRecord>(sql, [postId]);
  expect(post, `Post with ID ${postId} should exist in database`).not.toBeNull();
  return post!;
}

export function assertPostNotExists(db: DatabaseClient, postId: number): void {
  const sql = `SELECT * FROM posts WHERE id = ?;`;
  const post = db.queryOne<PostRecord>(sql, [postId]);
  expect(post, `Post with ID ${postId} should NOT exist in database`).toBeNull();
}

export function assertRowCount(
  db: DatabaseClient,
  tableName: string,
  expectedCount: number
): void {
  const actualCount = countRows(db, tableName);
  expect(
    actualCount,
    `Expected table '${tableName}' to contain ${expectedCount} rows, but found ${actualCount}`
  ).toBe(expectedCount);
}

export function assertQueryResult<T>(actual: T[], expectedLength: number, message?: string): void {
  expect(actual, message || `Expected query result to contain ${expectedLength} items`).toHaveLength(expectedLength);
}

export function assertRecordMatches<T extends Record<string, unknown>>(
  actual: T,
  expected: Partial<T>
): void {
  for (const [key, expectedValue] of Object.entries(expected)) {
    const actualValue = actual[key];
    expect(
      actualValue,
      `Expected property '${key}' to be '${String(expectedValue)}', but found '${String(actualValue)}'`
    ).toEqual(expectedValue);
  }
}

export function assertDatabaseEmpty(db: DatabaseClient, tables: string[]): void {
  for (const table of tables) {
    assertRowCount(db, table, 0);
  }
}

interface SqliteForeignKeyInfo {
  table: string;
  from: string;
  to: string;
}

export function assertForeignKeyExists(
  db: DatabaseClient,
  childTable: string,
  parentTable: string
): void {
  const sql = `PRAGMA foreign_key_list(${childTable});`;
  const fkList = db.query<SqliteForeignKeyInfo>(sql);
  const match = fkList.find((fk) => fk.table === parentTable);
  expect(
    match,
    `Expected table '${childTable}' to have foreign key referencing '${parentTable}'`
  ).toBeDefined();
}
