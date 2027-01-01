import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlacesService } from './places.service.js';

const service = (key?: string) =>
  new PlacesService({ get: () => key } as unknown as ConfigService);
const answer = (results: object[], status = 200) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() =>
      Promise.resolve(new Response(JSON.stringify({ results }), { status })),
    );

describe('PlacesService', () => {
  afterEach(() => vi.restoreAllMocks());

  it('builds the name without repeated parts and skips postcodes and duplicates', async () => {
    const granada = {
      address_line1: 'Granada',
      city: 'Granada',
      state: 'Andalucía',
      country: 'España',
      lat: 37.17,
      lon: -3.6,
    };
    const fetchMock = answer([
      { ...granada, result_type: 'city' },
      { ...granada, result_type: 'county' },
      { ...granada, address_line1: '18001', result_type: 'postcode' },
    ]);

    const places = await service('key').search({ q: 'Gran' });

    expect(places).toEqual([
      {
        name: 'Granada, Andalucía, España',
        lat: 37.17,
        lon: -3.6,
        type: 'city',
      },
    ]);
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.searchParams.get('type')).toBe('locality');
  });

  it('looks around the destination and puts sights before shops', async () => {
    const place = { city: 'Granada', country_code: 'es', lat: 1, lon: 2 };
    const fetchMock = answer([
      {
        ...place,
        name: 'Bazar',
        category: 'commercial.discount_store',
        result_type: 'amenity',
      },
      { ...place, name: 'Alhambra y Generalife', result_type: 'amenity' },
    ]);

    const places = await service('key').search({
      q: 'Alhambra',
      scope: 'any',
      lat: 1,
      lon: 2,
    });

    expect(places.map((p) => p.name)).toEqual([
      'Alhambra y Generalife, Granada, España',
      'Bazar, Granada, España',
    ]);
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.searchParams.get('filter')).toBe('circle:2,1,50000');
  });

  it('answers 503 without a key or when Geoapify fails', async () => {
    await expect(service().search({ q: 'Gran' })).rejects.toThrow(
      ServiceUnavailableException,
    );
    answer([], 403);
    await expect(service('key').search({ q: 'Gran' })).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});
