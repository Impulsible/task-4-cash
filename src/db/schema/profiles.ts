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
import { users } from "./auth";

/**
 * Universal User Profiles (Both Clients and Taskers)
 * Houses common bio, location, and Client Verification telemetry.
 */
export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    bio: text("bio"),
    location: text("location"),
    city: text("city"),
    state: text("state"),
    country: text("country").default("NG").notNull(),
    latitude: text("latitude"),
    longitude: text("longitude"),
    skills: jsonb("skills").$type<string[]>().default([]).notNull(),
    servicesOffered: jsonb("services_offered")
      .$type<string[]>()
      .default([])
      .notNull(),
    portfolio: jsonb("portfolio")
      .$type<Array<{ title: string; url: string; description?: string }>>()
      .default([])
      .notNull(),

    // Role Flags
    isTasker: boolean("is_tasker").default(false).notNull(),
    isCustomer: boolean("is_customer").default(true).notNull(),

    // -------------------------------------------------------------------------
    // CLIENT / CUSTOMER VERIFICATION FIELDS
    // -------------------------------------------------------------------------
    /** True if phone number confirmed via SMS OTP */
    isPhoneVerified: boolean("is_phone_verified").default(false).notNull(),
    /** True once client successfully funds escrow via 3DS card/NUBAN bank */
    isPaymentVerified: boolean("is_payment_verified").default(false).notNull(),
    /** True if NIN / BVN identity has been matched against Nigerian databases */
    isIdentityVerified: boolean("is_identity_verified").default(false).notNull(),
    /**
     * Customer Verification Tier:
     * - 'none': Email signup only
     * - 'phone_verified': OTP confirmed
     * - 'payment_verified': 3D-Secure escrow funded
     * - 'nin_verified': High-trust verified citizen
     */
    customerVerificationTier: text("customer_verification_tier")
      .default("none")
      .notNull(),
    /** Total amount funded into escrow in minor units (Kobo: ₦1,000 = 100000) */
    totalSpent: integer("total_spent").default(0).notNull(),
    /** Track dispute count to identify bad-faith chargebackers */
    disputeCount: integer("dispute_count").default(0).notNull(),

    // Platform Track Record
    completedTasksCount: integer("completed_tasks_count").default(0).notNull(),
    averageRating: text("average_rating").default("0").notNull(),
    totalReviews: integer("total_reviews").default(0).notNull(),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    userIdx: uniqueIndex("profiles_user_idx").on(t.userId),
    isTaskerIdx: index("profiles_is_tasker_idx").on(t.isTasker),
    isCustomerIdx: index("profiles_is_customer_idx").on(t.isCustomer),
    customerTierIdx: index("profiles_customer_tier_idx").on(
      t.customerVerificationTier
    ),
    isPaymentVerifiedIdx: index("profiles_is_payment_verified_idx").on(
      t.isPaymentVerified
    ),
  })
);

/**
 * Tasker Profiles
 * Dedicated trade, rate, and artisan verification attributes.
 */
export const taskerProfiles = pgTable(
  "tasker_profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    headline: text("headline"),
    hourlyRate: integer("hourly_rate"), // minor units (kobo)
    currency: text("currency").default("NGN").notNull(),
    availability: text("availability").default("available").notNull(),
    categories: jsonb("categories").$type<string[]>().default([]).notNull(),
    languages: jsonb("languages")
      .$type<string[]>()
      .default(["English"])
      .notNull(),
    yearsExperience: integer("years_experience").default(0).notNull(),
    
    // Tasker-specific verification
    isVerified: boolean("is_verified").default(false).notNull(),
    verificationLevel: text("verification_level").default("none").notNull(), // 'none' | 'nin' | 'bvn' | 'trade_certified'
    ninLast4: text("nin_last_4"),
    
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    userIdx: uniqueIndex("tasker_profiles_user_idx").on(t.userId),
    availabilityIdx: index("tasker_profiles_availability_idx").on(
      t.availability
    ),
    isVerifiedIdx: index("tasker_profiles_is_verified_idx").on(t.isVerified),
  })
);

/**
 * Saved Addresses (Home, Office, Work Site)
 */
export const addresses = pgTable(
  "addresses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label").default("home").notNull(),
    line1: text("line1").notNull(),
    line2: text("line2"),
    city: text("city").notNull(),
    state: text("state").notNull(),
    country: text("country").default("NG").notNull(),
    postalCode: text("postal_code"),
    latitude: text("latitude"),
    longitude: text("longitude"),
    isDefault: boolean("is_default").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    userIdx: index("addresses_user_idx").on(t.userId),
    stateCityIdx: index("addresses_state_city_idx").on(t.state, t.city),
  })
);