import { ApiProperty } from '@nestjs/swagger';

export class AdminUserDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  surname!: string;

  @ApiProperty()
  alias!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  is_admin!: boolean;

  @ApiProperty()
  is_blocked!: boolean;

  @ApiProperty({ description: 'Viajes en los que participa' })
  trips_count!: number;

  @ApiProperty()
  created_at!: Date;
}
