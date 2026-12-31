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

// Check if connecting to Supabase transaction pooler (port 6543)
const isSupabasePooler =
  connectionString.includes(":6543") ||
  connectionString.includes("pooler.supabase.com");

export const Customer =
  globalForDb.conn ??
  postgres(connectionString, {
    // Required: Disable prepared statements on PgBouncer / Port 6543
    prepare: false,

    // CRITICAL: Disable pg_type introspection on port 6543 to prevent pooler stalls
    fetch_types: !isSupabasePooler,

    // Keep connection pool tight in dev to prevent Supabase connection exhaustion
    max: process.env.NODE_ENV === "production" ? 10 : 3,

    // Must be shorter than Supabase's server-side idle timeout (~10s)
    idle_timeout: 8,

    // Fail fast in 4s rather than hanging for 15s
    connect_timeout: 4,

    // Recycle stale sockets every 30 minutes
    max_lifetime: 60 * 30,

    ssl:
      process.env.NODE_ENV === "production" ||
      connectionString.includes("supabase") ||
      connectionString.includes("neon")
        ? { rejectUnauthorized: false }
        : false,

    // Suppress unhandled notice logs
    onnotice: () => {},
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.conn = Customer;
}

export const db = drizzle(Customer, {
  schema: { ...schema, ...relations },
});