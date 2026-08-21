import { test, expect } from '../../src/fixtures/test.fixture.js';
import { createUserData } from '../../src/data/user.factory.js';
import { createPostData } from '../../src/data/post.factory.js';
import {
  assertUserExists,
  assertPostExists,
  assertForeignKeyExists,
  assertRowCount,
} from '../../src/utils/db-assertions.js';
import { tableExists, countRows } from '../../src/utils/db-helpers.js';

test.describe('Data Integrity & Constraint Testing @database @constraint', () => {
  test('FOREIGN KEY SCHEME: should verify posts table has FK constraint referencing users(id)', async ({ db }) => {
    expect(tableExists(db, 'posts')).toBe(true);
    assertForeignKeyExists(db, 'posts', 'users');
  });

  test('VALID FOREIGN KEY: should permit creating a post referencing an existing user', async ({ db }) => {
    const userData = createUserData();
    const userRes = db.execute(
      `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
      [userData.first_name, userData.last_name, userData.email]
    );
    const userId = Number(userRes.lastInsertRowid);
    assertUserExists(db, userId);

    const postData = createPostData(userId, { title: 'Valid FK Post' });
    const postRes = db.execute(
      `INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?);`,
      [postData.user_id, postData.title, postData.content]
    );
    const postId = Number(postRes.lastInsertRowid);

    const createdPost = assertPostExists(db, postId);
    expect(createdPost.user_id).toBe(userId);
  });

  test('INVALID FOREIGN KEY: should reject creating a post referencing a non-existent user_id', async ({ db }) => {
    const invalidUserId = 99999;
    const postData = createPostData(invalidUserId, { title: 'Orphan Post' });

    expect(() => {
      db.execute(
        `INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?);`,
        [postData.user_id, postData.title, postData.content]
      );
    }).toThrow(/FOREIGN KEY constraint failed/i);

    assertRowCount(db, 'posts', 0);
  });

  test('CASCADE DELETE: should automatically delete associated posts when user is deleted', async ({ db }) => {
    const userData = createUserData();
    const userRes = db.execute(
      `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
      [userData.first_name, userData.last_name, userData.email]
    );
    const userId = Number(userRes.lastInsertRowid);

    const postData1 = createPostData(userId, { title: 'Post 1' });
    const postData2 = createPostData(userId, { title: 'Post 2' });

    db.execute(`INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?);`, [postData1.user_id, postData1.title, postData1.content]);
    db.execute(`INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?);`, [postData2.user_id, postData2.title, postData2.content]);

    assertRowCount(db, 'posts', 2);

    db.execute(`DELETE FROM users WHERE id = ?;`, [userId]);

    expect(countRows(db, 'users')).toBe(0);
    expect(countRows(db, 'posts')).toBe(0);
    assertRowCount(db, 'users', 0);
    assertRowCount(db, 'posts', 0);
  });

  test('NOT NULL CONSTRAINTS: should enforce NOT NULL constraints on users and posts columns', async ({ db }) => {
    expect(() => {
      db.execute(`INSERT INTO users (first_name, email) VALUES (?, ?);`, ['FirstOnly', 'first@example.com']);
    }).toThrow(/NOT NULL constraint failed: users.last_name/i);

    const userData = createUserData();
    const userRes = db.execute(
      `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
      [userData.first_name, userData.last_name, userData.email]
    );
    const userId = Number(userRes.lastInsertRowid);

    expect(() => {
      db.execute(`INSERT INTO posts (user_id, content) VALUES (?, ?);`, [userId, 'Body only']);
    }).toThrow(/NOT NULL constraint failed: posts.title/i);

    expect(countRows(db, 'users')).toBe(1);
    expect(countRows(db, 'posts')).toBe(0);
  });
});
