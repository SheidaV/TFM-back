import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service.js';
import { InviteCandidateDto } from './dto/invite-candidate.dto.js';
import { InvitationDto } from './dto/invitation.dto.js';
import { ParticipantDto } from './dto/participant.dto.js';
import { ROLE_OWNER } from './entities/role.entity.js';
import { TripParticipant } from './entities/trip-participant.entity.js';
import { ParticipantMapper } from './participant.mapper.js';
import { ParticipantsRepository } from './participants.repository.js';

@Injectable()
export class ParticipantsService {
  constructor(
    private readonly participantsRepository: ParticipantsRepository,
    private readonly usersService: UsersService,
  ) {}

  async findAll(tripId: string, userId: string): Promise<ParticipantDto[]> {
    await this.getMembership(tripId, userId);
    const participants = await this.participantsRepository.findByTrip(tripId);
    return participants.map((p) => ParticipantMapper.toDto(p));
  }

  async inviteCandidates(
    tripId: string,
    prefix: string,
    userId: string,
  ): Promise<InviteCandidateDto[]> {
    const membership = await this.getMembership(tripId, userId);
    if (membership.role.id !== ROLE_OWNER) {
      throw new ForbiddenException('Solo el propietario puede invitar');
    }
    const [users, participants] = await Promise.all([
      this.usersService.searchByAlias(prefix, userId),
      this.participantsRepository.findByTrip(tripId),
    ]);
    const statuses = new Map(participants.map((p) => [p.user_id, p.status]));
    return users.map((user) => ({
      alias: user.alias,
      status: statuses.get(user.id) ?? 'available',
    }));
  }

  async invite(
    tripId: string,
    identifier: string,
    userId: string,
  ): Promise<ParticipantDto> {
    const membership = await this.getMembership(tripId, userId);
    if (membership.role.id !== ROLE_OWNER) {
      throw new ForbiddenException('Solo el propietario puede invitar');
    }

    const user = await this.usersService.findByAliasOrEmail(identifier.trim());
    if (!user) {
      throw new NotFoundException(
        'No hay ningún usuario con ese alias o correo',
      );
    }
    const existing = await this.participantsRepository.findOne(tripId, user.id);
    if (existing) {
      throw new ConflictException(
        existing.status === 'pending'
          ? 'Esa persona ya tiene una invitación pendiente'
          : 'Esa persona ya está en el viaje',
      );
    }

    const participant = await this.participantsRepository.add(tripId, user.id);
    return ParticipantMapper.toDto(participant);
  }

  async update(
    tripId: string,
    targetUserId: string,
    canEdit: boolean,
    userId: string,
  ): Promise<ParticipantDto> {
    const membership = await this.getMembership(tripId, userId);
    if (membership.role.id !== ROLE_OWNER) {
      throw new ForbiddenException(
        'Solo el propietario puede cambiar los permisos',
      );
    }
    const target = await this.participantsRepository.findOne(
      tripId,
      targetUserId,
    );
    if (!target) {
      throw new NotFoundException('Esa persona no está en el viaje');
    }
    if (target.role.id === ROLE_OWNER) {
      throw new BadRequestException(
        'El propietario siempre puede editar el itinerario',
      );
    }
    const updated = await this.participantsRepository.setCanEditItinerary(
      tripId,
      targetUserId,
      canEdit,
    );
    return ParticipantMapper.toDto(updated);
  }

  // owner removes someone, or a participant leaves the trip
  async remove(
    tripId: string,
    targetUserId: string,
    userId: string,
  ): Promise<void> {
    const membership = await this.getMembership(tripId, userId);
    const isOwner = membership.role.id === ROLE_OWNER;

    if (!isOwner && targetUserId !== userId) {
      throw new ForbiddenException(
        'Solo el propietario puede quitar participantes',
      );
    }
    if (isOwner && targetUserId === userId) {
      throw new BadRequestException(
        'El propietario no puede salir del viaje; puede eliminarlo',
      );
    }

    const target = await this.participantsRepository.findOne(
      tripId,
      targetUserId,
    );
    if (!target) {
      throw new NotFoundException('Esa persona no está en el viaje');
    }

    await this.participantsRepository.remove(tripId, targetUserId);
  }

  async memberIds(tripId: string): Promise<string[]> {
    const participants = await this.participantsRepository.findByTrip(tripId);
    return participants
      .filter((p) => p.status === 'accepted')
      .map((p) => p.user_id);
  }

  async count(tripId: string): Promise<number> {
    return (await this.memberIds(tripId)).length;
  }

  async pendingInvitations(userId: string): Promise<InvitationDto[]> {
    const pending = await this.participantsRepository.findPendingByUser(userId);
    return pending.map((p) => ({
      trip_id: p.trip_id,
      trip_name: p.trip.name,
      destination: p.trip.destination,
      start_date: p.trip.start_date,
      end_date: p.trip.end_date,
      invited_by: `${p.trip.owner.name} ${p.trip.owner.surname}`,
    }));
  }

  async acceptInvitation(tripId: string, userId: string): Promise<void> {
    await this.getInvitation(tripId, userId);
    await this.participantsRepository.accept(tripId, userId);
  }

  async rejectInvitation(tripId: string, userId: string): Promise<void> {
    await this.getInvitation(tripId, userId);
    await this.participantsRepository.remove(tripId, userId);
  }

  private async getInvitation(
    tripId: string,
    userId: string,
  ): Promise<TripParticipant> {
    const invitation = await this.participantsRepository.findOne(
      tripId,
      userId,
    );
    if (!invitation || invitation.status !== 'pending') {
      throw new NotFoundException('Invitación no encontrada');
    }
    return invitation;
  }

  // error NotFoundException
  async getMembership(
    tripId: string,
    userId: string,
  ): Promise<TripParticipant> {
    const membership = await this.participantsRepository.findOne(
      tripId,
      userId,
    );
    if (!membership || membership.status !== 'accepted') {
      throw new NotFoundException('Viaje no encontrado');
    }
    return membership;
  }
}
