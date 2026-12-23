import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  jsonb,
  index,
  uniqueIndex,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { users } from './auth';

export const payoutStatusEnum = pgEnum('payout_status', [
  'pending',
  'processing',
  'paid',
  'failed',
  'reversed',
]);

export const payouts = pgTable(
  'payouts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    reference: text('reference').notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    walletAccountId: uuid('wallet_account_id').notNull(),
    amount: integer('amount').notNull(),
    currency: text('currency').default('NGN').notNull(),
    status: payoutStatusEnum('status').default('pending').notNull(),
    bankCode: text('bank_code').notNull(),
    accountNumber: text('account_number').notNull(),
    accountName: text('account_name').notNull(),
    providerReference: text('provider_reference'),
    idempotencyKey: text('idempotency_key'),
    failureReason: text('failure_reason'),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    referenceIdx: uniqueIndex('payouts_reference_idx').on(t.reference),
    userIdx: index('payouts_user_idx').on(t.userId),
    statusIdx: index('payouts_status_idx').on(t.status),
    idempotencyIdx: uniqueIndex('payouts_idempotency_idx').on(t.idempotencyKey),
  })
);

export const payoutAttempts = pgTable(
  'payout_attempts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    payoutId: uuid('payout_id')
      .notNull()
      .references(() => payouts.id, { onDelete: 'cascade' }),
    status: payoutStatusEnum('status').notNull(),
    providerResponse: jsonb('provider_response')
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    payoutIdx: index('payout_attempts_payout_idx').on(t.payoutId),
  })
);

export const bankAccounts = pgTable(
  'bank_accounts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    bankCode: text('bank_code').notNull(),
    bankName: text('bank_name').notNull(),
    accountNumber: text('account_number').notNull(),
    accountName: text('account_name').notNull(),
    isVerified: text('is_verified').default('false').notNull(),
    isDefault: text('is_default').default('false').notNull(),
    providerRecipientCode: text('provider_recipient_code'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    userIdx: index('bank_accounts_user_idx').on(t.userId),
    accountIdx: uniqueIndex('bank_accounts_user_account_idx').on(
      t.userId,
      t.accountNumber
    ),
  })
);
