import { test, expect } from '../../src/fixtures/test.fixture.js';
import { createUserData } from '../../src/data/user.factory.js';
import { createPostData } from '../../src/data/post.factory.js';
import { UserPostJoinRecord } from '../../src/models/post.model.js';

test.describe('Relational & JOIN Query Testing @database @join', () => {
  test('INNER JOIN: should retrieve combined user and post records matching existing relationship', async ({ db }) => {
    const user1 = createUserData({ first_name: 'AuthorOne' });
    const user2 = createUserData({ first_name: 'AuthorTwo' });

    const u1Res = db.execute(
      `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
      [user1.first_name, user1.last_name, user1.email]
    );
    const u1Id = Number(u1Res.lastInsertRowid);

    db.execute(
      `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
      [user2.first_name, user2.last_name, user2.email]
    );

    const post1 = createPostData(u1Id, { title: 'AuthorOne Post' });
    db.execute(`INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?);`, [post1.user_id, post1.title, post1.content]);

    const sql = `
      SELECT 
        u.id as user_id, 
        u.first_name, 
        u.last_name, 
        u.email, 
        p.id as post_id, 
        p.title as post_title, 
        p.content as post_content, 
        p.created_at as post_created_at
      FROM users u
      INNER JOIN posts p ON u.id = p.user_id;
    `;

    const joinedRecords = db.query<UserPostJoinRecord>(sql);

    expect(joinedRecords.length).toBe(1);
    expect(joinedRecords[0].user_id).toBe(u1Id);
    expect(joinedRecords[0].first_name).toBe('AuthorOne');
    expect(joinedRecords[0].post_title).toBe('AuthorOne Post');
  });

  test('LEFT JOIN: should return users even when they have zero posts', async ({ db }) => {
    const userWithPosts = createUserData({ first_name: 'ActiveUser' });
    const userWithoutPosts = createUserData({ first_name: 'QuietUser' });

    const u1Res = db.execute(
      `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
      [userWithPosts.first_name, userWithPosts.last_name, userWithPosts.email]
    );
    const u1Id = Number(u1Res.lastInsertRowid);

    db.execute(
      `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
      [userWithoutPosts.first_name, userWithoutPosts.last_name, userWithoutPosts.email]
    );

    const post = createPostData(u1Id, { title: 'Active Post' });
    db.execute(`INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?);`, [post.user_id, post.title, post.content]);

    const sql = `
      SELECT 
        u.id as user_id, 
        u.first_name, 
        u.last_name, 
        u.email, 
        p.id as post_id, 
        p.title as post_title, 
        p.content as post_content, 
        p.created_at as post_created_at
      FROM users u
      LEFT JOIN posts p ON u.id = p.user_id
      ORDER BY u.id ASC;
    `;

    const records = db.query<UserPostJoinRecord>(sql);

    expect(records.length).toBe(2);

    // Active User has post
    expect(records[0].first_name).toBe('ActiveUser');
    expect(records[0].post_id).not.toBeNull();
    expect(records[0].post_title).toBe('Active Post');

    // Quiet User has null post fields
    expect(records[1].first_name).toBe('QuietUser');
    expect(records[1].post_id).toBeNull();
    expect(records[1].post_title).toBeNull();
  });

  test('ONE-TO-MANY JOIN: should retrieve all posts for a single user with multiple posts', async ({ db }) => {
    const user = createUserData({ first_name: 'ProlificAuthor' });
    const uRes = db.execute(
      `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
      [user.first_name, user.last_name, user.email]
    );
    const userId = Number(uRes.lastInsertRowid);

    const post1 = createPostData(userId, { title: 'Article 1' });
    const post2 = createPostData(userId, { title: 'Article 2' });
    const post3 = createPostData(userId, { title: 'Article 3' });

    db.execute(`INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?);`, [userId, post1.title, post1.content]);
    db.execute(`INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?);`, [userId, post2.title, post2.content]);
    db.execute(`INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?);`, [userId, post3.title, post3.content]);

    const sql = `
      SELECT p.id, p.title, p.content 
      FROM posts p 
      JOIN users u ON p.user_id = u.id 
      WHERE u.id = ? 
      ORDER BY p.id ASC;
    `;

    const userPosts = db.query<{ id: number; title: string; content: string }>(sql, [userId]);

    expect(userPosts.length).toBe(3);
    expect(userPosts[0].title).toBe('Article 1');
    expect(userPosts[1].title).toBe('Article 2');
    expect(userPosts[2].title).toBe('Article 3');
  });
});
