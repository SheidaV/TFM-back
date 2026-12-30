import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Preference } from './entities/preference.entity.js';
import { UserPreference } from './entities/user-preference.entity.js';

type PreferenceData = Pick<Preference, 'food' | 'activities'>;

@Injectable()
export class PreferencesRepository {
  constructor(
    @InjectRepository(Preference)
    private readonly repository: Repository<Preference>,
    @InjectRepository(UserPreference)
    private readonly profileRepository: Repository<UserPreference>,
  ) {}

  findByTrip(tripId: string): Promise<Preference[]> {
    return this.repository.find({ where: { trip_id: tripId } });
  }

  async save(
    tripId: string,
    userId: string,
    data: PreferenceData,
  ): Promise<Preference> {
    await this.repository.upsert(
      { trip_id: tripId, user_id: userId, ...data },
      ['trip_id', 'user_id'],
    );
    return (await this.repository.findOne({
      where: { trip_id: tripId, user_id: userId },
    }))!;
  }

  async remove(tripId: string, userId: string): Promise<void> {
    await this.repository.delete({ trip_id: tripId, user_id: userId });
  }

  findProfiles(userIds: string[]): Promise<UserPreference[]> {
    return this.profileRepository.find({ where: { user_id: In(userIds) } });
  }

  findProfile(userId: string): Promise<UserPreference | null> {
    return this.profileRepository.findOne({ where: { user_id: userId } });
  }

  async saveProfile(
    userId: string,
    data: PreferenceData,
  ): Promise<UserPreference> {
    await this.profileRepository.upsert({ user_id: userId, ...data }, [
      'user_id',
    ]);
    return (await this.findProfile(userId))!;
  }
}
