import { CreatePostData } from '../models/post.model.js';

let postCounter = 0;

export function createPostData(
  userId: number,
  overrides?: Partial<CreatePostData>
): CreatePostData {
  postCounter += 1;
  return {
    user_id: userId,
    title: `Test Post Title #${postCounter}`,
    content: `This is the body content for test post #${postCounter}.`,
    ...overrides,
  };
}

export function createMultiplePosts(
  userId: number,
  count: number,
  baseOverrides?: Partial<CreatePostData>
): CreatePostData[] {
  const posts: CreatePostData[] = [];
  for (let i = 0; i < count; i++) {
    posts.push(
      createPostData(userId, {
        title: `Post ${i + 1} for User ${userId}`,
        content: `Detailed content for post ${i + 1}.`,
        ...baseOverrides,
      })
    );
  }
  return posts;
}
