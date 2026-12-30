import { ConflictException, Injectable } from '@nestjs/common';
import { ParticipantsService } from '../participants/participants.service.js';
import { GroupPreferencesDto } from './dto/group-preferences.dto.js';
import { PreferenceDto } from './dto/preference.dto.js';
import { UpdatePreferenceDto } from './dto/update-preference.dto.js';
import { Preference } from './entities/preference.entity.js';
import { UserPreference } from './entities/user-preference.entity.js';
import { PreferencesRepository } from './preferences.repository.js';

@Injectable()
export class PreferencesService {
  constructor(
    private readonly preferencesRepository: PreferencesRepository,
    private readonly participantsService: ParticipantsService,
  ) {}

  async findForGroup(
    tripId: string,
    userId: string,
  ): Promise<GroupPreferencesDto> {
    await this.participantsService.getMembership(tripId, userId);

    const [preferences, participants, profile] = await Promise.all([
      this.findEffective(tripId),
      this.participantsService.count(tripId),
      this.preferencesRepository.findProfile(userId),
    ]);
    const mine = preferences.find((p) => p.user_id === userId);

    return {
      mine: mine ? this.toDto(mine) : null,
      from_profile: !!mine && !('trip_id' in mine),
      has_profile: !!profile,
      responses: preferences.length,
      participants,
      food: this.countTags(preferences.map((p) => p.food)),
      activities: this.countTags(preferences.map((p) => p.activities)),
    };
  }

  async save(
    tripId: string,
    dto: UpdatePreferenceDto,
    userId: string,
  ): Promise<PreferenceDto> {
    await this.participantsService.getMembership(tripId, userId);

    // the first ones become the profile preferences, and the trip uses them
    if (!(await this.preferencesRepository.findProfile(userId))) {
      const profile = await this.saveProfile(dto, userId);
      await this.preferencesRepository.remove(tripId, userId);
      return profile;
    }
    const preference = await this.preferencesRepository.save(tripId, userId, {
      food: dto.food,
      activities: dto.activities,
    });
    return this.toDto(preference);
  }

  async useProfile(tripId: string, userId: string): Promise<void> {
    await this.participantsService.getMembership(tripId, userId);
    if (!(await this.preferencesRepository.findProfile(userId))) {
      throw new ConflictException('No tienes preferencias en tu perfil');
    }
    await this.preferencesRepository.remove(tripId, userId);
  }

  async findProfile(userId: string): Promise<PreferenceDto | null> {
    const profile = await this.preferencesRepository.findProfile(userId);
    return profile ? this.toDto(profile) : null;
  }

  async saveProfile(
    dto: UpdatePreferenceDto,
    userId: string,
  ): Promise<PreferenceDto> {
    const profile = await this.preferencesRepository.saveProfile(userId, {
      food: dto.food,
      activities: dto.activities,
    });
    return this.toDto(profile);
  }

  // activities of each person who has indicated some
  async activityLists(tripId: string): Promise<string[][]> {
    const preferences = await this.findEffective(tripId);
    return preferences.map((p) => p.activities).filter((a) => a.length > 0);
  }

  // food restrictions of each person who has indicated some
  async foodLists(tripId: string): Promise<string[][]> {
    const preferences = await this.findEffective(tripId);
    return preferences.map((p) => p.food).filter((f) => f.length > 0);
  }

  // the ones saved for the trip, or the profile ones of who has not changed them
  private async findEffective(
    tripId: string,
  ): Promise<(Preference | UserPreference)[]> {
    const [preferences, memberIds] = await Promise.all([
      this.preferencesRepository.findByTrip(tripId),
      this.participantsService.memberIds(tripId),
    ]);
    const customised = new Set(preferences.map((p) => p.user_id));
    const profiles = await this.preferencesRepository.findProfiles(
      memberIds.filter((id) => !customised.has(id)),
    );
    return [...preferences, ...profiles];
  }

  private countTags(lists: string[][]): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const tag of lists.flat()) {
      counts[tag] = (counts[tag] ?? 0) + 1;
    }
    return counts;
  }

  private toDto(preference: Preference | UserPreference): PreferenceDto {
    return {
      food: preference.food,
      activities: preference.activities,
      updated_at: preference.updatedAt,
    };
  }
}
