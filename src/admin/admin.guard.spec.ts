import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { AdminGuard } from './admin.guard.js';

function contextWith(user?: { is_admin: boolean }): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as ExecutionContext;
}

describe('AdminGuard', () => {
  const guard = new AdminGuard();

  it('lets an admin through', () => {
    expect(guard.canActivate(contextWith({ is_admin: true }))).toBe(true);
  });

  it('rejects a user who is not an admin with 403', () => {
    expect(() => guard.canActivate(contextWith({ is_admin: false }))).toThrow(
      ForbiddenException,
    );
  });
});
