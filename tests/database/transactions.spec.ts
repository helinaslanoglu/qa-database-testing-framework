import { test, expect } from '../../src/fixtures/test.fixture.js';
import { createUserData } from '../../src/data/user.factory.js';
import { createPostData } from '../../src/data/post.factory.js';
import { TransactionHelper } from '../../src/utils/transaction-helper.js';
import { assertRowCount, assertUserExists, assertPostExists, assertDatabaseEmpty } from '../../src/utils/db-assertions.js';
import { countRows } from '../../src/utils/db-helpers.js';

test.describe('Database Transaction & Rollback Testing @database @transaction', () => {
  test('SUCCESSFUL TRANSACTION: should commit user and post atomically when all operations succeed', async ({ db }) => {
    const trxHelper = new TransactionHelper(db);
    const userData = createUserData({ first_name: 'TrxSuccess' });

    const result = trxHelper.executeTransaction(() => {
      const uRes = db.execute(
        `INSERT INTO users (first_name, last_name, email, age) VALUES (?, ?, ?, ?);`,
        [userData.first_name, userData.last_name, userData.email, userData.age]
      );
      const uId = Number(uRes.lastInsertRowid);

      const postData = createPostData(uId, { title: 'Trx Post' });
      const pRes = db.execute(
        `INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?);`,
        [postData.user_id, postData.title, postData.content]
      );
      const pId = Number(pRes.lastInsertRowid);

      return { uId, pId };
    });

    expect(result.uId).toBeGreaterThan(0);
    expect(result.pId).toBeGreaterThan(0);

    assertUserExists(db, result.uId);
    assertPostExists(db, result.pId);
    assertRowCount(db, 'users', 1);
    assertRowCount(db, 'posts', 1);
  });

  test('FAILED TRANSACTION ROLLBACK: should rollback atomic multi-step changes when constraint fails', async ({ db }) => {
    const trxHelper = new TransactionHelper(db);
    const userData = createUserData({ first_name: 'TrxFail' });

    const stepResult = trxHelper.executeWithRollbackCatch(() => {
      db.execute(
        `INSERT INTO users (first_name, last_name, email, age) VALUES (?, ?, ?, ?);`,
        [userData.first_name, userData.last_name, userData.email, userData.age]
      );

      const invalidPost = createPostData(999999, { title: 'Invalid Post' });
      db.execute(
        `INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?);`,
        [invalidPost.user_id, invalidPost.title, invalidPost.content]
      );
    });

    expect(stepResult.success).toBe(false);
    expect(stepResult.error).toBeDefined();

    assertDatabaseEmpty(db, ['users', 'posts']);
  });

  test('EXPLICIT MANUAL ROLLBACK: should revert all changes when explicit error is thrown inside transaction', async ({ db }) => {
    const trxHelper = new TransactionHelper(db);
    const userData1 = createUserData({ first_name: 'UserOne' });
    const userData2 = createUserData({ first_name: 'UserTwo' });

    const stepResult = trxHelper.executeWithRollbackCatch(() => {
      db.execute(
        `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
        [userData1.first_name, userData1.last_name, userData1.email]
      );
      db.execute(
        `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
        [userData2.first_name, userData2.last_name, userData2.email]
      );

      const count = db.queryOne<{ c: number }>('SELECT COUNT(*) as c FROM users;')?.c;
      if (count === 2) {
        throw new Error('INTENTIONAL_BUSINESS_ROLLBACK');
      }
    });

    expect(stepResult.success).toBe(false);
    expect(stepResult.error?.message).toBe('INTENTIONAL_BUSINESS_ROLLBACK');

    assertDatabaseEmpty(db, ['users']);
  });

  test('TRANSACTION ISOLATION: ensures test-level fixture database isolation prevents state leakage', async ({ db }) => {
    expect(countRows(db, 'users')).toBe(0);
    assertDatabaseEmpty(db, ['users', 'posts']);
  });
});
