import { BadRequestException, ConflictException } from '@nestjs/common';

export interface Slot {
  date: string;
  start_time: string;
  end_time: string;
  end_date?: string | null;
  accommodation?: boolean;
}

const startOf = (slot: Slot) => `${slot.date}T${slot.start_time}`;
const endOf = (slot: Slot) => `${slot.end_date ?? slot.date}T${slot.end_time}`;

// CU10 checks: dates in the trip, end after start, no overlap.
// Accommodations only collide with each other
export function checkSlot(
  slot: Slot,
  trip: { start_date: string; end_date: string },
  others: Slot[],
): void {
  const lastDate = slot.end_date ?? slot.date;
  if (slot.date < trip.start_date || slot.date > trip.end_date) {
    throw new BadRequestException(
      'La fecha está fuera de las fechas del viaje',
    );
  }
  if (lastDate < slot.date) {
    throw new BadRequestException(
      'El día de fin no puede ser anterior al de inicio',
    );
  }
  if (lastDate > trip.end_date) {
    throw new BadRequestException(
      'La actividad termina después del final del viaje',
    );
  }
  if (endOf(slot) <= startOf(slot)) {
    throw new BadRequestException(
      'La hora de fin tiene que ser posterior a la de inicio',
    );
  }
  if (slot.accommodation && lastDate === slot.date) {
    throw new BadRequestException(
      'Un alojamiento tiene que durar al menos una noche',
    );
  }
  const overlap = others.find(
    (o) =>
      !!o.accommodation === !!slot.accommodation &&
      startOf(slot) < endOf(o) &&
      startOf(o) < endOf(slot),
  );
  if (overlap) {
    throw new ConflictException(
      `Se solapa con ${overlap.accommodation ? 'otro alojamiento' : 'otra actividad'} (${describe(overlap)})`,
    );
  }
}

function describe(slot: Slot): string {
  const day = (date: string) => date.split('-').reverse().slice(0, 2).join('/');
  return slot.end_date
    ? `del ${day(slot.date)} a las ${slot.start_time} al ${day(slot.end_date)} a las ${slot.end_time}`
    : `${day(slot.date)}, ${slot.start_time}–${slot.end_time}`;
}
