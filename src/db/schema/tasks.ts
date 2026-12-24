import { pgTable, uuid, varchar, text, decimal, timestamp, jsonb } from "drizzle-orm/pg-core";
import { users } from "./auth";
import { categories } from "./categories";

export const tasks = pgTable("tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  budgetType: varchar("budget_type", { length: 50 }).notNull().default("fixed"),
  budgetMin: decimal("budget_min", { precision: 12, scale: 2 }),
  budgetMax: decimal("budget_max", { precision: 12, scale: 2 }),
  locationType: varchar("location_type", { length: 50 }).notNull().default("physical"),
  state: varchar("state", { length: 100 }),
  city: varchar("city", { length: 100 }),
  lga: varchar("lga", { length: 100 }),
  address: text("address"),
  status: varchar("status", { length: 50 }).notNull().default("open"),
  dueDate: timestamp("due_date", { withTimezone: true }),
  urgency: varchar("urgency", { length: 50 }).notNull().default("medium"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  assignedToId: uuid("assigned_to_id").references(() => users.id),
  assignedAt: timestamp("assigned_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  cancellationReason: text("cancellation_reason"),
  mediaUrls: text("media_urls").array(),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;