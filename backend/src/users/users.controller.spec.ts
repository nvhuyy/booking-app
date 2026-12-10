import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

describe('UsersController', () => {
  let controller: UsersController;
  const usersService = {
    findAll: vi.fn(),
    create: vi.fn(),
    logoutAll: vi.fn(),
    setActive: vi.fn(),
    delete: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useValue: usersService },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('returns the current user', () => {
    const user = {
      id: 'user-id',
      email: 'user@example.com',
      roles: ['ADMIN'],
    } as any;
    expect(controller.me(user)).toEqual({
      id: 'user-id',
      email: 'user@example.com',
      roles: ['ADMIN'],
    });
  });

  it('delegates list and create operations', async () => {
    usersService.findAll.mockResolvedValue({ items: [], total: 0 });
    usersService.create.mockResolvedValue({ id: 'new-id' });

    await controller.findAll({} as any);
    await controller.create({ email: 'staff@example.com' } as any);

    expect(usersService.findAll).toHaveBeenCalledWith({});
    expect(usersService.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'staff@example.com' }),
    );
  });

  it('delegates logout and active-state operations', async () => {
    await controller.logoutAll('user-id');
    await controller.setActive(
      'user-id',
      { isActive: false } as any,
      'admin-id',
    );

    expect(usersService.logoutAll).toHaveBeenCalledWith('user-id');
    expect(usersService.setActive).toHaveBeenCalledWith(
      'user-id',
      false,
      'admin-id',
    );
  });

  it('delegates user deletion with the current administrator id', async () => {
    await controller.delete('user-id', 'admin-id');
    expect(usersService.delete).toHaveBeenCalledWith('user-id', 'admin-id');
  });
});
