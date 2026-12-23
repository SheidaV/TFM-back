import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AdminRepository } from './admin.repository.js';
import { AdminTripDto } from './dto/admin-trip.dto.js';
import { AdminUserDto } from './dto/admin-user.dto.js';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto.js';

@Injectable()
export class AdminService {
  constructor(private readonly adminRepository: AdminRepository) {}

  findUsers(search?: string): Promise<AdminUserDto[]> {
    return this.adminRepository.findUsers({ search });
  }

  findTrips(search?: string): Promise<AdminTripDto[]> {
    return this.adminRepository.findTrips(search);
  }

  async updateUser(
    adminId: string,
    userId: string,
    dto: UpdateAdminUserDto,
  ): Promise<AdminUserDto> {
    this.checkNotSelf(adminId, userId);
    if (!(await this.adminRepository.findUserById(userId))) {
      throw new NotFoundException('Usuario no encontrado');
    }

    await this.adminRepository.updateUser(userId, {
      ...(dto.is_admin !== undefined && { is_admin: dto.is_admin }),
      ...(dto.is_blocked !== undefined && { is_blocked: dto.is_blocked }),
    });
    const [user] = await this.adminRepository.findUsers({ id: userId });
    return user;
  }

  async removeUser(adminId: string, userId: string): Promise<void> {
    this.checkNotSelf(adminId, userId);
    if (!(await this.adminRepository.deleteUser(userId))) {
      throw new NotFoundException('Usuario no encontrado');
    }
  }

  async removeTrip(tripId: string): Promise<void> {
    if (!(await this.adminRepository.deleteTrip(tripId))) {
      throw new NotFoundException('Viaje no encontrado');
    }
  }

  private checkNotSelf(adminId: string, userId: string): void {
    if (adminId === userId) {
      throw new BadRequestException(
        'No puedes modificar ni eliminar tu propia cuenta desde la administración',
      );
    }
  }
}
