import { describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import type { ServiceEntity } from './service.entity.js';
import { ServicesRepository } from './services.repository.js';

describe('ServicesRepository', () => {
  const entity: ServiceEntity = {
    id: 'service-id',
    thumbnailUrl: null,
    name: 'Massage',
    basePrice: 100000,
    sessionMinutes: 60,
    capacity: 1,
    description: null,
    isActive: true,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  it('creates an active service', async () => {
    const repo = {
      create: vi.fn().mockReturnValue(entity),
      save: vi.fn().mockResolvedValue(entity),
    } as unknown as Repository<ServiceEntity>;
    const repository = new ServicesRepository(repo);

    await expect(
      repository.create({ name: 'Massage', basePrice: 100000, sessionMinutes: 60 }),
    ).resolves.toBe(entity);
    expect(repo.create).toHaveBeenCalledWith({
      name: 'Massage',
      basePrice: 100000,
      sessionMinutes: 60,
      isActive: true,
    });
  });

  it('finds all services with pagination, search, and ranges', async () => {
    const repo = {
      findAndCount: vi.fn().mockResolvedValue([[entity], 1]),
    } as unknown as Repository<ServiceEntity>;
    const repository = new ServicesRepository(repo);

    await expect(
      repository.findAll({
        search: ' 100%_ ',
        minPrice: 50000,
        maxPrice: 150000,
        minSessionMinutes: 30,
        maxSessionMinutes: 90,
        page: 0,
        limit: 500,
        sortBy: 'name',
        sortDir: 'ASC',
      }),
    ).resolves.toMatchObject({ items: [entity], total: 1, page: 1, limit: 100 });

    expect(repo.findAndCount).toHaveBeenCalled();
  });

  it('finds services by id and name and handles empty id lists', async () => {
    const repo = {
      findOne: vi
        .fn()
        .mockResolvedValueOnce(entity)
        .mockResolvedValueOnce(null),
      createQueryBuilder: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnThis(),
        getMany: vi.fn().mockResolvedValue([entity]),
      }),
    } as unknown as Repository<ServiceEntity>;
    const repository = new ServicesRepository(repo);

    await expect(repository.findById('service-id')).resolves.toBe(entity);
    await expect(repository.findByName('Missing')).resolves.toBeNull();
    await expect(repository.findByIds([])).resolves.toEqual([]);
    await expect(repository.findByIds(['service-id'])).resolves.toEqual([entity]);
  });

  it('updates services and reports existence', async () => {
    const repo = {
      update: vi.fn().mockResolvedValue({ affected: 1 }),
      findOne: vi.fn().mockResolvedValue(entity),
      exists: vi.fn().mockResolvedValue(true),
    } as unknown as Repository<ServiceEntity>;
    const repository = new ServicesRepository(repo);

    await expect(repository.update('service-id', { isActive: false })).resolves.toBe(entity);
    await expect(repository.update('service-id', {})).resolves.toBe(entity);
    await expect(repository.update('missing-id', { name: 'Missing' })).resolves.toBe(entity);
    await expect(repository.exists('service-id')).resolves.toBe(true);
  });

  it('returns null when an update affects no rows', async () => {
    const repo = {
      update: vi.fn().mockResolvedValue({ affected: 0 }),
    } as unknown as Repository<ServiceEntity>;
    const repository = new ServicesRepository(repo);

    await expect(
      repository.update('missing-id', { name: 'Missing' }),
    ).resolves.toBeNull();
  });

  it('reports whether a service was deleted', async () => {
    const repo = {
      delete: vi
        .fn()
        .mockResolvedValueOnce({ affected: 1 })
        .mockResolvedValueOnce({ affected: 0 }),
    } as unknown as Repository<ServiceEntity>;
    const repository = new ServicesRepository(repo);

    await expect(repository.delete('service-id')).resolves.toBe(true);
    await expect(repository.delete('missing-id')).resolves.toBe(false);
  });
});
