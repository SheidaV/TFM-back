import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ROLE_OWNER } from '../participants/entities/role.entity.js';
import { ParticipantsService } from '../participants/participants.service.js';
import { ProposalDto } from '../proposals/dto/proposal.dto.js';
import { ProposalsService } from '../proposals/proposals.service.js';
import { TripDto } from '../trips/dto/trip.dto.js';
import { TripsService } from '../trips/trips.service.js';
import { CreateItineraryItemDto } from './dto/create-itinerary-item.dto.js';
import {
  ItineraryDayDto,
  ItineraryDto,
  ItineraryProposalDto,
} from './dto/itinerary.dto.js';
import { UpdateItineraryItemDto } from './dto/update-itinerary-item.dto.js';
import { ItineraryDay } from './entities/itinerary-day.entity.js';
import { checkSlot, Slot } from './itinerary-slot.js';
import { ItineraryRepository } from './itinerary.repository.js';

interface ScheduledItem extends Slot {
  id: string;
  version: number;
  day_id: string;
  proposal_id: string;
}

@Injectable()
export class ItineraryService {
  constructor(
    private readonly itineraryRepository: ItineraryRepository,
    private readonly tripsService: TripsService,
    private readonly proposalsService: ProposalsService,
    private readonly participantsService: ParticipantsService,
  ) {}

  async get(tripId: string, userId: string): Promise<ItineraryDto> {
    const trip = await this.tripsService.findOne(tripId, userId);
    const [days, proposals, canEdit] = await Promise.all([
      this.itineraryRepository.findDays(tripId),
      this.proposalsService.findAll(tripId, userId),
      this.canEdit(tripId, userId),
    ]);
    return this.toDto(trip, days, proposals, canEdit);
  }

  async add(
    tripId: string,
    dto: CreateItineraryItemDto,
    userId: string,
  ): Promise<ItineraryDto> {
    await this.assertCanEdit(tripId, userId);
    const proposals = await this.proposalsService.findAll(tripId, userId);
    const proposal = proposals.find((p) => p.id === dto.proposal_id);
    if (!proposal) {
      throw new NotFoundException('Propuesta no encontrada');
    }

    await this.itineraryRepository.withTripLock(
      tripId,
      async (repository, trip) => {
        const scheduled = await this.scheduled(repository, tripId, proposals);
        if (scheduled.some((i) => i.proposal_id === dto.proposal_id)) {
          throw new ConflictException('Esa propuesta ya está en el itinerario');
        }
        checkSlot(
          {
            date: dto.date,
            start_time: dto.start_time,
            end_time: dto.end_time,
            end_date: dto.end_date,
            accommodation: proposal.type === 'accommodation',
          },
          trip,
          scheduled,
        );

        const day = await repository.findOrCreateDay(tripId, dto.date);
        await repository.saveItem({
          day_id: day.id,
          proposal_id: dto.proposal_id,
          start_time: dto.start_time,
          end_time: dto.end_time,
          end_date: this.endDate(dto),
          position: 0,
        });
        await repository.reorder(day.id);
      },
    );
    return this.get(tripId, userId);
  }

  async update(
    tripId: string,
    itemId: string,
    dto: UpdateItineraryItemDto,
    userId: string,
  ): Promise<ItineraryDto> {
    await this.assertCanEdit(tripId, userId);
    const proposals = await this.proposalsService.findAll(tripId, userId);
    await this.itineraryRepository.withTripLock(
      tripId,
      async (repository, trip) => {
        const scheduled = await this.scheduled(repository, tripId, proposals);
        const item = this.findItem(scheduled, itemId);
        if (item.version !== dto.version) {
          throw new ConflictException(
            'Otra persona ha cambiado esta actividad mientras la editabas',
          );
        }

        const slot: Slot = {
          date: dto.date ?? item.date,
          start_time: dto.start_time ?? item.start_time,
          end_time: dto.end_time ?? item.end_time,
          end_date: dto.end_date === undefined ? item.end_date : dto.end_date,
          accommodation: item.accommodation,
        };
        checkSlot(
          slot,
          trip,
          scheduled.filter((i) => i.id !== itemId),
        );

        const day = await repository.findOrCreateDay(tripId, slot.date);
        await repository.updateItem(itemId, {
          day_id: day.id,
          start_time: slot.start_time,
          end_time: slot.end_time,
          end_date: this.endDate(slot),
          version: item.version + 1,
        });
        await repository.reorder(day.id);
        if (day.id !== item.day_id) {
          await repository.reorder(item.day_id);
        }
      },
    );
    return this.get(tripId, userId);
  }

