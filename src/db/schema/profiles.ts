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
    country: text("country").default("NG"),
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
    isTasker: boolean("is_tasker").default(false).notNull(),
    // Fixed: change "is_Customer" to lowercase "is_customer"
    isCustomer: boolean("is_customer").default(true).notNull(),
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
  }),
);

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
    isVerified: boolean("is_verified").default(false).notNull(),
    verificationLevel: text("verification_level").default("none").notNull(),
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
      t.availability,
    ),
  }),
);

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
  }),
);