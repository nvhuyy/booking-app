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
    update: vi.fn(),
    delete: vi.fn(),
  };
  const serviceEntity: ServiceEntity = {
    id: 'service-id',
    thumbnailUrl: null,
    name: 'Massage',
    basePrice: 100000,
    sessionMinutes: 60,
    capacity: 1,
    description: null,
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

  it('prevents deleting a service with existing bookings', async () => {
    servicesRepository.delete.mockRejectedValue(
      new QueryFailedError('DELETE FROM services', [], { code: '23503' }),
    );

    await expect(service.remove('service-id')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('deletes a service when it has no related bookings', async () => {
    servicesRepository.delete.mockResolvedValue(true);

    await expect(service.remove('service-id')).resolves.toBeUndefined();
  });

  it('throws not found when deleting a missing service', async () => {
    servicesRepository.delete.mockResolvedValue(false);

    await expect(service.remove('missing-id')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
