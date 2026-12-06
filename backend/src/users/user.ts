export type Role = 'CUSTOMER' | 'ADMIN' | 'STAFF';

export interface User {
  id: string;
  email: string;
  roles: Role[];
  createdAt: Date;
}
