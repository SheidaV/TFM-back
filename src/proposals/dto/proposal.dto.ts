import { ApiProperty } from '@nestjs/swagger';

export interface ProposalVotes {
  votes_count: number;
  average: number | null;
  my_vote: number | null;
  divided: boolean;
}

export class ProposalCreatorDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  surname!: string;

  @ApiProperty()
  alias!: string;
}

export class IncompatibleDietDto {
  @ApiProperty({ example: 'vegan' })
  tag!: string;

  @ApiProperty({
    example: 2,
    description: 'People in the group with this restriction',
  })
  people!: number;
}

export class ProposalDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: 'restaurant' })
  type!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ nullable: true, type: String })
  description!: string | null;

  @ApiProperty({ nullable: true, type: Number })
  cost!: number | null;

  @ApiProperty({ nullable: true, type: String })
  location!: string | null;

  @ApiProperty({ nullable: true, type: Number })
  location_lat!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  location_lon!: number | null;

  @ApiProperty({ type: [String] })
  diet_tags!: string[];

  @ApiProperty({ type: [String] })
  activity_tags!: string[];

  @ApiProperty({ type: ProposalCreatorDto })
  created_by!: ProposalCreatorDto;

  @ApiProperty()
  created_at!: Date;

  @ApiProperty({ description: 'Creator or trip owner' })
  can_delete!: boolean;

  @ApiProperty({ description: 'Only the creator' })
  can_edit!: boolean;

  @ApiProperty({ type: [IncompatibleDietDto] })
  incompatible_diets!: IncompatibleDietDto[];

  @ApiProperty({
    description: 'Distinct people with some restriction not confirmed',
  })
  affected_people!: number;

  @ApiProperty()
  votes_count!: number;

  @ApiProperty({
    nullable: true,
    type: Number,
    example: 4.3,
    description: 'Mean from 1 to 5',
  })
  average!: number | null;

  @ApiProperty({ nullable: true, minimum: 1, maximum: 5, type: Number })
  my_vote!: number | null;

  @ApiProperty({ description: 'Votes on both ends of the scale' })
  divided!: boolean;
}
