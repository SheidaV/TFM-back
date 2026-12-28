import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from '../users/users.service.js';
import { ROLE_OWNER, ROLE_PARTICIPANT } from './entities/role.entity.js';
import { ParticipantsRepository } from './participants.repository.js';
import { ParticipantsService } from './participants.service.js';

const owner = { role: { id: ROLE_OWNER, name: 'owner' }, status: 'accepted' };
const member = {
  role: { id: ROLE_PARTICIPANT, name: 'participant' },
  status: 'accepted',
};
const user = { id: 'user-2', name: 'Bea', surname: 'Ruiz', alias: 'bea' };

describe('ParticipantsService', () => {
  let service: ParticipantsService;
  const repository = {
    findOne: vi.fn(),
    findByTrip: vi.fn(),
    add: vi.fn(),
    remove: vi.fn(),
  };
  const usersService = { findByAliasOrEmail: vi.fn(), searchByAlias: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ParticipantsService,
        { provide: ParticipantsRepository, useValue: repository },
        { provide: UsersService, useValue: usersService },
      ],
    }).compile();

    service = module.get<ParticipantsService>(ParticipantsService);
  });

  it('only the owner can invite', async () => {
    repository.findOne.mockResolvedValueOnce(member);
    await expect(service.invite('trip-1', 'bea', 'user-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('fails if the user is already in the trip', async () => {
    repository.findOne
      .mockResolvedValueOnce(owner)
      .mockResolvedValueOnce(member);
    usersService.findByAliasOrEmail.mockResolvedValue(user);
    await expect(service.invite('trip-1', 'bea', 'user-1')).rejects.toThrow(
      ConflictException,
    );
    expect(repository.add).not.toHaveBeenCalled();
  });

  it('only the owner can search who to invite', async () => {
    repository.findOne.mockResolvedValue(member);
    await expect(
      service.inviteCandidates('trip-1', 'be', 'user-1'),
    ).rejects.toThrow(ForbiddenException);
    expect(usersService.searchByAlias).not.toHaveBeenCalled();
  });

  it('candidates only show the alias and their status in the trip', async () => {
    repository.findOne.mockResolvedValue(owner);
    usersService.searchByAlias.mockResolvedValue([
      user,
      { ...user, id: 'user-3', alias: 'bego' },
      { ...user, id: 'user-4', alias: 'berta' },
    ]);
    repository.findByTrip.mockResolvedValue([
      { user_id: 'user-3', status: 'pending' },
      { user_id: 'user-4', status: 'accepted' },
    ]);
    await expect(
      service.inviteCandidates('trip-1', 'be', 'user-1'),
    ).resolves.toEqual([
      { alias: 'bea', status: 'available' },
      { alias: 'bego', status: 'pending' },
      { alias: 'berta', status: 'accepted' },
    ]);
  });

  it('the owner cannot leave the trip', async () => {
    repository.findOne.mockResolvedValue(owner);
    await expect(service.remove('trip-1', 'user-1', 'user-1')).rejects.toThrow(
      BadRequestException,
    );
    expect(repository.remove).not.toHaveBeenCalled();
  });

  it('someone with a pending invitation cannot open the trip yet', async () => {
    repository.findOne.mockResolvedValue({ ...member, status: 'pending' });
    await expect(service.getMembership('trip-1', 'user-2')).rejects.toThrow(
      NotFoundException,
    );
  });
});
