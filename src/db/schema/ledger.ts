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

export const ledgerAccountTypeEnum = pgEnum("ledger_account_type", [
  "asset",
  "liability",
  "equity",
  "revenue",
  "expense",
]);

export const ledgerAccountCategoryEnum = pgEnum("ledger_account_category", [
  "Customer_payment",
  "provider_fee",
  "platform_commission",
  "tasker_earnings",
  "tasker_pending",
  "tasker_available",
  "tasker_reserved",
  "refund",
  "reversal",
  "payout",
  "settlement_adjustment",
]);

export const ledgerAccounts = pgTable(
  "ledger_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    type: ledgerAccountTypeEnum("type").notNull(),
    category: ledgerAccountCategoryEnum("category").notNull(),
    currency: text("currency").default("NGN").notNull(),
    userId: uuid("user_id"),
    isSystem: text("is_system").default("false").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    codeIdx: uniqueIndex("ledger_accounts_code_idx").on(t.code),
    categoryIdx: index("ledger_accounts_category_idx").on(t.category),
    userIdx: index("ledger_accounts_user_idx").on(t.userId),
  }),
);

export const ledgerEntries = pgTable(
  "ledger_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    transactionId: uuid("transaction_id").notNull(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => ledgerAccounts.id, { onDelete: "restrict" }),
    direction: text("direction").notNull(), // 'debit' | 'credit'
    amount: integer("amount").notNull(), // always positive minor units
    currency: text("currency").default("NGN").notNull(),
    description: text("description"),
    reference: text("reference"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    transactionIdx: index("ledger_entries_transaction_idx").on(t.transactionId),
    accountIdx: index("ledger_entries_account_idx").on(t.accountId),
    referenceIdx: index("ledger_entries_reference_idx").on(t.reference),
  }),
);
