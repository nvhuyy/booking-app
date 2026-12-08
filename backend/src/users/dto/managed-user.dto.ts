import { ApiProperty } from '@nestjs/swagger';

import type { Role } from '../user.js';

export class ManagedUserDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'email' })
  email: string;

  @ApiProperty({ enum: ['CUSTOMER', 'STAFF', 'ADMIN'], isArray: true })
  roles: Role[];

  @ApiProperty()
  isActive: boolean;

  @ApiProperty({ format: 'date-time' })
  createdAt: Date;
}
