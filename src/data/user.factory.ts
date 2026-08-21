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
