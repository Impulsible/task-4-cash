import {
  pgTable,
  uuid,
  text,
  timestamp,
  jsonb,
  index,
} from 'drizzle-orm/pg-core';

export const reconciliations = pgTable(
  'reconciliations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    provider: text('provider').notNull(),
    periodStart: timestamp('period_start', { withTimezone: true }).notNull(),
    periodEnd: timestamp('period_end', { withTimezone: true }).notNull(),
    status: text('status').default('pending').notNull(),
    totalMatched: text('total_matched').default('0').notNull(),
    totalExceptions: text('total_exceptions').default('0').notNull(),
    notes: text('notes'),
    createdBy: uuid('created_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (t) => ({
    providerIdx: index('reconciliations_provider_idx').on(t.provider),
    statusIdx: index('reconciliations_status_idx').on(t.status),
  })
);

export const reconciliationItems = pgTable(
  'reconciliation_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    reconciliationId: uuid('reconciliation_id')
      .notNull()
      .references(() => reconciliations.id, { onDelete: 'cascade' }),
    type: text('type').notNull(), // missing | duplicate | mismatch | commission_error | payout_failure | settlement_diff
    internalReference: text('internal_reference'),
    providerReference: text('provider_reference'),
    internalAmount: text('internal_amount'),
    providerAmount: text('provider_amount'),
    status: text('status').default('open').notNull(),
    resolutionNotes: text('resolution_notes'),
    resolvedBy: uuid('resolved_by'),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    reconIdx: index('reconciliation_items_recon_idx').on(t.reconciliationId),
    statusIdx: index('reconciliation_items_status_idx').on(t.status),
  })
);
