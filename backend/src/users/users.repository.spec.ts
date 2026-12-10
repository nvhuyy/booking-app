import { describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import type { PasswordHasher } from '@nestjs/authentication';
import type { BookingEntity } from '../bookings/booking.entity.js';
import { UserEntity } from './user.entity.js';
import { UsersRepository } from './users.repository.js';

describe('UsersRepository', () => {
  const entity = {
    id: 'user-id',
    email: ' User@Example.COM ',
    roles: ['CUSTOMER'],
    isActive: true,
    passwordHash: 'hash',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  } as UserEntity;

  it('creates and normalizes users', async () => {
    const repo = {
      create: vi.fn().mockReturnValue({ ...entity, email: 'user@example.com' }),
      save: vi.fn().mockResolvedValue({ ...entity, email: 'user@example.com' }),
    } as unknown as Repository<UserEntity>;
    const repository = new UsersRepository(
      repo,
      {} as Repository<BookingEntity>,
      {} as PasswordHasher,
    );

    const user = await repository.create(
      '  User@Example.COM  ',
      'hash',
      ['CUSTOMER'],
    );
    expect(user.email).toBe('user@example.com');
  });

  it('finds all users and maps entities to public users', async () => {
    const repo = {
      find: vi.fn().mockResolvedValue([entity]),
    } as unknown as Repository<UserEntity>;
    const repository = new UsersRepository(
      repo,
      {} as Repository<BookingEntity>,
      {} as PasswordHasher,
    );

    await expect(repository.findAll()).resolves.toHaveLength(1);
  });

  it('supports paginated queries with search and role filters', async () => {
    const query = {
      orderBy: vi.fn().mockReturnThis(),
      addOrderBy: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      take: vi.fn().mockReturnThis(),
      getManyAndCount: vi.fn().mockResolvedValue([[entity], 1]),
    };
    const repo = {
      createQueryBuilder: vi.fn().mockReturnValue(query),
    } as unknown as Repository<UserEntity>;
    const repository = new UsersRepository(
      repo,
      {} as Repository<BookingEntity>,
      {} as PasswordHasher,
    );

    await expect(
      repository.findPage({
        search: ' 100%_ ',
        role: 'ADMIN',
        page: 0,
        limit: 500,
      }),
    ).resolves.toMatchObject({ total: 1, page: 1, limit: 100 });
    expect(query.andWhere).toHaveBeenNthCalledWith(
      1,
      "user.email ILIKE :search ESCAPE '!'",
      { search: '%100!%!_%' },
    );
  });

  it('finds users by id, email, and credentials', async () => {
    const repo = {
      findOne: vi
        .fn()
        .mockResolvedValueOnce(entity)
        .mockResolvedValueOnce(entity)
        .mockResolvedValueOnce(entity)
        .mockResolvedValueOnce(entity)
        .mockResolvedValueOnce(null),
    } as unknown as Repository<UserEntity>;
    const repository = new UsersRepository(
      repo,
      {} as Repository<BookingEntity>,
      {} as PasswordHasher,
    );

    await expect(repository.findById('user-id')).resolves.toMatchObject({ id: 'user-id' });
    await expect(repository.findByEmail('USER@example.com')).resolves.toBeDefined();
    await expect(repository.findCredentials('user@example.com')).resolves.toMatchObject({
      passwordHash: 'hash',
    });
    await expect(repository.findPasswordHashById('user-id')).resolves.toBe('hash');
    await expect(repository.findById('missing-id')).resolves.toBeNull();
  });

  it('updates password and active state', async () => {
    const repo = {
      update: vi.fn().mockResolvedValue({ affected: 1 }),
    } as unknown as Repository<UserEntity>;
    const repository = new UsersRepository(
      repo,
      {} as Repository<BookingEntity>,
      {} as PasswordHasher,
    );

    await repository.updatePasswordHash('user-id', 'new-hash');
    await expect(repository.setActive('user-id', false)).resolves.toBe(true);
    expect(repo.update).toHaveBeenCalledWith('user-id', { passwordHash: 'new-hash' });
  });

  it('reports when an active-state update affects no rows', async () => {
    const repo = {
      update: vi.fn().mockResolvedValue({ affected: 0 }),
    } as unknown as Repository<UserEntity>;
    const repository = new UsersRepository(
      repo,
      {} as Repository<BookingEntity>,
      {} as PasswordHasher,
    );

    await expect(repository.setActive('missing-id', false)).resolves.toBe(false);
  });

  it('reports whether a user was deleted', async () => {
    const repo = {
      delete: vi
        .fn()
        .mockResolvedValueOnce({ affected: 1 })
        .mockResolvedValueOnce({ affected: 0 }),
    } as unknown as Repository<BookingEntity>;
    const bookingsRepo = {
      exists: vi.fn().mockResolvedValue(false),
    } as unknown as Repository<BookingEntity>;
    const repository = new UsersRepository(
      repo,
      bookingsRepo,
      {} as PasswordHasher,
    );

    await expect(repository.delete('user-id')).resolves.toBe(true);
    await expect(repository.delete('missing-id')).resolves.toBe(false);
    expect(bookingsRepo.exists).toHaveBeenCalledWith({
      where: [
        { customerId: 'missing-id' },
        { confirmedByStaffId: 'missing-id' },
      ],
    });
  });

  it('does not delete users referenced by bookings', async () => {
    const repo = {
      delete: vi.fn(),
    } as unknown as Repository<BookingEntity>;
    const bookingsRepo = {
      exists: vi.fn().mockResolvedValue(true),
    } as unknown as Repository<BookingEntity>;
    const repository = new UsersRepository(
      repo,
      bookingsRepo,
      {} as PasswordHasher,
    );

    await expect(repository.delete('user-id')).rejects.toThrow(
      'Không thể xóa người dùng vì vẫn còn lịch đặt liên quan.',
    );
    expect(repo.delete).not.toHaveBeenCalled();
  });
});
