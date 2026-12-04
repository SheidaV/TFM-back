import { proposalStatus } from '../proposals/proposals.service.js';

describe('proposalStatus', () => {
  it('accepted when half of the group has voted with a mean of 3.5 or more', () => {
    expect(proposalStatus(4, 2, 4)).toBe('accepted');
  });

  it('pending while fewer than half have voted, even with a good mean', () => {
    expect(proposalStatus(5, 1, 4)).toBe('pending');
  });

  it('rejected when everyone has voted and the mean is lower than 3.5', () => {
    expect(proposalStatus(3, 4, 4)).toBe('rejected');
  });
});
