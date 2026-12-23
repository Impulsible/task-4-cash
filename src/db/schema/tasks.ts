import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  index,
  uniqueIndex,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { categories } from './categories';

export const taskStatusEnum = pgEnum('task_status', [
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
]);

export const taskTypeEnum = pgEnum('task_type', ['physical', 'remote']);

export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    title: text('title').notNull(),
    description: text('description').notNull(),
    status: taskStatusEnum('status').default('draft').notNull(),
    type: taskTypeEnum('type').default('physical').notNull(),
    budgetMin: integer('budget_min'), // minor units
    budgetMax: integer('budget_max'),
    currency: text('currency').default('NGN').notNull(),
    location: text('location'),
    city: text('city'),
    state: text('state'),
    latitude: text('latitude'),
    longitude: text('longitude'),
    scheduledDate: timestamp('scheduled_date', { withTimezone: true }),
    deadline: timestamp('deadline', { withTimezone: true }),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (t) => ({
    customerIdx: index('tasks_customer_idx').on(t.customerId),
    categoryIdx: index('tasks_category_idx').on(t.categoryId),
    statusIdx: index('tasks_status_idx').on(t.status),
    publishedIdx: index('tasks_published_idx').on(t.publishedAt),
  })
);

export const taskImages = pgTable(
  'task_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    publicId: text('public_id'),
    sortOrder: integer('sort_order').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    taskIdx: index('task_images_task_idx').on(t.taskId),
  })
);

export const savedTasks = pgTable(
  'saved_tasks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    savedTaskIdx: uniqueIndex('saved_tasks_task_user_idx').on(t.taskId, t.userId),
  })
);
