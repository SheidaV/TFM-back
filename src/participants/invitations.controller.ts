import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserDto } from '../users/dto/user.dto.js';
import { InvitationDto } from './dto/invitation.dto.js';
import { ParticipantsService } from './participants.service.js';

@ApiTags('Invitations')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@UseGuards(AuthGuard('jwt'))
@Controller('invitations')
export class InvitationsController {
  constructor(private readonly participantsService: ParticipantsService) {}

  @Get()
  @ApiOperation({ summary: 'Mis invitaciones pendientes' })
  @ApiOkResponse({ type: [InvitationDto] })
  findAll(@Req() req: { user: UserDto }): Promise<InvitationDto[]> {
    return this.participantsService.pendingInvitations(req.user.id);
  }

  @Post(':tripId/accept')
  @HttpCode(204)
  @ApiOperation({ summary: 'Aceptar una invitación' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({
    description: 'No hay ninguna invitación pendiente a ese viaje',
  })
  accept(
    @Param('tripId', ParseUUIDPipe) tripId: string,
    @Req() req: { user: UserDto },
  ): Promise<void> {
    return this.participantsService.acceptInvitation(tripId, req.user.id);
  }

  @Delete(':tripId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Rechazar una invitación' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({
    description: 'No hay ninguna invitación pendiente a ese viaje',
  })
  reject(
    @Param('tripId', ParseUUIDPipe) tripId: string,
    @Req() req: { user: UserDto },
  ): Promise<void> {
    return this.participantsService.rejectInvitation(tripId, req.user.id);
  }
}
