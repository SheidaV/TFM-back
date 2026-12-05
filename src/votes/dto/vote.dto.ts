import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';

export class VoteDto {
  @ApiProperty({
    minimum: 1,
    maximum: 5,
    description: '1 = nada, 3 = neutral, 5 = mucho',
  })
  @IsInt()
  @Min(1)
  @Max(5)
  value!: number;
}
