import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';
import { CreateItineraryItemDto } from './create-itinerary-item.dto.js';

export class UpdateItineraryItemDto extends PartialType(
  OmitType(CreateItineraryItemDto, ['proposal_id'] as const),
) {
  @ApiProperty({
    example: 1,
    description: 'Versión de la actividad que se empezó a editar',
  })
  @IsInt()
  @Min(1)
  version!: number;
}
