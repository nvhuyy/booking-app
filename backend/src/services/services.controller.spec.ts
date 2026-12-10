import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ServicesController } from './services.controller.js';
import { ServicesService } from './services.service.js';

describe('ServicesController', () => {
  let controller: ServicesController;
  const servicesService = {
    findAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setActive: vi.fn(),
    delete: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ServicesController],
      providers: [
        { provide: ServicesService, useValue: servicesService },
      ],
    }).compile();

    controller = module.get<ServicesController>(ServicesController);
  });

  it('delegates list, management, and create operations', async () => {
    servicesService.findAll.mockResolvedValue({ items: [], total: 0 });
    await controller.findAll({} as any);
    await controller.findAllForManagement({} as any);
    expect(servicesService.findAll).toHaveBeenLastCalledWith({}, true);

    servicesService.create.mockResolvedValue({ id: 'service-id' });
    await controller.create({ name: 'Massage' } as any);
    expect(servicesService.create).toHaveBeenCalledWith({ name: 'Massage' });
  });

  it('delegates update and active-state operations', async () => {
    servicesService.update.mockResolvedValue({ id: 'service-id' });
    servicesService.setActive.mockResolvedValue({ id: 'service-id', isActive: false });

    await controller.update('service-id', { name: 'Updated' } as any);
    await controller.setActive('service-id', { isActive: false } as any);

    expect(servicesService.update).toHaveBeenCalledWith('service-id', { name: 'Updated' });
    expect(servicesService.setActive).toHaveBeenCalledWith('service-id', false);
  });

  it('delegates service deletion', async () => {
    await controller.delete('service-id');
    expect(servicesService.delete).toHaveBeenCalledWith('service-id');
  });
});
