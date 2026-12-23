import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AdminRepository } from './admin.repository.js';
import { AdminService } from './admin.service.js';

describe('AdminService', () => {
  let service: AdminService;
  const repository = {
    findUsers: vi.fn(),
    findTrips: vi.fn(),
    findUserById: vi.fn(),
    updateUser: vi.fn(),
    deleteUser: vi.fn(),
    deleteTrip: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: AdminRepository, useValue: repository },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
  });

  it('an admin cannot change or delete their own account', async () => {
    await expect(
      service.updateUser('admin-1', 'admin-1', { is_admin: false }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.removeUser('admin-1', 'admin-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.updateUser).not.toHaveBeenCalled();
    expect(repository.deleteUser).not.toHaveBeenCalled();
  });

  it('blocks another user and returns the updated user', async () => {
    repository.findUserById.mockResolvedValue({ id: 'user-2' });
    repository.findUsers.mockResolvedValue([
      { id: 'user-2', is_blocked: true },
    ]);

    const user = await service.updateUser('admin-1', 'user-2', {
      is_blocked: true,
    });

    expect(repository.updateUser).toHaveBeenCalledWith('user-2', {
      is_blocked: true,
    });
    expect(user.is_blocked).toBe(true);
  });

  it('returns 404 when the user or the trip does not exist', async () => {
    repository.findUserById.mockResolvedValue(null);
    repository.deleteTrip.mockResolvedValue(false);

    await expect(
      service.updateUser('admin-1', 'user-9', { is_admin: true }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.removeTrip('trip-9')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
