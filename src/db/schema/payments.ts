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
} from "drizzle-orm/pg-core";
import { users } from "./auth";
import { bookings } from "./bookings";

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "processing",
  "successful",
  "failed",
  "partially_refunded",
  "refunded",
  "reversed",
]);

export const paymentProviderEnum = pgEnum("payment_provider", [
  "paystack",
  "flutterwave",
]);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reference: text("reference").notNull(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "restrict" }),
    // FIXED: Changed to lowercase 'customer_id' to match your PostgreSQL database
    customerId: uuid("customer_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    amount: integer("amount").notNull(), // minor units (Kobo)
    currency: text("currency").default("NGN").notNull(),
    provider: paymentProviderEnum("provider").notNull(),
    providerReference: text("provider_reference"),
    providerFee: integer("provider_fee").default(0).notNull(),
    platformCommission: integer("platform_commission").default(0).notNull(), // 10% platform fee
    status: paymentStatusEnum("status").default("pending").notNull(),
    idempotencyKey: text("idempotency_key"),
    metadata: jsonb("metadata")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    referenceIdx: uniqueIndex("payments_reference_idx").on(t.reference),
    bookingIdx: index("payments_booking_idx").on(t.bookingId),
    customerIdx: index("payments_customer_idx").on(t.customerId),
    providerRefIdx: index("payments_provider_ref_idx").on(t.providerReference),
    idempotencyIdx: uniqueIndex("payments_idempotency_idx").on(t.idempotencyKey),
  }),
);

export const paymentAttempts = pgTable(
  "payment_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "cascade" }),
    status: paymentStatusEnum("status").notNull(),
    providerResponse: jsonb("provider_response")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    paymentIdx: index("payment_attempts_payment_idx").on(t.paymentId),
  }),
);

export const commissions = pgTable(
  "commissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "restrict" }),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "restrict" }),
    rate: text("rate").notNull(), // "0.10"
    amount: integer("amount").notNull(), // 10% in Kobo
    currency: text("currency").default("NGN").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    paymentIdx: index("commissions_payment_idx").on(t.paymentId),
  }),
);

export const refunds = pgTable(
  "refunds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reference: text("reference").notNull(),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "restrict" }),
    amount: integer("amount").notNull(),
    currency: text("currency").default("NGN").notNull(),
    reason: text("reason"),
    status: text("status").default("pending").notNull(),
    providerReference: text("provider_reference"),
    processedBy: uuid("processed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    referenceIdx: uniqueIndex("refunds_reference_idx").on(t.reference),
    paymentIdx: index("refunds_payment_idx").on(t.paymentId),
  }),
);