  async remove(
    tripId: string,
    itemId: string,
    userId: string,
  ): Promise<ItineraryDto> {
    await this.assertCanEdit(tripId, userId);
    await this.itineraryRepository.withTripLock(tripId, async (repository) => {
      const item = this.findItem(
        await this.scheduled(repository, tripId),
        itemId,
      );
      await repository.deleteItem(itemId);
      await repository.reorder(item.day_id);
    });
    return this.get(tripId, userId);
  }

  private findItem(scheduled: ScheduledItem[], itemId: string): ScheduledItem {
    const item = scheduled.find((i) => i.id === itemId);
    if (!item) {
      throw new NotFoundException('Actividad no encontrada en el itinerario');
    }
    return item;
  }

  private async assertCanEdit(tripId: string, userId: string): Promise<void> {
    await this.tripsService.findOne(tripId, userId);
    if (!(await this.canEdit(tripId, userId))) {
      throw new ForbiddenException(
        'Solo el organizador y quien tenga permiso pueden editar el itinerario',
      );
    }
  }

  // owner, or participant with can_edit_itinerary
  private async canEdit(tripId: string, userId: string): Promise<boolean> {
    const membership = await this.participantsService.getMembership(
      tripId,
      userId,
    );
    return membership.role.id === ROLE_OWNER || membership.can_edit_itinerary;
  }

  private async scheduled(
    repository: ItineraryRepository,
    tripId: string,
    proposals: ProposalDto[] = [],
  ): Promise<ScheduledItem[]> {
    const accommodations = new Set(
      proposals.filter((p) => p.type === 'accommodation').map((p) => p.id),
    );
    const days = await repository.findDays(tripId);
    return days.flatMap((day) =>
      day.items.map((item) => ({
        id: item.id,
        version: item.version,
        day_id: day.id,
        proposal_id: item.proposal_id,
        date: day.date,
        start_time: item.start_time,
        end_time: item.end_time,
        end_date: item.end_date,
        accommodation: accommodations.has(item.proposal_id),
      })),
    );
  }

  private endDate(slot: Slot): string | null {
    return slot.end_date && slot.end_date !== slot.date ? slot.end_date : null;
  }

  private toDto(
    trip: TripDto,
    days: ItineraryDay[],
    proposals: ProposalDto[],
    canEdit: boolean,
  ): ItineraryDto {
    const byId = new Map(proposals.map((p) => [p.id, p]));
    const scheduledIds = new Set(
      days.flatMap((d) => d.items.map((i) => i.proposal_id)),
    );

    // every date of the trip, plus saved days left outside it
    const dates = new Set(this.tripDates(trip.start_date, trip.end_date));
    for (const day of days) {
      if (day.items.length > 0) {
        dates.add(day.date);
      }
    }

    const result: ItineraryDayDto[] = [...dates].sort().map((date) => {
      const day = days.find((d) => d.date === date);
      const items = [...(day?.items ?? [])]
        .sort((a, b) => a.position - b.position)
        .filter((i) => byId.has(i.proposal_id))
        .map((i) => ({
          id: i.id,
          version: i.version,
          start_time: i.start_time,
          end_time: i.end_time,
          end_date: i.end_date,
          proposal: this.toProposal(byId.get(i.proposal_id)!),
        }));
      return {
        date,
        outside_trip: date < trip.start_date || date > trip.end_date,
        items,
      };
    });

    return {
      can_edit: canEdit,
      days: result,
      available: proposals
        .filter((p) => !scheduledIds.has(p.id))
        .sort((a, b) => (b.average ?? 0) - (a.average ?? 0))
        .map((p) => this.toProposal(p)),
    };
  }

  private toProposal(p: ProposalDto): ItineraryProposalDto {
    return {
      id: p.id,
      title: p.title,
      type: p.type,
      location: p.location,
      location_lat: p.location_lat,
      location_lon: p.location_lon,
      cost: p.cost,
      average: p.average,
      votes_count: p.votes_count,
    };
  }

  private tripDates(start: string, end: string): string[] {
    const dates: string[] = [];
    const current = new Date(`${start}T00:00:00Z`);
    const last = new Date(`${end}T00:00:00Z`);
    while (current <= last) {
      dates.push(current.toISOString().slice(0, 10));
      current.setUTCDate(current.getUTCDate() + 1);
    }
    return dates;
  }
}
