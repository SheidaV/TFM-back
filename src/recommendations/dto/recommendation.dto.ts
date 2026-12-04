import { ApiProperty } from '@nestjs/swagger';

export class CriterionDto {
  @ApiProperty({ enum: ['votes', 'interests', 'budget', 'diet'] })
  key!: string;

  @ApiProperty({ example: 0.4 })
  weight!: number;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: '0-1 (diet: points subtracted), null = no data',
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

  @ApiProperty({ example: 'accepted' })
  status!: string;

  @ApiProperty({
    example: 78,
    nullable: true,
    type: Number,
    description: '0-100, null = not enough data',
  })
  score!: number | null;

  @ApiProperty({
    example: 15,
    description: 'Points subtracted for diet restrictions',
  })
  penalty!: number;

  @ApiProperty({ type: [CriterionDto] })
  criteria!: CriterionDto[];
}
