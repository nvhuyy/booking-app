import { ApiProperty } from '@nestjs/swagger';

import { ManagedUserDto } from './managed-user.dto.js';

export class PaginatedUsersDto {
  @ApiProperty({ type: () => [ManagedUserDto] })
  items: ManagedUserDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;
}
