// src/db/schema/bookings.ts
import { relations } from 'drizzle-orm';
import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  jsonb,
  index,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { tasks } from './tasks';
import { applications } from './applications';

export const bookingStatusEnum = pgEnum('booking_status', [
  'awaiting_payment',
  'confirmed',
  'in_progress',
  'submitted', // Step 1 of dual confirmation: Tasker marks job finished
  'completed', // Step 2 of dual confirmation: Client approves & funds release
  'cancelled',
  'disputed',
]);

export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'restrict' }),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'restrict' }),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    taskerId: uuid('tasker_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    status: bookingStatusEnum('status').default('awaiting_payment').notNull(),
    agreedPrice: integer('agreed_price').notNull(), // minor units (e.g., Kobo: ₦50,000 = 5,000,000)
    currency: text('currency').default('NGN').notNull(),
    agreedScope: text('agreed_scope').notNull(),
    scheduledDate: timestamp('scheduled_date', { withTimezone: true }),
    submittedAt: timestamp('submitted_at', { withTimezone: true }), // When tasker clicked "I'm Done"
    completedAt: timestamp('completed_at', { withTimezone: true }), // When client clicked "Approve & Release"
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    cancellationReason: text('cancellation_reason'),
    snapshot: jsonb('snapshot').$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    taskIdx: index('bookings_task_idx').on(t.taskId),
    customerIdx: index('bookings_customer_idx').on(t.customerId),
    taskerIdx: index('bookings_tasker_idx').on(t.taskerId),
    statusIdx: index('bookings_status_idx').on(t.status),
  })
);

export const bookingEvents = pgTable(
  'booking_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
    eventType: text('event_type').notNull(),
    description: text('description'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    bookingIdx: index('booking_events_booking_idx').on(t.bookingId),
  })
);

// ── Relations ────────────────────────────────────────────────────────
export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  task: one(tasks, {
    fields: [bookings.taskId],
    references: [tasks.id],
  }),
  application: one(applications, {
    fields: [bookings.applicationId],
    references: [applications.id],
  }),
  customer: one(users, {
    fields: [bookings.customerId],
    references: [users.id],
    relationName: 'customerBookings',
  }),
  tasker: one(users, {
    fields: [bookings.taskerId],
    references: [users.id],
    relationName: 'taskerBookings',
  }),
  events: many(bookingEvents),
}));

export const bookingEventsRelations = relations(bookingEvents, ({ one }) => ({
  booking: one(bookings, {
    fields: [bookingEvents.bookingId],
    references: [bookings.id],
  }),
  actor: one(users, {
    fields: [bookingEvents.actorId],
    references: [users.id],
  }),
}));