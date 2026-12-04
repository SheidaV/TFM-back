import {
  ScoreContext,
  ScoreInput,
  scoreProposal,
} from './recommendation-score.js';

const proposal: ScoreInput = {
  type: 'activity',
  average: null,
  votes_count: 0,
  activity_tags: [],
  incompatible_diets: [],
  cost: null,
};
const context: ScoreContext = { activityLists: [], dailyBudget: 100 };

describe('scoreProposal', () => {
  it('without data for any criterion there is no score', () => {
    expect(scoreProposal(proposal, context).score).toBeNull();
  });

  it('criteria without data are left out and their weight is shared', () => {
    // only votes have data: everyone gave 5 stars
    const result = scoreProposal(
      { ...proposal, average: 5, votes_count: 3 },
      context,
    );
    expect(result.score).toBe(100);
  });

  it('a restaurant not suitable for someone loses 15 points per person', () => {
    const restaurant = {
      ...proposal,
      type: 'restaurant',
      average: 5,
      votes_count: 3,
    };
    const ok = scoreProposal(restaurant, context);
    const notOk = scoreProposal(
      {
        ...restaurant,
        incompatible_diets: [{ tag: 'gluten_free', people: 2 }],
      },
      context,
    );
    expect(ok.score! - notOk.score!).toBe(30);
    expect(notOk.penalty).toBe(30);
  });
});
