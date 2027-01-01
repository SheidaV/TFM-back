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
