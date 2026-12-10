import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PasswordHasher } from '@nestjs/authentication';
import { QueryFailedError, Repository } from 'typeorm';
import { BookingEntity } from '../bookings/booking.entity.js';
import type { Role, User } from './user.js';
import { UserEntity } from './user.entity.js';

@Injectable()
export class UsersRepository { //implements OnModuleInit {
  constructor(
    @InjectRepository(UserEntity) private readonly repo: Repository<UserEntity>,
    @InjectRepository(BookingEntity)
    private readonly bookingsRepo: Repository<BookingEntity>,
    private readonly passwordHasher: PasswordHasher,
  ) { }

  // // Tạo admin đầu tiên nếu có khai báo trong .env và chưa tồn tại
  // async onModuleInit() {
  //   const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  //   if (ADMIN_EMAIL && ADMIN_PASSWORD && !(await this.findByEmail(ADMIN_EMAIL))) {
  //     await this.create(ADMIN_EMAIL, await this.passwordHasher.hash(ADMIN_PASSWORD), ['ADMIN']);
  //   }
  // }

  async create(
    email: string,
    passwordHash: string,
    roles: Role[],
    emailVerifiedAt: Date | null = null,
  ): Promise<User> {
    try {
      const saved = await this.repo.save(
        this.repo.create({
          email: normalize(email),
          passwordHash,
          roles,
          isActive: true,
          emailVerifiedAt,
        }),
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

  async findPage({
    search,
    role,
    page = 1,
    limit = 20,
  }: {
    search?: string;
    role?: Role;
    page?: number;
    limit?: number;
  }): Promise<{ items: UserEntity[]; total: number; page: number; limit: number }> {
    const safePage = Math.max(page, 1);
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const query = this.repo
      .createQueryBuilder('user')
      .orderBy('user.createdAt', 'DESC')
      .addOrderBy('user.id', 'ASC');

    const trimmedSearch = search?.trim();
    if (trimmedSearch) {
      query.andWhere("user.email ILIKE :search ESCAPE '!'", {
        search: `%${escapeLike(trimmedSearch)}%`,
      });
    }

    if (role) {
      query.andWhere("(',' || user.roles || ',') LIKE :role", {
        role: `%,${role},%`,
      });
    }

    const [items, total] = await query
      .skip((safePage - 1) * safeLimit)
      .take(safeLimit)
      .getManyAndCount();

    return { items, total, page: safePage, limit: safeLimit };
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

  async findPasswordHashById(id: string): Promise<string | null> {
    const row = await this.repo.findOne({
      where: { id },
      select: { id: true, passwordHash: true },
    });
    return row?.passwordHash ?? null;
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.repo.update(id, { passwordHash });
  }

  async setActive(id: string, isActive: boolean): Promise<boolean> {
    const result = await this.repo.update({ id }, { isActive });
    return (result.affected ?? 0) > 0;
  }

  async delete(id: string): Promise<boolean> {
    const hasBookingReferences = await this.bookingsRepo.exists({
      where: [{ customerId: id }, { confirmedByStaffId: id }],
    });
    if (hasBookingReferences) {
      throw new ConflictException(
        'Không thể xóa người dùng vì vẫn còn lịch đặt liên quan.',
      );
    }

    const result = await this.repo.delete({ id });
    return (result.affected ?? 0) > 0;
  }
}

const normalize = (email: string) => email.trim().normalize('NFC').toLowerCase();
const escapeLike = (value: string) => value.replace(/[!%_]/g, (char) => `!${char}`);

// TODO: đang hơi bị lẫn lộn lớp repo với lớp service
// Entity -> User thuần: loại bỏ passwordHash trước khi ra khỏi repository
const toUser = ({
  id,
  email,
  roles,
  isActive,
  emailVerifiedAt,
  createdAt,
}: UserEntity): User => ({
  id,
  email,
  roles: [...roles],
  isActive,
  emailVerifiedAt,
  createdAt,
});
