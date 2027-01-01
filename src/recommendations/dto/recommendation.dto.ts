import { ApiProperty } from '@nestjs/swagger';

export class CriterionDto {
  @ApiProperty({ enum: ['votes', 'interests', 'budget'] })
  key!: string;

  @ApiProperty({ example: 0.4 })
  weight!: number;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: '0-1, null = no data',
  })
  value!: number | null;

  @ApiProperty({ example: '3 a favor y 1 en contra (grupo de 4)' })
  explanation!: string;
}

export class RecommendationDto {
  @ApiProperty()
  proposal_id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ example: 'restaurant' })
  type!: string;

  @ApiProperty({ nullable: true, type: String, example: 'Alhambra, Granada' })
  location!: string | null;

  @ApiProperty({ nullable: true, type: Number, example: 37.176 })
  location_lat!: number | null;

  @ApiProperty({ nullable: true, type: Number, example: -3.588 })
  location_lon!: number | null;

  @ApiProperty({
    example: 78,
    nullable: true,
    type: Number,
    description: '0-100, null = not enough data',
  })
  score!: number | null;

  @ApiProperty({
    description:
      'False if the restaurant may not suit a diet restriction of the group',
  })
  compatible!: boolean;

  @ApiProperty({ nullable: true, type: String })
  warning!: string | null;

  @ApiProperty({ type: [CriterionDto] })
  criteria!: CriterionDto[];
}
