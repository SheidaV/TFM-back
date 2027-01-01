import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class SearchPlacesDto {
  @ApiProperty({ example: 'Granada' })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  q!: string;

  @ApiPropertyOptional({
    enum: ['region', 'any'],
    description: 'region: ciudades y países; any: también sitios concretos',
  })
  @IsOptional()
  @IsIn(['region', 'any'])
  scope?: 'region' | 'any';

  @ApiPropertyOptional({ example: 37.1735 })
  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  lat?: number;

  @ApiPropertyOptional({ example: -3.5995 })
  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  lon?: number;
}
