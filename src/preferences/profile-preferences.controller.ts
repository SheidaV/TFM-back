import { Body, Controller, Get, Put, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserDto } from '../users/dto/user.dto.js';
import { PreferenceDto } from './dto/preference.dto.js';
import { UpdatePreferenceDto } from './dto/update-preference.dto.js';
import { PreferencesService } from './preferences.service.js';

@ApiTags('Preferences')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@UseGuards(AuthGuard('jwt'))
@Controller('users/me/preferences')
export class ProfilePreferencesController {
  constructor(private readonly preferencesService: PreferencesService) {}

  @Get()
  @ApiOperation({
    summary: 'Preferencias de mi perfil (vacío si aún no las he indicado)',
  })
  @ApiOkResponse({ type: PreferenceDto })
  find(@Req() req: { user: UserDto }): Promise<PreferenceDto | null> {
    return this.preferencesService.findProfile(req.user.id);
  }

  @Put()
  @ApiOperation({
    summary: 'Guardar las preferencias de mi perfil',
  })
  @ApiOkResponse({ type: PreferenceDto })
  @ApiBadRequestResponse({ description: 'Alguna opción no es válida' })
  save(
    @Body() dto: UpdatePreferenceDto,
    @Req() req: { user: UserDto },
  ): Promise<PreferenceDto> {
    return this.preferencesService.saveProfile(dto, req.user.id);
  }
}
