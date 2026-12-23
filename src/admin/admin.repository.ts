import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { TripParticipant } from '../participants/entities/trip-participant.entity.js';
import { Proposal } from '../proposals/entities/proposal.entity.js';
import { Trip } from '../trips/entities/trip.entity.js';
import { User } from '../users/entities/user.entity.js';
import { AdminTripDto } from './dto/admin-trip.dto.js';
import { AdminUserDto } from './dto/admin-user.dto.js';

@Injectable()
export class AdminRepository {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Trip)
    private readonly trips: Repository<Trip>,
  ) {}

  findUsers(filter: { search?: string; id?: string }): Promise<AdminUserDto[]> {
    const query = this.users
      .createQueryBuilder('account')
      .select('account.id', 'id')
      .addSelect('account.name', 'name')
      .addSelect('account.surname', 'surname')
      .addSelect('account.alias', 'alias')
      .addSelect('account.email', 'email')
      .addSelect('account.is_admin', 'is_admin')
      .addSelect('account.is_blocked', 'is_blocked')
      .addSelect('account.createdAt', 'created_at')
      .addSelect(
        (sub) =>
          sub
            .select('COUNT(*)::int')
            .from(TripParticipant, 'participant')
            .where('participant.user_id = account.id')
            .andWhere("participant.status = 'accepted'"),
        'trips_count',
      )
      .orderBy('created_at', 'DESC');

    if (filter.id) {
      query.where('account.id = :id', { id: filter.id });
    }
    if (filter.search) {
      this.matchAny(query, filter.search, [
        'account.name',
        'account.surname',
        'account.alias',
        'account.email',
      ]);
    }
    return query.getRawMany<AdminUserDto>();
  }

  findTrips(search?: string): Promise<AdminTripDto[]> {
    const query = this.trips
      .createQueryBuilder('trip')
      .innerJoin('trip.owner', 'owner')
      .select('trip.id', 'id')
      .addSelect('trip.name', 'name')
      .addSelect('trip.destination', 'destination')
      .addSelect("TO_CHAR(trip.start_date, 'YYYY-MM-DD')", 'start_date')
      .addSelect("TO_CHAR(trip.end_date, 'YYYY-MM-DD')", 'end_date')
      .addSelect('owner.alias', 'owner_alias')
      .addSelect('owner.email', 'owner_email')
      .addSelect('trip.createdAt', 'created_at')
      .addSelect(
        (sub) =>
          sub
            .select('COUNT(*)::int')
            .from(TripParticipant, 'participant')
            .where('participant.trip_id = trip.id')
            .andWhere("participant.status = 'accepted'"),
        'participants_count',
      )
      .addSelect(
        (sub) =>
          sub
            .select('COUNT(*)::int')
            .from(Proposal, 'proposal')
            .where('proposal.trip_id = trip.id'),
        'proposals_count',
      )
      .orderBy('created_at', 'DESC');

    if (search) {
      this.matchAny(query, search, [
        'trip.name',
        'trip.destination',
        'owner.alias',
        'owner.email',
      ]);
    }
    return query.getRawMany<AdminTripDto>();
  }

  findUserById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  async updateUser(id: string, data: Partial<User>): Promise<void> {
    await this.users.update(id, data);
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await this.users.delete(id);
    return (result.affected ?? 0) > 0;
  }

  async deleteTrip(id: string): Promise<boolean> {
    const result = await this.trips.delete(id);
    return (result.affected ?? 0) > 0;
  }

  private matchAny<T extends object>(
    query: SelectQueryBuilder<T>,
    search: string,
    columns: string[],
  ): void {
    const text = `%${search.trim().replace(/[\\%_]/g, '\\$&')}%`;
    query.andWhere(
      `(${columns.map((column) => `${column} ILIKE :text`).join(' OR ')})`,
      { text },
    );
  }
}
