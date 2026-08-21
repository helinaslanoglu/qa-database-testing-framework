import { expect } from '@playwright/test';
import { DatabaseClient } from '../clients/database/DatabaseClient.js';
import { UserRecord } from '../models/user.model.js';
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
  for (const [key, expectedValue] of Object.entries(expected)) {
    const actualValue = actual[key as keyof UserRecord];
    expect(
      actualValue,
      `Expected field '${key}' to be '${String(expectedValue)}', but found '${String(actualValue)}'`
    ).toEqual(expectedValue);
  }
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
