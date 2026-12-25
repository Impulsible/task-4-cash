import { sql } from 'drizzle-orm';
import type { MigrationConfig } from 'drizzle-orm/migrator';

// Run this SQL manually via Supabase SQL editor or via a migration
export async function up(db: any) {
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS bookings_one_active_per_task
    ON bookings (task_id)
    WHERE status <> 'cancelled';
  `);
}
