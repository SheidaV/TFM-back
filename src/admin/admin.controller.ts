import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserDto } from '../users/dto/user.dto.js';
import { AdminGuard } from './admin.guard.js';
import { AdminService } from './admin.service.js';
import { AdminSearchDto } from './dto/admin-search.dto.js';
import { AdminTripDto } from './dto/admin-trip.dto.js';
import { AdminUserDto } from './dto/admin-user.dto.js';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto.js';

@ApiTags('Admin')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'No soy administrador' })
@UseGuards(AuthGuard('jwt'), AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  @ApiOperation({ summary: 'Listar los usuarios' })
  @ApiOkResponse({ type: [AdminUserDto] })
  findUsers(@Query() query: AdminSearchDto): Promise<AdminUserDto[]> {
    return this.adminService.findUsers(query.search);
  }

  @Patch('users/:id')
  @ApiOperation({
    summary: 'Gestionar los permisos de un usuario (administrador, bloqueo)',
  })
  @ApiOkResponse({ type: AdminUserDto })
  @ApiBadRequestResponse({
    description: 'No se puede cambiar la propia cuenta',
  })
  @ApiNotFoundResponse({ description: 'El usuario no existe' })
  updateUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAdminUserDto,
    @Req() req: { user: UserDto },
  ): Promise<AdminUserDto> {
    return this.adminService.updateUser(req.user.id, id, dto);
  }

  @Delete('users/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Eliminar un usuario y sus viajes' })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({
    description: 'No se puede eliminar la propia cuenta',
  })
  @ApiNotFoundResponse({ description: 'El usuario no existe' })
  removeUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: { user: UserDto },
  ): Promise<void> {
    return this.adminService.removeUser(req.user.id, id);
  }

  @Get('trips')
  @ApiOperation({ summary: 'Listar todos los viajes' })
  @ApiOkResponse({ type: [AdminTripDto] })
  findTrips(@Query() query: AdminSearchDto): Promise<AdminTripDto[]> {
    return this.adminService.findTrips(query.search);
  }

  @Delete('trips/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Eliminar un viaje' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'El viaje no existe' })
  removeTrip(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.adminService.removeTrip(id);
  }
}
