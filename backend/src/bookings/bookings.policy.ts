import { Policy, type PolicyBefore } from '@nestjs/authorization';

import type { User } from '../users/user.js';

@Policy()
export class BookingsPolicy implements PolicyBefore<User> {
  /**
   * ADMIN có toàn quyền.
   */
  before(user: User | null) {
    if (user?.roles.includes('ADMIN')) {
      return true;
    }
  }

  /**
   * CUSTOMER được tạo booking.
   */
  create(user: User | null): boolean {
    return user?.roles.includes('CUSTOMER') ?? false;
  }

  /**
   * STAFF được quản lý booking.
   */
  manage(user: User | null): boolean {
    return user?.roles.includes('STAFF') ?? false;
  }
}
