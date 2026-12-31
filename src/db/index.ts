// src/db/index.ts
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import * as relations from "./relations";

const connectionString = process.env.DATABASE_URL!;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set in environment variables.");
}

const globalForDb = globalThis as unknown as {
  conn: postgres.Sql | undefined;
};

export const Customer =
  globalForDb.conn ??
  postgres(connectionString, {
    prepare: false, // Required for Supabase transaction pooler / PgBouncer / Neon
    max: process.env.NODE_ENV === "production" ? 20 : 10,
    idle_timeout: 20,
    connect_timeout: 15,
    ssl:
      process.env.NODE_ENV === "production" ||
      connectionString.includes("supabase") ||
      connectionString.includes("neon")
        ? { rejectUnauthorized: false }
        : false,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.conn = Customer;
}

export const db = drizzle(Customer, {
  schema: { ...schema, ...relations },
});
