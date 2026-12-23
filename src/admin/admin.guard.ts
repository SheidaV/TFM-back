import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { UserDto } from '../users/dto/user.dto.js';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest<{ user?: UserDto }>();
    if (!user?.is_admin) {
      throw new ForbiddenException('Solo para administradores');
    }
    return true;
  }
}
