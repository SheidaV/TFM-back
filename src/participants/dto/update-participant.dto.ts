import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateParticipantDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  can_edit_itinerary!: boolean;
}
