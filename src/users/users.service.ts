import { ConflictException, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserDto } from './dto/user.dto.js';
import { User } from './entities/user.entity.js';
import { UserMapper } from './user.mapper.js';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async register(dto: CreateUserDto): Promise<UserDto> {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.usersRepository.save(
      UserMapper.toEntity(dto, passwordHash),
    );
    return UserMapper.toDto(user);
  }

  async updateProfile(id: string, dto: UpdateUserDto): Promise<UserDto> {
    const data: Partial<User> = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.surname !== undefined) data.surname = dto.surname.trim();
    if (dto.alias !== undefined) {
      const other = await this.usersRepository.findByAlias(dto.alias);
      if (other && other.id !== id) {
        throw new ConflictException('Ya existe un usuario con ese alias');
      }
      data.alias = dto.alias.trim();
    }
    if (dto.email !== undefined) {
      const other = await this.usersRepository.findByEmail(dto.email);
      if (other && other.id !== id) {
        throw new ConflictException(
          'Ya existe un usuario con ese correo electrónico',
        );
      }
      data.email = dto.email.trim().toLowerCase();
    }
    if (dto.password) {
      data.password = await bcrypt.hash(dto.password, 10);
    }
    await this.usersRepository.update(id, data);
    return (await this.getUserById(id))!;
  }

  async getUserById(id: string): Promise<UserDto | null> {
    const user = await this.usersRepository.findById(id);
    return user ? UserMapper.toDto(user) : null;
  }

  async findByAliasOrEmail(identifier: string): Promise<User | null> {
    return identifier.includes('@')
      ? this.usersRepository.findByEmail(identifier)
      : this.usersRepository.findByAlias(identifier);
  }

  searchByAlias(prefix: string, excludedId: string): Promise<User[]> {
    return this.usersRepository.findByAliasPrefix(prefix, excludedId, 10);
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepository.findByEmailWithPassword(email);
  }
}
