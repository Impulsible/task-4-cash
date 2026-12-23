import { z } from 'zod';

export const taskStatusValues = [
  'draft',
  'open',
  'reviewing_applications',
  'assigned',
  'in_progress',
  'submitted_for_completion',
  'completed',
  'disputed',
  'cancelled',
  'expired',
] as const;

export const taskTypeValues = ['physical', 'remote'] as const;

export const createTaskSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(120),
  description: z.string().min(20, 'Description must be at least 20 characters').max(5000),
  categoryId: z.string().uuid('Select a category'),
  type: z.enum(taskTypeValues),
  budgetMin: z.number().int().min(10000, 'Minimum budget is 100 NGN').optional().nullable(),
  budgetMax: z.number().int().min(10000, 'Minimum budget is 100 NGN').optional().nullable(),
  city: z.string().max(80).optional().or(z.literal('')),
  state: z.string().max(80).optional().or(z.literal('')),
  location: z.string().max(200).optional().or(z.literal('')),
  scheduledDate: z.string().optional().or(z.literal('')),
  deadline: z.string().optional().or(z.literal('')),
  publishNow: z.boolean().optional(),
});

export const updateTaskSchema = createTaskSchema.partial();

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
