import { describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import type { PasswordHasher } from '@nestjs/authentication';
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
    const repository = new UsersRepository(repo, {} as PasswordHasher);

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
    const repository = new UsersRepository(repo, {} as PasswordHasher);

    await expect(
      repository.findPage({
        search: ' 100%_ ',
        role: 'ADMIN',
        page: 0,
        limit: 500,
      }),
    ).resolves.toMatchObject({ total: 1, page: 1, limit: 100 });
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
    const repository = new UsersRepository(repo, {} as PasswordHasher);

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
    const repository = new UsersRepository(repo, {} as PasswordHasher);

    await repository.updatePasswordHash('user-id', 'new-hash');
    await expect(repository.setActive('user-id', false)).resolves.toBe(true);
    expect(repo.update).toHaveBeenCalledWith('user-id', { passwordHash: 'new-hash' });
  });

  it('reports when an active-state update affects no rows', async () => {
    const repo = {
      update: vi.fn().mockResolvedValue({ affected: 0 }),
    } as unknown as Repository<UserEntity>;
    const repository = new UsersRepository(repo, {} as PasswordHasher);

    await expect(repository.setActive('missing-id', false)).resolves.toBe(false);
  });
});
