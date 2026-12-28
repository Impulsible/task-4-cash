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
} from "drizzle-orm/pg-core";

export const platformSettings = pgTable(
  "platform_settings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    key: text("key").notNull(),
    value: jsonb("value").$type<unknown>().notNull(),
    description: text("description"),
    isPublic: boolean("is_public").default(false).notNull(),
    updatedBy: uuid("updated_by"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    keyIdx: uniqueIndex("platform_settings_key_idx").on(t.key),
  }),
);

export const feeRules = pgTable(
  "fee_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    scope: text("scope").default("global").notNull(),
    categoryId: uuid("category_id"),
    commissionRate: text("commission_rate").notNull(), // e.g. '0.10'
    CustomerFeeRate: text("Customer_fee_rate").default("0").notNull(),
    fixedFee: integer("fixed_fee").default(0).notNull(),
    currency: text("currency").default("NGN").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    effectiveFrom: timestamp("effective_from", { withTimezone: true })
      .defaultNow()
      .notNull(),
    effectiveTo: timestamp("effective_to", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    scopeIdx: index("fee_rules_scope_idx").on(t.scope, t.categoryId),
    activeIdx: index("fee_rules_active_idx").on(t.isActive),
  }),
);

export const servicePolicies = pgTable(
  "service_policies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    updatedBy: uuid("updated_by"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    slugIdx: uniqueIndex("service_policies_slug_idx").on(t.slug),
  }),
);
