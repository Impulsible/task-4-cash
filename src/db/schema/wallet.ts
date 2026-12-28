import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  index,
  uniqueIndex,
  pgEnum,
} from "drizzle-orm/pg-core";
import { users } from "./auth";
import { tasks } from "./tasks";
import { bookings } from "./bookings";

export const walletAccountTypeEnum = pgEnum("wallet_account_type", [
  "earnings",
  "Customer",
]);

export const walletAccountStatusEnum = pgEnum("wallet_account_status", [
  "active",
  "suspended",
  "closed",
]);

export const walletTransactionTypeEnum = pgEnum("wallet_transaction_type", [
  "earning",
  "commission",
  "payout",
  "refund",
  "reversal",
  "adjustment",
]);

export const walletTransactionStatusEnum = pgEnum("wallet_transaction_status", [
  "pending",
  "posted",
  "reversed",
  "failed",
]);

export const walletAccounts = pgTable(
  "wallet_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    type: walletAccountTypeEnum("type").notNull(),
    currency: text("currency").default("NGN").notNull(),
    status: walletAccountStatusEnum("status").default("active").notNull(),
    providerReference: text("provider_reference"),
    settlementReference: text("settlement_reference"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    userTypeIdx: uniqueIndex("wallet_accounts_user_type_currency_idx").on(
      t.userId,
      t.type,
      t.currency,
    ),
    statusIdx: index("wallet_accounts_status_idx").on(t.status),
  }),
);

export const walletTransactions = pgTable(
  "wallet_transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reference: text("reference").notNull(),
    walletAccountId: uuid("wallet_account_id")
      .notNull()
      .references(() => walletAccounts.id, { onDelete: "restrict" }),
    type: walletTransactionTypeEnum("type").notNull(),
    amount: integer("amount").notNull(), // signed minor units
    currency: text("currency").default("NGN").notNull(),
    status: walletTransactionStatusEnum("status").default("pending").notNull(),
    taskId: uuid("task_id").references(() => tasks.id, {
      onDelete: "set null",
    }),
    bookingId: uuid("booking_id").references(() => bookings.id, {
      onDelete: "set null",
    }),
    paymentId: uuid("payment_id"),
    payoutId: uuid("payout_id"),
    description: text("description"),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    referenceIdx: uniqueIndex("wallet_transactions_reference_idx").on(
      t.reference,
    ),
    walletIdx: index("wallet_transactions_wallet_idx").on(t.walletAccountId),
    statusIdx: index("wallet_transactions_status_idx").on(t.status),
    bookingIdx: index("wallet_transactions_booking_idx").on(t.bookingId),
  }),
);
