import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { PlaceDto } from './dto/place.dto.js';
import { SearchPlacesDto } from './dto/search-places.dto.js';
import { PlacesService } from './places.service.js';

@ApiTags('Places')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@UseGuards(AuthGuard('jwt'))
@Controller('places')
export class PlacesController {
  constructor(private readonly placesService: PlacesService) {}

  @Get()
  @ApiOperation({ summary: 'Sugerencias de lugares (Geoapify)' })
  @ApiOkResponse({ type: [PlaceDto] })
  @ApiServiceUnavailableResponse({ description: 'Geoapify no responde' })
  search(@Query() query: SearchPlacesDto): Promise<PlaceDto[]> {
    return this.placesService.search(query);
  }
}
