import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { QueryFailedError } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ServiceEntity } from './service.entity.js';
import { ServicesRepository } from './services.repository.js';
import { ServicesService } from './services.service.js';

describe('ServicesService', () => {
  let service: ServicesService;
  const servicesRepository = {
    create: vi.fn(),
    delete: vi.fn(),
    findAll: vi.fn(),
    update: vi.fn(),
  };
  const serviceEntity: ServiceEntity = {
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

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServicesService,
        { provide: ServicesRepository, useValue: servicesRepository },
      ],
    }).compile();

    service = module.get<ServicesService>(ServicesService);
  });

  it('creates a service and returns its DTO', async () => {
    servicesRepository.create.mockResolvedValue(serviceEntity);

    await expect(
      service.create({
        name: 'Massage',
        basePrice: 100000,
        sessionMinutes: 60,
      }),
    ).resolves.toMatchObject({
      id: 'service-id',
      name: 'Massage',
      basePrice: 100000,
    });
  });

  it('throws not found when updating a missing service', async () => {
    servicesRepository.update.mockResolvedValue(null);

    await expect(
      service.update('missing-id', { name: 'Updated name' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates the active status of a service', async () => {
    servicesRepository.update.mockResolvedValue({
      ...serviceEntity,
      isActive: false,
    });

    await expect(
      service.setActive('service-id', false),
    ).resolves.toMatchObject({
      id: 'service-id',
      isActive: false,
    });
  });

  it('deletes a service and rejects deletion when bookings reference it', async () => {
    servicesRepository.delete.mockResolvedValueOnce(true);
    await expect(service.delete('service-id')).resolves.toBeUndefined();

    servicesRepository.delete.mockRejectedValueOnce(
      new QueryFailedError('DELETE FROM services', [], { code: '23503' }),
    );
    await expect(service.delete('service-id')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('throws not found when deleting a missing service', async () => {
    servicesRepository.delete.mockResolvedValue(false);

    await expect(service.delete('missing-id')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('includes disabled services only for the management list', async () => {
    servicesRepository.findAll.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
    });

    await service.findAll({});
    expect(servicesRepository.findAll).toHaveBeenLastCalledWith({
      includeInactive: false,
    });

    await service.findAll({}, true);
    expect(servicesRepository.findAll).toHaveBeenLastCalledWith({
      includeInactive: true,
    });
  });

  it('rejects reversed price and session ranges', async () => {
    await expect(
      service.findAll({ minPrice: 200000, maxPrice: 100000 }),
    ).rejects.toThrow();

    await expect(
      service.findAll({
        minSessionMinutes: 120,
        maxSessionMinutes: 60,
      }),
    ).rejects.toThrow();
  });
});
