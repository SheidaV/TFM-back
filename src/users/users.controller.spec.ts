import { Test, TestingModule } from '@nestjs/testing';
import { ExistUserAliasPipe } from './pipes/exist-user-alias.pipe.js';
import { ExistUserEmailPipe } from './pipes/exist-user-email.pipe.js';
import { UsersController } from './users.controller.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

describe('UsersController', () => {
  let controller: UsersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useValue: {} },
        { provide: UsersRepository, useValue: {} },
        ExistUserAliasPipe,
        ExistUserEmailPipe,
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
