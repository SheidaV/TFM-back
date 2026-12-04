import { Test, TestingModule } from '@nestjs/testing';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;
  const repository = { save: vi.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UsersRepository, useValue: repository },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('stores the password as a bcrypt hash, never in plain text', async () => {
    repository.save.mockImplementation((user) =>
      Promise.resolve({ id: 'u1', ...user }),
    );

    await service.register({
      name: 'Laura',
      surname: 'Love',
      alias: 'ada',
      birth_date: '1990-12-10',
      email: 'Laura@WePlanet.com',
      password: 'password123',
    });

    const saved = repository.save.mock.calls[0][0];
    expect(saved.password).not.toBe('password123');
    expect(saved.password).toMatch(/^\$2[aby]\$/);
  });
});
