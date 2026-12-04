import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class VoteDto {
  @ApiProperty({
    enum: [1, 3, 5],
    description: '1 = en contra, 3 = me da igual, 5 = a favor',
  })
  @IsIn([1, 3, 5])
  value!: number;
}
