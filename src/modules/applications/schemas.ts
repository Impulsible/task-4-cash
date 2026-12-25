import { z } from 'zod';

export const applicationStatusValues = [
  'pending',
  'accepted',
  'rejected',
  'withdrawn',
  'expired',
] as const;

export const createApplicationSchema = z.object({
  taskId: z.string().uuid(),
  proposedPrice: z
    .number()
    .int()
    .min(10000, 'Minimum proposed price is 100 NGN'),
  proposal: z
    .string()
    .min(20, 'Proposal must be at least 20 characters')
    .max(3000),
  estimatedDuration: z.string().max(120).optional().or(z.literal('')),
});

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
