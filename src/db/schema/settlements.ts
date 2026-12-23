import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const providerSettlements = pgTable(
  'provider_settlements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    provider: text('provider').notNull(),
    settlementReference: text('settlement_reference').notNull(),
    amount: integer('amount').notNull(),
    currency: text('currency').default('NGN').notNull(),
    fee: integer('fee').default(0).notNull(),
    status: text('status').default('pending').notNull(),
    settledAt: timestamp('settled_at', { withTimezone: true }),
    rawPayload: jsonb('raw_payload')
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    refIdx: uniqueIndex('provider_settlements_ref_idx').on(
      t.provider,
      t.settlementReference
    ),
  })
);
