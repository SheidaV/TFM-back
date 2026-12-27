import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsUUID, Matches } from 'class-validator';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateItineraryItemDto {
  @ApiProperty()
  @IsUUID()
  proposal_id!: string;

  @ApiProperty({ example: '2027-05-14' })
  @IsDateString({ strict: true })
  date!: string;

  @ApiProperty({ example: '10:00' })
  @Matches(TIME, { message: 'start_time debe tener el formato HH:MM' })
  start_time!: string;

  @ApiProperty({ example: '12:30' })
  @Matches(TIME, { message: 'end_time debe tener el formato HH:MM' })
  end_time!: string;

  @ApiPropertyOptional({
    example: '2027-05-15',
    nullable: true,
    type: String,
    description: 'Solo si termina otro día',
  })
  @IsOptional()
  @IsDateString({ strict: true })
  end_date?: string | null;
}
