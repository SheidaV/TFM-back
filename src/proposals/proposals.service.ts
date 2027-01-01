import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ROLE_OWNER } from '../participants/entities/role.entity.js';
import { TripParticipant } from '../participants/entities/trip-participant.entity.js';
import { ParticipantsService } from '../participants/participants.service.js';
import { PreferencesService } from '../preferences/preferences.service.js';
import { Vote } from '../votes/entities/vote.entity.js';
import { CreateProposalDto } from './dto/create-proposal.dto.js';
import { UpdateProposalDto } from './dto/update-proposal.dto.js';
import {
  IncompatibleDietDto,
  ProposalDto,
  ProposalVotes,
} from './dto/proposal.dto.js';
import { Proposal } from './entities/proposal.entity.js';
import { ProposalMapper } from './proposal.mapper.js';
import { ProposalsRepository } from './proposals.repository.js';

// data shared by all the proposals of a trip
interface TripContext {
  membership: TripParticipant;
  foodLists: string[][];
  participants: number;
  votes: Vote[];
}

// divided: someone rated 1-2 and someone 4-5, the mean hides the disagreement
export function isDivided(values: number[]): boolean {
  return values.some((v) => v <= 2) && values.some((v) => v >= 4);
}

@Injectable()
export class ProposalsService {
  constructor(
    private readonly proposalsRepository: ProposalsRepository,
    private readonly participantsService: ParticipantsService,
    private readonly preferencesService: PreferencesService,
  ) {}

  async findAll(tripId: string, userId: string): Promise<ProposalDto[]> {
    const context = await this.context(tripId, userId);
    const proposals = await this.proposalsRepository.findByTrip(tripId);
    return proposals.map((p) => this.toDto(p, context));
  }

  async findOne(
    tripId: string,
    id: string,
    userId: string,
  ): Promise<ProposalDto> {
    const context = await this.context(tripId, userId);
    const proposal = await this.proposalsRepository.findOne(tripId, id);
    if (!proposal) {
      throw new NotFoundException('Propuesta no encontrada');
    }
    return this.toDto(proposal, context);
  }

  async getTripId(id: string): Promise<string> {
    const proposal = await this.proposalsRepository.findById(id);
    if (!proposal) {
      throw new NotFoundException('Propuesta no encontrada');
    }
    return proposal.trip_id;
  }

  async create(
    tripId: string,
    dto: CreateProposalDto,
    userId: string,
  ): Promise<ProposalDto> {
    const context = await this.context(tripId, userId);
    const proposal = await this.proposalsRepository.create(
      ProposalMapper.toEntity(dto, tripId, userId),
    );
    return this.toDto(proposal, context);
  }

  async update(
    tripId: string,
    id: string,
    dto: UpdateProposalDto,
    userId: string,
  ): Promise<ProposalDto> {
    const context = await this.context(tripId, userId);
    const proposal = await this.proposalsRepository.findOne(tripId, id);
    if (!proposal) {
      throw new NotFoundException('Propuesta no encontrada');
    }
    if (proposal.created_by !== userId) {
      throw new ForbiddenException(
        'Solo quien creó la propuesta puede editarla',
      );
    }
    // accommodations follow other overlap rules
    const changesRules =
      dto.type !== undefined &&
      (dto.type === 'accommodation') !== (proposal.type === 'accommodation');
    if (changesRules && (await this.proposalsRepository.isScheduled(id))) {
      throw new ConflictException(
        'Quita la propuesta del itinerario antes de cambiar su tipo',
      );
    }
    const updated = await this.proposalsRepository.update(
      proposal,
      ProposalMapper.toUpdate(dto, proposal),
    );
    return this.toDto(updated, context);
  }

  async remove(tripId: string, id: string, userId: string): Promise<void> {
    const membership = await this.participantsService.getMembership(
      tripId,
      userId,
    );
    const proposal = await this.proposalsRepository.findOne(tripId, id);
    if (!proposal) {
      throw new NotFoundException('Propuesta no encontrada');
    }
    if (!this.canDelete(proposal, membership)) {
      throw new ForbiddenException(
        'Solo quien creó la propuesta o el organizador pueden eliminarla',
      );
    }
    await this.proposalsRepository.delete(id);
  }

  incompatibleDiets(
    proposal: Pick<Proposal, 'type' | 'diet_tags'>,
    foodLists: string[][],
  ): IncompatibleDietDto[] {
    const counts: Record<string, number> = {};
    for (const tag of this.missing(proposal, foodLists).flat()) {
      counts[tag] = (counts[tag] ?? 0) + 1;
    }
    return Object.entries(counts).map(([tag, people]) => ({ tag, people }));
  }

  // distinct people with some restriction the restaurant does not confirm
  affectedPeople(
    proposal: Pick<Proposal, 'type' | 'diet_tags'>,
    foodLists: string[][],
  ): number {
    return this.missing(proposal, foodLists).filter((m) => m.length > 0).length;
  }

  // per person, the tags the restaurant does not offer
  private missing(
    proposal: Pick<Proposal, 'type' | 'diet_tags'>,
    foodLists: string[][],
  ): string[][] {
    if (proposal.type !== 'restaurant') {
      return [];
    }
    const offers = (tag: string) =>
      proposal.diet_tags.includes(tag) ||
      (tag === 'vegetarian' && proposal.diet_tags.includes('vegan'));
    return foodLists.map((list) => list.filter((tag) => !offers(tag)));
  }

  private async context(tripId: string, userId: string): Promise<TripContext> {
    const membership = await this.participantsService.getMembership(
      tripId,
      userId,
    );
    const [foodLists, participants, votes] = await Promise.all([
      this.preferencesService.foodLists(tripId),
      this.participantsService.count(tripId),
      this.proposalsRepository.votesByTrip(tripId),
    ]);
    return { membership, foodLists, participants, votes };
  }

  private votesOf(proposal: Proposal, context: TripContext): ProposalVotes {
    const votes = context.votes.filter((v) => v.proposal_id === proposal.id);
    const average = votes.length
      ? Math.round(
          (votes.reduce((sum, v) => sum + v.value, 0) / votes.length) * 10,
        ) / 10
      : null;
    const mine = votes.find((v) => v.user_id === context.membership.user_id);

    return {
      votes_count: votes.length,
      average,
      my_vote: mine?.value ?? null,
      divided: isDivided(votes.map((v) => v.value)),
    };
  }

  private canDelete(proposal: Proposal, membership: TripParticipant): boolean {
    return (
      proposal.created_by === membership.user_id ||
      membership.role.id === ROLE_OWNER
    );
  }

  private toDto(proposal: Proposal, context: TripContext): ProposalDto {
    return ProposalMapper.toDto(
      proposal,
      this.canDelete(proposal, context.membership),
      proposal.created_by === context.membership.user_id,
      this.incompatibleDiets(proposal, context.foodLists),
      this.affectedPeople(proposal, context.foodLists),
      this.votesOf(proposal, context),
    );
  }
}
