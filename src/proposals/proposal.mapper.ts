import { CreateProposalDto } from './dto/create-proposal.dto.js';
import { UpdateProposalDto } from './dto/update-proposal.dto.js';
import {
  IncompatibleDietDto,
  ProposalDto,
  ProposalVotes,
} from './dto/proposal.dto.js';
import { Proposal, ProposalType } from './entities/proposal.entity.js';

export class ProposalMapper {
  static toDto(
    proposal: Proposal,
    canDelete: boolean,
    canEdit: boolean,
    incompatibleDiets: IncompatibleDietDto[],
    affectedPeople: number,
    votes: ProposalVotes,
  ): ProposalDto {
    return {
      id: proposal.id,
      type: proposal.type,
      title: proposal.title,
      description: proposal.description,
      cost: proposal.cost,
      location: proposal.location,
      location_lat: proposal.location_lat,
      location_lon: proposal.location_lon,
      diet_tags: proposal.diet_tags,
      activity_tags: proposal.activity_tags,
      created_by: {
        id: proposal.creator.id,
        name: proposal.creator.name,
        surname: proposal.creator.surname,
        alias: proposal.creator.alias,
      },
      created_at: proposal.createdAt,
      can_delete: canDelete,
      can_edit: canEdit,
      incompatible_diets: incompatibleDiets,
      affected_people: affectedPeople,
      ...votes,
    };
  }

  static toEntity(
    dto: CreateProposalDto,
    tripId: string,
    userId: string,
  ): Partial<Proposal> {
    const type = dto.type as ProposalType;
    return {
      trip_id: tripId,
      created_by: userId,
      type,
      title: dto.title.trim(),
      description: dto.description?.trim() || null,
      cost: dto.cost ?? null,
      location: dto.location?.trim() || null,
      location_lat: dto.location_lat ?? null,
      location_lon: dto.location_lon ?? null,
      // diet tags for restaurants
      diet_tags: type === 'restaurant' ? (dto.diet_tags ?? []) : [],
      activity_tags: type === 'accommodation' ? [] : (dto.activity_tags ?? []),
    };
  }

  // fields left out keep their value
  static toUpdate(
    dto: UpdateProposalDto,
    current: Proposal,
  ): Partial<Proposal> {
    return ProposalMapper.toEntity(
      {
        type: dto.type ?? current.type,
        title: dto.title ?? current.title,
        description:
          dto.description !== undefined ? dto.description : current.description,
        cost: dto.cost !== undefined ? dto.cost : current.cost,
        location: dto.location !== undefined ? dto.location : current.location,
        location_lat:
          dto.location_lat !== undefined
            ? dto.location_lat
            : current.location_lat,
        location_lon:
          dto.location_lon !== undefined
            ? dto.location_lon
            : current.location_lon,
        diet_tags: dto.diet_tags ?? current.diet_tags,
        activity_tags: dto.activity_tags ?? current.activity_tags,
      },
      current.trip_id,
      current.created_by,
    );
  }
}
