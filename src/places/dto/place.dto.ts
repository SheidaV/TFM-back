import { ApiProperty } from '@nestjs/swagger';

export class PlaceDto {
  @ApiProperty({ example: 'Granada, Andalucía, España' })
  name!: string;

  @ApiProperty({ example: 37.1735 })
  lat!: number;

  @ApiProperty({ example: -3.5995 })
  lon!: number;

  @ApiProperty({ example: 'city' })
  type!: string;
}
