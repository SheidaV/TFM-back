import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PlaceDto } from './dto/place.dto.js';
import { SearchPlacesDto } from './dto/search-places.dto.js';

interface GeoapifyResult {
  name?: string;
  address_line1?: string;
  city?: string;
  state?: string;
  country?: string;
  country_code?: string;
  category?: string;
  lat: number;
  lon: number;
  result_type: string;
}

const URL_AUTOCOMPLETE = 'https://api.geoapify.com/v1/geocode/autocomplete';
const MAX_RESULTS = 6;
const NEAR_METERS = 50000;
const SIGHTS = ['tourism', 'leisure', 'entertainment', 'natural'];
const countryNames = new Intl.DisplayNames(['es'], { type: 'region' });

@Injectable()
export class PlacesService {
  constructor(private readonly config: ConfigService) {}

  async search(query: SearchPlacesDto): Promise<PlaceDto[]> {
    const apiKey = this.config.get<string>('GEOAPIFY_API_KEY');
    if (!apiKey) {
      throw this.unavailable();
    }

    const base = {
      text: query.q,
      lang: 'es',
      format: 'json',
      limit: '20',
      apiKey,
    };
    const results =
      query.scope === 'any'
        ? await this.searchAny(base, query)
        : await this.request({ ...base, type: 'locality' });

    const places = results
      .filter((result) => result.result_type !== 'postcode')
      .map((result) => this.toDto(result));
    // city and county can have the same name
    return places
      .filter((p, i) => places.findIndex((x) => x.name === p.name) === i)
      .slice(0, MAX_RESULTS);
  }

  // places around the trip destination, or anywhere if there are none
  private async searchAny(
    base: Record<string, string>,
    { lat, lon }: SearchPlacesDto,
  ): Promise<GeoapifyResult[]> {
    if (lat === undefined || lon === undefined) {
      return this.request(base);
    }
    const near = {
      ...base,
      filter: `circle:${lon},${lat},${NEAR_METERS}`,
      bias: `proximity:${lon},${lat}`,
    };
    const found = (
      await Promise.all([
        this.request(near),
        this.request({ ...near, type: 'amenity' }),
      ])
    ).flat();
    return found.length > 0
      ? found.sort((a, b) => this.rank(a) - this.rank(b))
      : this.request(base);
  }

  // sights and areas first, then food, then the rest (shops, streets...)
  private rank({ category, result_type }: GeoapifyResult): number {
    const group = category?.split('.')[0];
    if (group === 'catering') {
      return 1;
    }
    const isArea = ['suburb', 'city'].includes(result_type);
    const isSight = group ? SIGHTS.includes(group) : result_type === 'amenity';
    return isArea || isSight ? 0 : 2;
  }

  private async request(
    params: Record<string, string>,
  ): Promise<GeoapifyResult[]> {
    try {
      const response = await fetch(
        `${URL_AUTOCOMPLETE}?${new URLSearchParams(params)}`,
        {
          signal: AbortSignal.timeout(5000),
        },
      );
      if (!response.ok) {
        throw new Error(`Geoapify ${response.status}`);
      }
      const body = (await response.json()) as { results: GeoapifyResult[] };
      return body.results;
    } catch {
      throw this.unavailable();
    }
  }

  // e.g. "Granada, Andalucía, España" without repeated parts
  private toDto(result: GeoapifyResult): PlaceDto {
    const parts = [
      result.name ?? result.address_line1,
      result.city,
      result.state,
      result.country_code
        ? countryNames.of(result.country_code.toUpperCase())
        : result.country,
    ].filter((part, i, all) => !!part && all.indexOf(part) === i);
    return {
      name: parts.join(', '),
      lat: result.lat,
      lon: result.lon,
      type: result.result_type,
    };
  }

  private unavailable() {
    return new ServiceUnavailableException(
      'El buscador de lugares no está disponible',
    );
  }
}
