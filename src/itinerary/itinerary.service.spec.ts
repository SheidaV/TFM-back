import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  ROLE_OWNER,
  ROLE_PARTICIPANT,
} from '../participants/entities/role.entity.js';
import { ParticipantsService } from '../participants/participants.service.js';
import { ProposalsService } from '../proposals/proposals.service.js';
import { TripsService } from '../trips/trips.service.js';
import { ItineraryRepository } from './itinerary.repository.js';
import { ItineraryService } from './itinerary.service.js';

const trip = (role: string) => ({
  id: 'trip-1',
  role,
  start_date: '2027-05-14',
  end_date: '2027-05-16',
});
const slot = { date: '2027-05-14', start_time: '10:00', end_time: '12:00' };
const savedDays = [
  {
    id: 'day-1',
    date: '2027-05-14',
    items: [
      {
        id: 'item-1',
        version: 2,
        proposal_id: 'p1',
        position: 0,
        start_time: '10:00',
        end_time: '12:00',
        end_date: '2027-05-15',
      },
    ],
  },
];

describe('ItineraryService', () => {
  let service: ItineraryService;
  const repository = {
    withTripLock: vi.fn(),
    updateItem: vi.fn(),
    findDays: vi.fn(),
    findOrCreateDay: vi.fn(),
    saveItem: vi.fn(),
    deleteItem: vi.fn(),
    reorder: vi.fn(),
  };
  const trips = { findOne: vi.fn() };
  const proposals = { findAll: vi.fn() };
  const participants = { getMembership: vi.fn() };
  const member = (roleId: number, canEdit: boolean) => ({
    role: { id: roleId },
    can_edit_itinerary: canEdit,
  });

  beforeEach(async () => {
    vi.resetAllMocks();
    repository.withTripLock.mockImplementation(
      (_id: string, work: (r: unknown, t: unknown) => Promise<void>) =>
        work(repository, trip('owner')),
    );
    repository.findDays.mockResolvedValue([]);
    repository.findOrCreateDay.mockResolvedValue({ id: 'day-1' });
    proposals.findAll.mockResolvedValue([{ id: 'p1', status: 'accepted' }]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ItineraryService,
        { provide: ItineraryRepository, useValue: repository },
        { provide: TripsService, useValue: trips },
        { provide: ProposalsService, useValue: proposals },
        { provide: ParticipantsService, useValue: participants },
      ],
    }).compile();

    service = module.get<ItineraryService>(ItineraryService);
  });

  it('a participant without permission cannot add, edit or remove activities', async () => {
    trips.findOne.mockResolvedValue(trip('participant'));
    participants.getMembership.mockResolvedValue(
      member(ROLE_PARTICIPANT, false),
    );

    await expect(
      service.add('trip-1', { proposal_id: 'p1', ...slot }, 'user-2'),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.update(
        'trip-1',
        'item-1',
        { version: 1, start_time: '11:00' },
        'user-2',
      ),
    ).rejects.toThrow(ForbiddenException);
    await expect(service.remove('trip-1', 'item-1', 'user-2')).rejects.toThrow(
      ForbiddenException,
    );
    expect(repository.saveItem).not.toHaveBeenCalled();
    expect(repository.updateItem).not.toHaveBeenCalled();
    expect(repository.deleteItem).not.toHaveBeenCalled();
  });

  it('the owner and participants with permission can add activities', async () => {
    trips.findOne.mockResolvedValue(trip('participant'));
    participants.getMembership.mockResolvedValue(
      member(ROLE_PARTICIPANT, true),
    );
    await service.add('trip-1', { proposal_id: 'p1', ...slot }, 'user-2');

    trips.findOne.mockResolvedValue(trip('owner'));
    participants.getMembership.mockResolvedValue(member(ROLE_OWNER, false));
    await service.add('trip-1', { proposal_id: 'p1', ...slot }, 'user-1');

    expect(repository.saveItem).toHaveBeenCalledTimes(2);
    expect(repository.saveItem).toHaveBeenCalledWith(
      expect.objectContaining({ proposal_id: 'p1', day_id: 'day-1' }),
    );
  });

  it('an activity can share the day with an accommodation', async () => {
    trips.findOne.mockResolvedValue(trip('owner'));
    participants.getMembership.mockResolvedValue(member(ROLE_OWNER, false));
    repository.findDays.mockResolvedValue(savedDays);
    const add = () =>
      service.add('trip-1', { proposal_id: 'p2', ...slot }, 'user-1');

    proposals.findAll.mockResolvedValue([
      { id: 'p1', type: 'activity' },
      { id: 'p2', type: 'activity' },
    ]);
    await expect(add()).rejects.toThrow('Se solapa');

    proposals.findAll.mockResolvedValue([
      { id: 'p1', type: 'accommodation' },
      { id: 'p2', type: 'activity' },
    ]);
    await add();
    expect(repository.saveItem).toHaveBeenCalledTimes(1);
  });

  it('keeps the end date when editing other fields and clears it on request', async () => {
    trips.findOne.mockResolvedValue(trip('owner'));
    participants.getMembership.mockResolvedValue(member(ROLE_OWNER, false));
    repository.findDays.mockResolvedValue(savedDays);

    await service.update(
      'trip-1',
      'item-1',
      { version: 2, start_time: '11:00' },
      'user-1',
    );
    expect(repository.updateItem).toHaveBeenLastCalledWith(
      'item-1',
      expect.objectContaining({ end_date: '2027-05-15', version: 3 }),
    );
    await service.update(
      'trip-1',
      'item-1',
      { version: 2, end_date: null },
      'user-1',
    );
    expect(repository.updateItem).toHaveBeenLastCalledWith(
      'item-1',
      expect.objectContaining({ end_date: null }),
    );
  });

  it('rejects an edit that started from an old version', async () => {
    trips.findOne.mockResolvedValue(trip('owner'));
    participants.getMembership.mockResolvedValue(member(ROLE_OWNER, false));
    repository.findDays.mockResolvedValue(savedDays);

    await expect(
      service.update(
        'trip-1',
        'item-1',
        { version: 1, start_time: '11:00' },
        'user-1',
      ),
    ).rejects.toThrow(ConflictException);
    expect(repository.updateItem).not.toHaveBeenCalled();
  });
});
