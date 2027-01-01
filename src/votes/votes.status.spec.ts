import { isDivided } from '../proposals/proposals.service.js';

describe('isDivided', () => {
  it('a 1 and a 5 are divided opinions, although the mean is 3', () => {
    expect(isDivided([1, 5])).toBe(true);
  });
});
