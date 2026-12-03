import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import type { User } from '../users/user.js';
import { UsersRepository } from '../users/users.repository.js';

@Injectable()
export class JwtAuth extends JwtBearerProvider<User> {
  constructor(
    private readonly usersRepository: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super({ realm: 'api' }); // key/issuer/audience lấy từ option `accessToken`
    registry.registerProvider(this);
  }

  // auto chạy sau khi signature và claims hợp lệ
  // kq trả về auto gắn vào request.user ứng với @CurrentUser() đến handler phía sau
  // Trả null (user đã bị xóa) => token bị từ chối ngay, không đợi hết hạn.
  validate({ sub }: JwtClaims) {
    return sub ? this.usersRepository.findById(sub) : null;
  }
}
