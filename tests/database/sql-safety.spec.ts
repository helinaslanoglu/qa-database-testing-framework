import { test, expect } from '../../src/fixtures/test.fixture.js';
import { createUserData } from '../../src/data/user.factory.js';
import { UserRecord } from '../../src/models/user.model.js';
import { COMMON_SQL_INJECTION_PAYLOADS, executeSafeParameterizedQuery } from '../../src/utils/sql-safety.js';
import { tableExists, countRows } from '../../src/utils/db-helpers.js';
import { assertRowCount } from '../../src/utils/db-assertions.js';

test.describe('SQL Parameterization & Injection Safety Testing @database @security', () => {
  test.beforeEach(async ({ db }) => {
    // Insert legitimate user
    const userData = createUserData({
      first_name: 'Legitimate',
      last_name: 'User',
      email: 'legit.user@example.com',
    });

    db.execute(
      `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
      [userData.first_name, userData.last_name, userData.email]
    );
  });

  for (const payload of COMMON_SQL_INJECTION_PAYLOADS) {
    test(`PARAMETRIZATION SAFETY: should safely handle payload [${payload}] without SQL injection`, async ({ db }) => {
      const sql = `SELECT * FROM users WHERE email = ?;`;
      
      // Execute parameterized query passing injection payload as argument
      const results = executeSafeParameterizedQuery<UserRecord>(db, sql, payload);

      // Parameterized query treats payload strictly as literal string value
      expect(results.length).toBe(0);

      // Verify users table structure remains intact
      expect(tableExists(db, 'users')).toBe(true);
      assertRowCount(db, 'users', 1);
    });
  }

  test('LITERAL VALUE MATCHING: should allow storing and querying malicious strings when parameterized', async ({ db }) => {
    const maliciousPayload = "' OR '1'='1";
    const userWithPayloadEmail = createUserData({
      email: maliciousPayload,
    });

    // Store payload as literal data in database
    db.execute(
      `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
      [userWithPayloadEmail.first_name, userWithPayloadEmail.last_name, userWithPayloadEmail.email]
    );

    assertRowCount(db, 'users', 2);

    // Query exact match for the payload string
    const result = db.query<UserRecord>(`SELECT * FROM users WHERE email = ?;`, [maliciousPayload]);

    expect(result.length).toBe(1);
    expect(result[0].email).toBe(maliciousPayload);
    expect(result[0].first_name).toBe(userWithPayloadEmail.first_name);
  });

  test('PREVENT DROP TABLE ATTACK: should prevent drop table execution via parameterized inputs', async ({ db }) => {
    const dropPayload = "'; DROP TABLE users; --";
    const result = db.query<UserRecord>(`SELECT * FROM users WHERE first_name = ?;`, [dropPayload]);

    expect(result.length).toBe(0);

    // Verify table was not dropped
    expect(tableExists(db, 'users')).toBe(true);
    expect(countRows(db, 'users')).toBe(1);
  });
});
