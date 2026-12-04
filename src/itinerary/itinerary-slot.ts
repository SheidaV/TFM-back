import { BadRequestException, ConflictException } from '@nestjs/common';

export interface Slot {
  date: string;
  start_time: string;
  end_time: string;
}

// CU10 checks: date in the trip, end after start, no overlap
export function checkSlot(
  slot: Slot,
  trip: { start_date: string; end_date: string },
  others: Slot[],
): void {
  if (slot.date < trip.start_date || slot.date > trip.end_date) {
    throw new BadRequestException(
      'La fecha está fuera de las fechas del viaje',
    );
  }
  if (slot.end_time <= slot.start_time) {
    throw new BadRequestException(
      'La hora de fin tiene que ser posterior a la de inicio',
    );
  }
  const overlap = others.find(
    (o) =>
      o.date === slot.date &&
      slot.start_time < o.end_time &&
      o.start_time < slot.end_time,
  );
  if (overlap) {
    throw new ConflictException(
      `Se solapa con otra actividad de ese día (${overlap.start_time}–${overlap.end_time})`,
    );
  }
}
