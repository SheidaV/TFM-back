import { ApiProperty } from '@nestjs/swagger';

export class AdminTripDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  destination!: string;

  @ApiProperty()
  start_date!: string;

  @ApiProperty()
  end_date!: string;

  @ApiProperty()
  owner_alias!: string;

  @ApiProperty()
  owner_email!: string;

  @ApiProperty()
  participants_count!: number;

  @ApiProperty()
  proposals_count!: number;

  @ApiProperty()
  created_at!: Date;
}
