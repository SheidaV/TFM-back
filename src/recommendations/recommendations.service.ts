import { Injectable } from '@nestjs/common';
import { PreferencesService } from '../preferences/preferences.service.js';
import { ProposalsService } from '../proposals/proposals.service.js';
import { TripsService } from '../trips/trips.service.js';
import { RecommendationDto } from './dto/recommendation.dto.js';
import { ScoreContext, scoreProposal } from './recommendation-score.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// calculated on every request, never stored
@Injectable()
export class RecommendationsService {
  constructor(
    private readonly tripsService: TripsService,
    private readonly proposalsService: ProposalsService,
    private readonly preferencesService: PreferencesService,
  ) {}

  async findAll(tripId: string, userId: string): Promise<RecommendationDto[]> {
    const trip = await this.tripsService.findOne(tripId, userId);
    const [proposals, activityLists] = await Promise.all([
      this.proposalsService.findAll(tripId, userId),
      this.preferencesService.activityLists(tripId),
    ]);

    const days =
      Math.round(
        (Date.parse(trip.end_date) - Date.parse(trip.start_date)) / DAY_MS,
      ) + 1;
    const context: ScoreContext = {
      activityLists,
      dailyBudget: trip.budget ? trip.budget / days : null,
    };

    return proposals
      .map((p) => {
        const { score, compatible, warning, criteria } = scoreProposal(
          p,
          context,
        );
        return {
          proposal_id: p.id,
          title: p.title,
          type: p.type,
          location: p.location,
          location_lat: p.location_lat,
          location_lon: p.location_lon,
          score,
          compatible,
          warning,
          criteria,
        };
      })
      .sort(
        // compatible ones first, then by score
        (a, b) =>
          Number(b.compatible) - Number(a.compatible) ||
          (b.score ?? -1) - (a.score ?? -1),
      );
  }
}
