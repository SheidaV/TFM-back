import { CreateUserDto } from './dto/create-user.dto.js';
import { UserDto } from './dto/user.dto.js';
import { User } from './entities/user.entity.js';

export class UserMapper {
  static toDto(user: User): UserDto {
    return {
      id: user.id,
      name: user.name,
      surname: user.surname,
      alias: user.alias,
      email: user.email,
      is_admin: user.is_admin,
      is_blocked: user.is_blocked,
    };
  }

  static toEntity(dto: CreateUserDto, passwordHash: string): Partial<User> {
    return {
      name: dto.name.trim(),
      surname: dto.surname.trim(),
      alias: dto.alias.trim(),
      email: dto.email.trim().toLowerCase(),
      password: passwordHash,
    };
  }
}
