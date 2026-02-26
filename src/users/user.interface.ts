export type UserRole = 'viewer' | 'admin';

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  role: UserRole;
}

export interface UserPayload {
  id: string;
  username: string;
  role: UserRole;
}
