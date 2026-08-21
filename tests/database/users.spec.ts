import { test, expect } from '../../src/fixtures/test.fixture.js';
import { createUserData } from '../../src/data/user.factory.js';
import { UserRecord } from '../../src/models/user.model.js';
import {
  assertUserExists,
  assertUserNotExists,
  assertUserMatches,
  assertRowCount,
} from '../../src/utils/db-assertions.js';

test.describe('Users Table CRUD Operations', () => {
  test('CREATE: should insert a valid user and verify generated ID and persisted values', async ({ db }) => {
    const newUserData = createUserData({
      first_name: 'Alice',
      last_name: 'Smith',
      age: 28,
      is_active: 1,
    });

    const result = db.execute(
      `INSERT INTO users (first_name, last_name, email, age, is_active) VALUES (?, ?, ?, ?, ?);`,
      [newUserData.first_name, newUserData.last_name, newUserData.email, newUserData.age, newUserData.is_active]
    );

    const insertedId = Number(result.lastInsertRowid);
    expect(result.changes).toBe(1);
    expect(insertedId).toBeGreaterThan(0);

    const fetchedUser = assertUserExists(db, insertedId);
    assertUserMatches(fetchedUser, {
      first_name: 'Alice',
      last_name: 'Smith',
      email: newUserData.email,
      age: 28,
      is_active: 1,
    });
    expect(fetchedUser.created_at).toBeDefined();
  });

  test('READ: should retrieve an existing user by ID and email', async ({ db }) => {
    const userData = createUserData({
      first_name: 'Bob',
      last_name: 'Johnson',
      age: 35,
    });

    const result = db.execute(
      `INSERT INTO users (first_name, last_name, email, age, is_active) VALUES (?, ?, ?, ?, ?);`,
      [userData.first_name, userData.last_name, userData.email, userData.age, userData.is_active]
    );
    const userId = Number(result.lastInsertRowid);

    // Read by ID
    const userById = db.queryOne<UserRecord>(`SELECT * FROM users WHERE id = ?;`, [userId]);
    expect(userById).not.toBeNull();
    expect(userById?.email).toBe(userData.email);

    // Read by Email
    const userByEmail = db.queryOne<UserRecord>(`SELECT * FROM users WHERE email = ?;`, [userData.email]);
    expect(userByEmail).not.toBeNull();
    expect(userByEmail?.id).toBe(userId);
  });

  test('UPDATE: should update selected user fields and verify changes persisted', async ({ db }) => {
    const initialUser = createUserData({
      first_name: 'Charlie',
      last_name: 'Brown',
      age: 22,
      is_active: 1,
    });

    const insertResult = db.execute(
      `INSERT INTO users (first_name, last_name, email, age, is_active) VALUES (?, ?, ?, ?, ?);`,
      [initialUser.first_name, initialUser.last_name, initialUser.email, initialUser.age, initialUser.is_active]
    );
    const userId = Number(insertResult.lastInsertRowid);

    // Perform Update
    const updateResult = db.execute(
      `UPDATE users SET first_name = ?, age = ?, is_active = ? WHERE id = ?;`,
      ['Charles', 23, 0, userId]
    );

    expect(updateResult.changes).toBe(1);

    const updatedUser = assertUserExists(db, userId);
    assertUserMatches(updatedUser, {
      first_name: 'Charles',
      last_name: 'Brown', // unchanged
      email: initialUser.email, // unchanged
      age: 23,
      is_active: 0,
    });
  });

  test('DELETE: should delete user and verify record no longer exists', async ({ db }) => {
    const userData = createUserData({
      first_name: 'David',
      last_name: 'Miller',
    });

    const insertResult = db.execute(
      `INSERT INTO users (first_name, last_name, email, age, is_active) VALUES (?, ?, ?, ?, ?);`,
      [userData.first_name, userData.last_name, userData.email, userData.age, userData.is_active]
    );
    const userId = Number(insertResult.lastInsertRowid);

    assertUserExists(db, userId);

    const deleteResult = db.execute(`DELETE FROM users WHERE id = ?;`, [userId]);
    expect(deleteResult.changes).toBe(1);

    assertUserNotExists(db, userId);
    assertRowCount(db, 'users', 0);
  });

  test('CONSTRAINT: should enforce default active status when is_active is omitted', async ({ db }) => {
    const userData = createUserData();

    const insertResult = db.execute(
      `INSERT INTO users (first_name, last_name, email, age) VALUES (?, ?, ?, ?);`,
      [userData.first_name, userData.last_name, userData.email, userData.age]
    );
    const userId = Number(insertResult.lastInsertRowid);

    const insertedUser = assertUserExists(db, userId);
    expect(insertedUser.is_active).toBe(1);
  });
});
