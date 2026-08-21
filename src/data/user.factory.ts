import { CreateUserData } from '../models/user.model.js';

let userCounter = 0;

export function generateUniqueEmail(prefix: string = 'test.user'): string {
  userCounter += 1;
  const timestamp = Date.now();
  return `${prefix}.${timestamp}.${userCounter}@example.com`;
}

export function createUserData(overrides?: Partial<CreateUserData>): CreateUserData {
  const uniqueEmail = generateUniqueEmail();

  return {
    first_name: 'John',
    last_name: 'Doe',
    email: uniqueEmail,
    age: 30,
    is_active: 1,
    ...overrides,
  };
}

export function createMultipleUsers(
  count: number,
  baseOverrides?: Partial<CreateUserData>
): CreateUserData[] {
  const users: CreateUserData[] = [];
  for (let i = 0; i < count; i++) {
    users.push(
      createUserData({
        first_name: `User${i + 1}`,
        last_name: `Test${i + 1}`,
        age: 20 + i,
        ...baseOverrides,
      })
    );
  }
  return users;
}
