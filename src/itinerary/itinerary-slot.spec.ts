import { BadRequestException } from '@nestjs/common';
import { checkSlot } from './itinerary-slot.js';

const trip = { start_date: '2027-05-14', end_date: '2027-05-17' };
const lunch = { date: '2027-05-14', start_time: '14:00', end_time: '15:30' };

describe('checkSlot', () => {
  it('fails if the date is outside the trip', () => {
    expect(() => checkSlot({ ...lunch, date: '2027-05-20' }, trip, [])).toThrow(
      BadRequestException,
    );
  });

  it('fails if the end time is not after the start time', () => {
    expect(() =>
      checkSlot({ ...lunch, start_time: '16:00', end_time: '15:00' }, trip, []),
    ).toThrow(BadRequestException);
  });

  it('fails if it overlaps another activity of the same day', () => {
    const walk = { date: '2027-05-14', start_time: '15:00', end_time: '17:00' };
    expect(() => checkSlot(walk, trip, [lunch])).toThrow('Se solapa');
    // right after lunch is fine
    expect(() =>
      checkSlot({ ...walk, start_time: '15:30' }, trip, [lunch]),
    ).not.toThrow();
  });

  describe('accommodations', () => {
    const hotel = {
      date: '2027-05-14',
      start_time: '15:00',
      end_date: '2027-05-16',
      end_time: '11:00',
      accommodation: true,
    };

    it('only collide with each other', () => {
      const walk = { ...lunch, date: '2027-05-15' };
      const hostel = { ...hotel, date: '2027-05-15' };
      expect(() => checkSlot(walk, trip, [hotel])).not.toThrow();
      expect(() => checkSlot(hotel, trip, [walk])).not.toThrow();
      expect(() => checkSlot(hostel, trip, [hotel])).toThrow(
        'otro alojamiento',
      );
    });

    it('last at least one night', () => {
      const day = { ...hotel, end_date: null, end_time: '20:00' };
      expect(() => checkSlot(day, trip, [])).toThrow('al menos una noche');
    });
  });

  describe('activities of several days', () => {
    const hike = {
      date: '2027-05-14',
      start_time: '18:00',
      end_date: '2027-05-16',
      end_time: '09:00',
    };

    it('blocks the time until it ends', () => {
      const nextDay = { ...lunch, date: '2027-05-15' };
      const lastDay = { ...lunch, date: '2027-05-16' };
      expect(() => checkSlot(nextDay, trip, [hike])).toThrow('Se solapa');
      expect(() => checkSlot(hike, trip, [nextDay])).toThrow('Se solapa');
      expect(() => checkSlot(lastDay, trip, [hike])).not.toThrow();
    });
  });
});
