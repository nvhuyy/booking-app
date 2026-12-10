export type Role = 'CUSTOMER' | 'ADMIN' | 'STAFF';

export interface User {
  id: string;
  email: string;
  roles: Role[];
  isActive: boolean;
  emailVerifiedAt?: Date | null;
  createdAt: Date;
}
