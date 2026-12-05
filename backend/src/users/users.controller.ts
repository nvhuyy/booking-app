import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public } from '@nestjs/authentication';

import { UsersService } from './users.service.js';
import type { User } from './user.js';
import { CurrentUserDto } from './users.dto.js';
import { Can } from '@nestjs/authorization';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) { }

  @Get('me')
  @Can.Anyone()
  @ApiBearerAuth('access-token')
  @ApiOkResponse({ type: CurrentUserDto })
  me(@CurrentUser() user: User): CurrentUserDto {
    // user đã được JwtAuth.validate() load từ DB, nên luôn mới
    return { email: user.email, roles: user.roles };
  }

}
