export interface UserRecord {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  age: number | null;
  is_active: number;
  created_at: string;
}

export interface CreateUserData {
  first_name: string;
  last_name: string;
  email: string;
  age?: number | null;
  is_active?: number;
  created_at?: string;
}

export interface UpdateUserData {
  first_name?: string;
  last_name?: string;
  email?: string;
  age?: number | null;
  is_active?: number;
}
