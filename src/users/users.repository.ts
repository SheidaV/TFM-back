import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity.js';

@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {}

  save(data: Partial<User>): Promise<User> {
    return this.repository.save(this.repository.create(data));
  }

  async update(id: string, data: Partial<User>): Promise<void> {
    await this.repository.update(id, data);
  }

  findById(id: string): Promise<User | null> {
    return this.repository.findOne({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.repository.findOne({
      where: { email: email.trim().toLowerCase() },
    });
  }

  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.repository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email: email.trim().toLowerCase() })
      .getOne();
  }

  // case insensitive
  findByAlias(alias: string): Promise<User | null> {
    return this.repository
      .createQueryBuilder('user')
      .where('LOWER(user.alias) = LOWER(:alias)', { alias: alias.trim() })
      .getOne();
  }

  findByAliasPrefix(
    prefix: string,
    excludedId: string,
    limit: number,
  ): Promise<User[]> {
    return this.repository
      .createQueryBuilder('user')
      .select(['user.id', 'user.alias'])
      .where('starts_with(LOWER(user.alias), LOWER(:prefix))', { prefix })
      .andWhere('user.id <> :excludedId', { excludedId })
      .orderBy('user.alias')
      .limit(limit)
      .getMany();
  }
}
