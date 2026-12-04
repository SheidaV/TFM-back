// explainable score following table 8 of the report

export const WEIGHTS = {
  votes: 0.5,
  interests: 0.25,
  budget: 0.25,
} as const;

export const DIET_PENALTY = 15;

export type CriterionKey = keyof typeof WEIGHTS | 'diet';

export interface Criterion {
  key: CriterionKey;
  weight: number;
  value: number | null;
  explanation: string;
}

export interface ScoreInput {
  type: string;
  average: number | null;
  votes_count: number;
  activity_tags: string[];
  incompatible_diets: { tag: string; people: number }[];
  cost: number | null;
}

export interface ScoreContext {
  // activities of each person who has indicated some
  activityLists: string[][];
  dailyBudget: number | null;
}

export interface ScoreResult {
  // null = not enough data
  score: number | null;
  penalty: number;
  criteria: Criterion[];
}

const dietLabels: Record<string, string> = {
  vegetarian: 'vegetariana',
  vegan: 'vegana',
  gluten_free: 'sin gluten',
  lactose_free: 'sin lactosa',
  halal: 'halal',
  kosher: 'kosher',
};

export function scoreProposal(p: ScoreInput, ctx: ScoreContext): ScoreResult {
  const weighted = [
    votesCriterion(p),
    interestsCriterion(p, ctx),
    budgetCriterion(p, ctx),
  ];
  const diet = dietCriterion(p);
  const penalty = diet.value ?? 0;

  const available = weighted.filter((c) => c.value !== null);
  const totalWeight = available.reduce((sum, c) => sum + c.weight, 0);
  const score =
    totalWeight === 0
      ? null
      : Math.max(
          0,
          Math.round(
            (available.reduce((sum, c) => sum + c.weight * c.value!, 0) /
              totalWeight) *
              100,
          ) - penalty,
        );

  return { score, penalty, criteria: [...weighted, diet] };
}

function criterion(
  key: keyof typeof WEIGHTS,
  value: number | null,
  explanation: string,
): Criterion {
  return { key, weight: WEIGHTS[key], value, explanation };
}

// mean of the votes (1 to 5) on a 0-1 scale
function votesCriterion(p: ScoreInput): Criterion {
  if (p.average === null) {
    return criterion('votes', null, 'Todavía no tiene votos');
  }
  return criterion(
    'votes',
    (p.average - 1) / 4,
    `Media de ${String(p.average).replace('.', ',')} sobre 5 (${p.votes_count} ${p.votes_count === 1 ? 'voto' : 'votos'})`,
  );
}

// share of the people with interests whose interests match the proposal
function interestsCriterion(p: ScoreInput, ctx: ScoreContext): Criterion {
  const tags = new Set(p.activity_tags);
  if (p.type === 'restaurant') {
    tags.add('gastronomy');
  }
  if (tags.size === 0) {
    return criterion('interests', null, 'La propuesta no indica intereses');
  }
  if (ctx.activityLists.length === 0) {
    return criterion('interests', null, 'Nadie ha indicado sus intereses');
  }
  const matching = ctx.activityLists.filter((list) =>
    list.some((a) => tags.has(a)),
  ).length;
  return criterion(
    'interests',
    matching / ctx.activityLists.length,
    `Encaja con los intereses de ${matching} de ${ctx.activityLists.length} personas`,
  );
}

// full value up to the daily budget, 0 at twice the daily budget
function budgetCriterion(p: ScoreInput, ctx: ScoreContext): Criterion {
  if (p.cost === null) {
    return criterion('budget', null, 'Sin datos de coste');
  }
  if (!ctx.dailyBudget) {
    return criterion('budget', null, 'El viaje no tiene presupuesto');
  }
  const daily = ctx.dailyBudget;
  const value =
    p.cost <= daily ? 1 : Math.min(1, Math.max(0, 2 - p.cost / daily));
  return criterion(
    'budget',
    value,
    `${formatEuros(p.cost)} por persona; presupuesto diario ${formatEuros(daily)}`,
  );
}

// 15 points less for each person whose restriction is not covered
function dietCriterion(p: ScoreInput): Criterion {
  const people = p.incompatible_diets.reduce((sum, d) => sum + d.people, 0);
  if (p.type !== 'restaurant') {
    return {
      key: 'diet',
      weight: 0,
      value: null,
      explanation: 'No se aplica a actividades',
    };
  }
  if (people === 0) {
    return {
      key: 'diet',
      weight: 0,
      value: 0,
      explanation: 'Apto para todas las restricciones del grupo',
    };
  }
  const diets = p.incompatible_diets
    .map((d) => dietLabels[d.tag] ?? d.tag)
    .join(', ');
  return {
    key: 'diet',
    weight: 0,
    value: people * DIET_PENALTY,
    explanation: `No apto: ${diets} (${people} ${people === 1 ? 'persona' : 'personas'}), resta ${people * DIET_PENALTY} puntos`,
  };
}

function formatEuros(value: number): string {
  return `${Math.round(value * 100) / 100} €`.replace('.', ',');
}
