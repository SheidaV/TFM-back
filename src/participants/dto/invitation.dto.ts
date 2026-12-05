import { ApiProperty } from '@nestjs/swagger';

export class InvitationDto {
  @ApiProperty()
  trip_id!: string;

  @ApiProperty()
  trip_name!: string;

  @ApiProperty()
  destination!: string;

  @ApiProperty()
  start_date!: string;

  @ApiProperty()
  end_date!: string;

  @ApiProperty({ example: 'Ana García' })
  invited_by!: string;
}
