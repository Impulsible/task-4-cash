import { z } from 'zod';

export const bookingStatusValues = [
  'awaiting_payment',
  'confirmed',
  'in_progress',
  'submitted',
  'completed',
  'cancelled',
  'disputed',
] as const;

export const createBookingSchema = z.object({
  taskId: z.string().uuid(),
  applicationId: z.string().uuid(),
  agreedPrice: z.number().int().min(10000),
  agreedScope: z.string().min(20).max(5000),
  scheduledDate: z.string().optional().or(z.literal('')),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
