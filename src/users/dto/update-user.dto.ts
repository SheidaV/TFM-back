import { PartialType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto.js';

// every field is optional; the password only changes if it is sent
export class UpdateUserDto extends PartialType(CreateUserDto) {}
