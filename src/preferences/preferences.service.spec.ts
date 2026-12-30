import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ParticipantsService } from '../participants/participants.service.js';
import { PreferencesRepository } from './preferences.repository.js';
import { PreferencesService } from './preferences.service.js';

const date = new Date('2026-11-23');

describe('PreferencesService', () => {
  let service: PreferencesService;
  const repository = {
    findByTrip: vi.fn(),
    save: vi.fn(),
    remove: vi.fn(),
    findProfile: vi.fn(),
    findProfiles: vi.fn(),
    saveProfile: vi.fn(),
  };
  const participants = {
    getMembership: vi.fn(),
    count: vi.fn(),
    memberIds: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PreferencesService,
        { provide: PreferencesRepository, useValue: repository },
        { provide: ParticipantsService, useValue: participants },
      ],
    }).compile();

    service = module.get<PreferencesService>(PreferencesService);
  });

  it('fails if the user is not in the trip', async () => {
    participants.getMembership.mockRejectedValue(new NotFoundException());
    await expect(service.findForGroup('trip-1', 'user-9')).rejects.toThrow(
      NotFoundException,
    );
    expect(repository.findByTrip).not.toHaveBeenCalled();
  });

  it('returns my preferences and group counts', async () => {
    repository.findByTrip.mockResolvedValue([
      {
        trip_id: 'trip-1',
        user_id: 'user-1',
        food: ['vegan'],
        activities: ['culture'],
        updatedAt: date,
      },
      {
        trip_id: 'trip-1',
        user_id: 'user-2',
        food: ['vegan', 'gluten_free'],
        activities: ['culture', 'nature'],
        updatedAt: date,
      },
    ]);
    participants.count.mockResolvedValue(3);
    participants.memberIds.mockResolvedValue(['user-1', 'user-2', 'user-3']);
    repository.findProfiles.mockResolvedValue([]);

    const result = await service.findForGroup('trip-1', 'user-1');

    expect(result.mine).toEqual({
      food: ['vegan'],
      activities: ['culture'],
      updated_at: date,
    });
    expect(result.from_profile).toBe(false);
    expect(result.responses).toBe(2);
    expect(result.participants).toBe(3);
    expect(result.food).toEqual({ vegan: 2, gluten_free: 1 });
    expect(result.activities).toEqual({ culture: 2, nature: 1 });
  });

  it('uses the profile preferences of who has not changed them in the trip', async () => {
    const profile = {
      user_id: 'user-1',
      food: ['halal'],
      activities: ['relax'],
      updatedAt: date,
    };
    repository.findByTrip.mockResolvedValue([
      {
        trip_id: 'trip-1',
        user_id: 'user-2',
        food: ['vegan'],
        activities: [],
        updatedAt: date,
      },
    ]);
    participants.memberIds.mockResolvedValue(['user-1', 'user-2']);
    participants.count.mockResolvedValue(2);
    repository.findProfile.mockResolvedValue(profile);
    repository.findProfiles.mockResolvedValue([profile]);

    const result = await service.findForGroup('trip-1', 'user-1');

    expect(repository.findProfiles).toHaveBeenCalledWith(['user-1']);
    expect(result.mine?.food).toEqual(['halal']);
    expect(result.from_profile).toBe(true);
    expect(result.responses).toBe(2);
    expect(result.food).toEqual({ vegan: 1, halal: 1 });
    expect(await service.foodLists('trip-1')).toEqual([['vegan'], ['halal']]);
  });

  it('stores the first preferences in the profile', async () => {
    const dto = { food: ['vegan'], activities: [] };
    repository.findProfile.mockResolvedValue(null);
    repository.saveProfile.mockResolvedValue({ ...dto, updatedAt: date });

    await service.save('trip-1', dto, 'user-1');

    expect(repository.saveProfile).toHaveBeenCalledWith('user-1', dto);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('later changes in a trip do not touch the profile', async () => {
    const dto = { food: [], activities: ['beach'] };
    repository.findProfile.mockResolvedValue({ user_id: 'user-1' });
    repository.save.mockResolvedValue({ ...dto, updatedAt: date });

    await service.save('trip-1', dto, 'user-1');

    expect(repository.save).toHaveBeenCalledWith('trip-1', 'user-1', dto);
    expect(repository.saveProfile).not.toHaveBeenCalled();
  });
});
