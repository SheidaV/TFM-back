import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ROLE_PARTICIPANT } from '../participants/entities/role.entity.js';
import { ParticipantsService } from '../participants/participants.service.js';
import { PreferencesService } from '../preferences/preferences.service.js';
import { ProposalsRepository } from './proposals.repository.js';
import { ProposalsService } from './proposals.service.js';

const creator = { id: 'user-1', name: 'Ana', surname: 'Test', alias: 'ana' };
const proposal = {
  id: 'prop-1',
  trip_id: 'trip-1',
  created_by: 'user-1',
  creator,
  type: 'restaurant',
  title: 'Cena',
  description: null,
  cost: 20,
  location: null,
  location_lat: null,
  location_lon: null,
  diet_tags: ['vegan'],
  createdAt: new Date(),
};
const member = (userId: string, roleId: number) => ({
  user_id: userId,
  role: { id: roleId },
});

describe('ProposalsService', () => {
  let service: ProposalsService;
  const repository = {
    findByTrip: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    votesByTrip: vi.fn(),
    isScheduled: vi.fn(),
  };
  const participants = { getMembership: vi.fn(), count: vi.fn() };
  const preferences = { foodLists: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    preferences.foodLists.mockResolvedValue([]);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProposalsService,
        { provide: ProposalsRepository, useValue: repository },
        { provide: ParticipantsService, useValue: participants },
        { provide: PreferencesService, useValue: preferences },
      ],
    }).compile();

    service = module.get<ProposalsService>(ProposalsService);
  });

  it('a scheduled proposal cannot become an accommodation', async () => {
    participants.getMembership.mockResolvedValue(
      member('user-1', ROLE_PARTICIPANT),
    );
    repository.votesByTrip.mockResolvedValue([]);
    repository.findOne.mockResolvedValue(proposal);
    repository.isScheduled.mockResolvedValue(true);

    await expect(
      service.update('trip-1', 'prop-1', { type: 'accommodation' }, 'user-1'),
    ).rejects.toThrow('Quita la propuesta del itinerario');
    expect(repository.update).not.toHaveBeenCalled();
  });

  describe('incompatibleDiets', () => {
    it('lists group diets the restaurant does not offer', () => {
      const result = service.incompatibleDiets(
        { type: 'restaurant', diet_tags: ['vegetarian'] },
        [['vegetarian'], ['gluten_free'], ['gluten_free']],
      );
      expect(result).toEqual([{ tag: 'gluten_free', people: 2 }]);
    });

    it('counts each affected person once', () => {
      const people = service.affectedPeople(
        { type: 'restaurant', diet_tags: [] },
        [['vegan', 'gluten_free'], ['vegetarian']],
      );
      expect(people).toBe(2);
    });

    it('a vegan restaurant is also fine for vegetarians', () => {
      const result = service.incompatibleDiets(
        { type: 'restaurant', diet_tags: ['vegan'] },
        [['vegetarian'], ['vegan']],
      );
      expect(result).toEqual([]);
    });
  });

  it('other participants cannot delete it', async () => {
    participants.getMembership.mockResolvedValue(
      member('user-3', ROLE_PARTICIPANT),
    );
    repository.findOne.mockResolvedValue(proposal);

    await expect(service.remove('trip-1', 'prop-1', 'user-3')).rejects.toThrow(
      ForbiddenException,
    );
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('only the creator can edit it', async () => {
    participants.getMembership.mockResolvedValue(
      member('user-3', ROLE_PARTICIPANT),
    );
    repository.findOne.mockResolvedValue(proposal);

    await expect(
      service.update('trip-1', 'prop-1', { title: 'Otra' }, 'user-3'),
    ).rejects.toThrow(ForbiddenException);
    expect(repository.update).not.toHaveBeenCalled();
  });
});
