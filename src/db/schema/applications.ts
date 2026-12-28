import { relations } from 'drizzle-orm';
import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  index,
  uniqueIndex,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { tasks } from './tasks';
import { bookings } from './bookings';

export const applicationStatusEnum = pgEnum('application_status', [
  'pending',
  'accepted',
  'rejected',
  'withdrawn',
  'expired',
]);

export const applications = pgTable(
  'applications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    taskerId: uuid('tasker_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    proposedPrice: integer('proposed_price').notNull(), // minor units / whole NGN
    currency: text('currency').default('NGN').notNull(),
    proposal: text('proposal').notNull(),
    estimatedDuration: text('estimated_duration'),
    status: applicationStatusEnum('status').default('pending').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    taskIdx: index('applications_task_idx').on(t.taskId),
    taskerIdx: index('applications_tasker_idx').on(t.taskerId),
    statusIdx: index('applications_status_idx').on(t.status),
    uniqueApplication: uniqueIndex('applications_task_tasker_idx').on(
      t.taskId,
      t.taskerId
    ),
  })
);

// ── Relations ────────────────────────────────────────────────────────
export const applicationsRelations = relations(applications, ({ one }) => ({
  task: one(tasks, {
    fields: [applications.taskId],
    references: [tasks.id],
  }),
  tasker: one(users, {
    fields: [applications.taskerId],
    references: [users.id],
  }),
  booking: one(bookings, {
    fields: [applications.id],
    references: [bookings.applicationId],
  }),
}));