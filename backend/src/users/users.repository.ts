import { ConflictException, Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PasswordHasher } from '@nestjs/authentication';
import { QueryFailedError, Repository } from 'typeorm';
import type { Role, User } from './user.js';
import { UserEntity } from './user.entity.js';

@Injectable()
export class UsersRepository { //implements OnModuleInit {
  constructor(
    @InjectRepository(UserEntity) private readonly repo: Repository<UserEntity>,
    private readonly passwordHasher: PasswordHasher,
  ) { }

  // // Tạo admin đầu tiên nếu có khai báo trong .env và chưa tồn tại
  // async onModuleInit() {
  //   const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  //   if (ADMIN_EMAIL && ADMIN_PASSWORD && !(await this.findByEmail(ADMIN_EMAIL))) {
  //     await this.create(ADMIN_EMAIL, await this.passwordHasher.hash(ADMIN_PASSWORD), ['ADMIN']);
  //   }
  // }

  async create(email: string, passwordHash: string, roles: Role[]): Promise<User> {
    try {
      const saved = await this.repo.save(
        this.repo.create({ email: normalize(email), passwordHash, roles }),
      );
      return toUser(saved);
    } catch (err) {
      // 23505 = unique_violation của Postgres: hai request đăng ký trùng email cùng lúc
      if (err instanceof QueryFailedError && (err as any).driverError?.code === '23505') {
        throw new ConflictException('Email đã tồn tại');
      }
      throw err;
    }
  }

  async findAll(): Promise<User[]> {
    return (await this.repo.find({ order: { createdAt: 'ASC' } })).map(toUser);
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.repo.findOne({ where: { id } });
    return row ? toUser(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.repo.findOne({ where: { email: normalize(email) } });
    return row ? toUser(row) : null;
  }

  /** Chỉ dùng cho đăng nhập bằng mật khẩu */
  async findCredentials(email: string): Promise<{ user: User; passwordHash: string } | null> {
    const row = await this.repo.findOne({ where: { email: normalize(email) } });
    return row ? { user: toUser(row), passwordHash: row.passwordHash } : null;
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.repo.update(id, { passwordHash });
  }
}

const normalize = (email: string) => email.trim().normalize('NFC').toLowerCase();

// TODO: đang hơi bị lẫn lộn lớp repo với lớp service
// Entity -> User thuần: loại bỏ passwordHash trước khi ra khỏi repository
const toUser = ({ id, email, roles }: UserEntity): User => ({ id, email, roles: [...roles] });
