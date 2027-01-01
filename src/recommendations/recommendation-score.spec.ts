import {
  ScoreContext,
  ScoreInput,
  scoreProposal,
} from './recommendation-score.js';

const proposal: ScoreInput = {
  type: 'activity',
  average: null,
  votes_count: 0,
  divided: false,
  activity_tags: [],
  incompatible_diets: [],
  cost: null,
};
const context: ScoreContext = { activityLists: [], dailyBudget: 100 };

describe('scoreProposal', () => {
  it('leaves out criteria without data', () => {
    expect(scoreProposal(proposal, context).score).toBeNull();
    expect(
      scoreProposal({ ...proposal, average: 5, votes_count: 3 }, context).score,
    ).toBe(100);
  });

  it('uses the price per night of an accommodation', () => {
    const result = scoreProposal(
      { ...proposal, type: 'accommodation', cost: 150 },
      context,
    );
    expect(result.score).toBe(50);
    expect(result.criteria.at(-1)?.explanation).toContain(
      'por persona y noche',
    );
  });

  it('a restaurant that does not confirm a diet is not compatible', () => {
    const result = scoreProposal(
      {
        ...proposal,
        type: 'restaurant',
        average: 5,
        votes_count: 4,
        incompatible_diets: [{ tag: 'gluten_free', people: 1 }],
      },
      context,
    );
    expect(result.compatible).toBe(false);
    expect(result.warning).toContain('Contacta con el establecimiento');
  });
});
