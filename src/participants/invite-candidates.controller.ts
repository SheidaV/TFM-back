import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserDto } from '../users/dto/user.dto.js';
import {
  InviteCandidateDto,
  InviteCandidatesQueryDto,
} from './dto/invite-candidate.dto.js';
import { ParticipantsService } from './participants.service.js';

@ApiTags('Participants')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiNotFoundResponse({ description: 'El viaje no existe o no participo en él' })
@UseGuards(AuthGuard('jwt'))
@Controller('trips/:tripId/invite-candidates')
export class InviteCandidatesController {
  constructor(private readonly participantsService: ParticipantsService) {}

  @Get()
  @ApiOperation({
    summary: 'Buscar a quién invitar por el alias (solo el propietario)',
  })
  @ApiOkResponse({ type: [InviteCandidateDto] })
  @ApiBadRequestResponse({ description: 'Menos de dos caracteres' })
  @ApiForbiddenResponse({ description: 'No soy el propietario' })
  find(
    @Param('tripId', ParseUUIDPipe) tripId: string,
    @Query() query: InviteCandidatesQueryDto,
    @Req() req: { user: UserDto },
  ): Promise<InviteCandidateDto[]> {
    return this.participantsService.inviteCandidates(
      tripId,
      query.q,
      req.user.id,
    );
  }
}
