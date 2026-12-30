import { ApiProperty } from '@nestjs/swagger';

export class ItineraryProposalDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ example: 'activity' })
  type!: string;

  @ApiProperty({ nullable: true, type: String })
  location!: string | null;

  @ApiProperty({ nullable: true, type: Number, example: 37.176 })
  location_lat!: number | null;

  @ApiProperty({ nullable: true, type: Number, example: -3.588 })
  location_lon!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  cost!: number | null;

  @ApiProperty({ nullable: true, type: Number, example: 4.3 })
  average!: number | null;

  @ApiProperty()
  votes_count!: number;
}

export class ItineraryItemDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ description: 'Increases with every edit' })
  version!: number;

  @ApiProperty({ example: '10:00' })
  start_time!: string;

  @ApiProperty({ example: '12:30' })
  end_time!: string;

  @ApiProperty({
    example: '2027-05-15',
    nullable: true,
    type: String,
    description: 'Null when it ends the same day',
  })
  end_date!: string | null;

  @ApiProperty({ type: ItineraryProposalDto })
  proposal!: ItineraryProposalDto;
}

export class ItineraryDayDto {
  @ApiProperty({ example: '2027-05-14' })
  date!: string;

  @ApiProperty({
    description: 'Day left outside the trip after editing its dates',
  })
  outside_trip!: boolean;

  @ApiProperty({ type: [ItineraryItemDto] })
  items!: ItineraryItemDto[];
}

export class ItineraryDto {
  @ApiProperty({ description: 'Owner, or participant with can_edit_itinerary' })
  can_edit!: boolean;

  @ApiProperty({ type: [ItineraryDayDto] })
  days!: ItineraryDayDto[];

  @ApiProperty({
    type: [ItineraryProposalDto],
    description: 'Proposals not scheduled yet, best rated first',
  })
  available!: ItineraryProposalDto[];
}
