import { Policy, type PolicyBefore } from '@nestjs/authorization';

import type { User } from './user.js';

@Policy()
export class UsersPolicy implements PolicyBefore<User> {
  before(user: User | null): boolean | undefined {
    if (user?.roles.includes('ADMIN')) return true;
  }

  manage(): boolean {
    return false;
  }
}
