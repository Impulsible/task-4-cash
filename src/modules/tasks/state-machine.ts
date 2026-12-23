import type { taskStatusValues } from './schemas';

type TaskStatus = (typeof taskStatusValues)[number];

const ALLOWED_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  draft: ['open', 'cancelled'],
  open: ['reviewing_applications', 'assigned', 'cancelled', 'expired'],
  reviewing_applications: ['assigned', 'cancelled', 'expired'],
  assigned: ['in_progress', 'cancelled'],
  in_progress: ['submitted_for_completion', 'disputed', 'cancelled'],
  submitted_for_completion: ['completed', 'disputed', 'in_progress'],
  completed: [],
  disputed: ['completed', 'cancelled'],
  cancelled: [],
  expired: ['open'],
};

export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isEditableStatus(status: TaskStatus): boolean {
  return status === 'draft' || status === 'open';
}

export function isCancellableStatus(status: TaskStatus): boolean {
  return ['draft', 'open', 'reviewing_applications', 'assigned', 'in_progress'].includes(status);
}
