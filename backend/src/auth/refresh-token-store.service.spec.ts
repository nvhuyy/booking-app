import { AuthenticationStorage } from '@nestjs/authentication';
import type { Repository } from 'typeorm';
import { IsNull } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RefreshTokenFamilyEntity } from './refresh-token-family.entity.js';
import { RefreshTokenEntity } from './refresh-token.entity.js';
import { RefreshTokenStoreService } from './refresh-token-store.service.js';

describe('RefreshTokenStoreService', () => {
  const queryBuilder = {
    insert: vi.fn(),
    values: vi.fn(),
    orIgnore: vi.fn(),
    execute: vi.fn(),
  };
  const tokens = {
    findOne: vi.fn(),
    create: vi.fn((record) => record),
    save: vi.fn(),
    update: vi.fn(),
  };
  const families = {
    createQueryBuilder: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
  };
  const storage = { registerSource: vi.fn() };
  let service: RefreshTokenStoreService;

  beforeEach(() => {
    vi.clearAllMocks();
    queryBuilder.insert.mockReturnThis();
    queryBuilder.values.mockReturnThis();
    queryBuilder.orIgnore.mockReturnThis();
    queryBuilder.execute.mockResolvedValue(undefined);
    families.createQueryBuilder.mockReturnValue(queryBuilder);
    service = new RefreshTokenStoreService(
      tokens as unknown as Repository<RefreshTokenEntity>,
      families as unknown as Repository<RefreshTokenFamilyEntity>,
      storage as unknown as AuthenticationStorage,
    );
  });

  it('registers the persistent refresh-token store with authentication', () => {
    expect(storage.registerSource).toHaveBeenCalledWith({
      refreshTokens: service,
    });
  });

  it('stores the family and token, including claims, in the database', async () => {
    const record = {
      id: 'hashed-refresh-token',
      familyId: 'refresh-family-id',
      userId: 'user-id',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      expiresAt: new Date('2026-01-02T00:00:00.000Z'),
      familyExpiresAt: new Date('2026-02-01T00:00:00.000Z'),
      claims: { amr: ['pwd'] },
    };

    await service.saveRefreshToken(record);

    expect(queryBuilder.values).toHaveBeenCalledWith({
      id: record.familyId,
      userId: record.userId,
      expiresAt: record.familyExpiresAt,
    });
    expect(tokens.save).toHaveBeenCalledWith({
      id: record.id,
      familyId: record.familyId,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      usedAt: null,
      claims: record.claims,
    });
  });

  it('marks a refresh token used with one conditional database update', async () => {
    const at = new Date('2026-01-01T00:00:00.000Z');
    tokens.update.mockResolvedValue({ affected: 1 });

    await expect(service.markRefreshTokenUsed('token-hash', at)).resolves.toBe(
      true,
    );
    expect(tokens.update).toHaveBeenCalledWith(
      { id: 'token-hash', usedAt: IsNull() },
      { usedAt: at },
    );
  });

  it('reports a concurrent or repeated token spend as unsuccessful', async () => {
    tokens.update.mockResolvedValue({ affected: 0 });

    await expect(
      service.markRefreshTokenUsed('token-hash', new Date()),
    ).resolves.toBe(false);
  });
});
