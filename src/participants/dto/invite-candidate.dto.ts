import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class InviteCandidatesQueryDto {
  @ApiProperty({ example: 'mar', description: 'Principio del alias' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  q!: string;
}

export class InviteCandidateDto {
  @ApiProperty({ example: 'marta' })
  alias!: string;

  @ApiProperty({ enum: ['available', 'pending', 'accepted'] })
  status!: 'available' | 'pending' | 'accepted';
}
