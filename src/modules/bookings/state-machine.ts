import type { bookingStatusValues } from './schemas';

type BookingStatus = (typeof bookingStatusValues)[number];

const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  awaiting_payment: ['confirmed', 'cancelled'],
  confirmed: ['in_progress', 'cancelled', 'disputed'],
  in_progress: ['submitted', 'disputed', 'cancelled'],
  submitted: ['completed', 'disputed', 'in_progress'],
  completed: [],
  cancelled: [],
  disputed: ['completed', 'cancelled'],
};

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}
