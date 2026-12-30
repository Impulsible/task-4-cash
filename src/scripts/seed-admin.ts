import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import bcrypt from "bcryptjs";

export async function seedSuperAdmin() {
  const { db } = await import("@/db");
  const { users, roles, userRoles } = await import("@/db/schema");
  const { eq, and } = await import("drizzle-orm");

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@task4cash.com.ng")
    .trim()
    .toLowerCase();

  const adminPassword =
    process.env.ADMIN_INITIAL_PASSWORD || "Task84Lagos92Cash71Direct";

  const forcePasswordUpdate =
    process.env.FORCE_ADMIN_PASSWORD_RESET === "true";

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  // 1. Ensure 'admin' role exists in roles table
  let [adminRole] = await db
    .select()
    .from(roles)
    .where(eq(roles.name, "admin"))
    .limit(1);

  if (!adminRole) {
    [adminRole] = await db
      .insert(roles)
      .values({
        name: "admin",
        description: "Super Administrator with full system control",
        createdAt: new Date(),
      })
      .returning();
  }

  // 2. Find or create the Admin user
  let [adminUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, adminEmail))
    .limit(1);

  if (!adminUser) {
    [adminUser] = await db
      .insert(users)
      .values({
        email: adminEmail,
        name: "TASK 4 CASH Executive Admin",
        status: "active",
        passwordHash,
        emailVerified: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    console.log("\n====================================================");
    console.log("✅ SUPERADMIN ACCOUNT CREATED SUCCESSFULLY:");
    console.log(`📧 Email:    ${adminEmail}`);
    console.log(`🔑 Password: ${adminPassword}`);
    console.log("====================================================\n");
  } else {
    const updatePayload: Record<string, unknown> = {
      status: "active",
      updatedAt: new Date(),
    };

    if (forcePasswordUpdate) {
      updatePayload.passwordHash = passwordHash;
    }

    [adminUser] = await db
      .update(users)
      .set(updatePayload)
      .where(eq(users.email, adminEmail))
      .returning();

    console.log("\n====================================================");
    console.log(`ℹ️ Admin user (${adminEmail}) found and verified as active.`);
    if (forcePasswordUpdate) {
      console.log(`🔑 Password updated to: ${adminPassword}`);
    }
    console.log("====================================================\n");
  }

  // 3. Link Admin user with 'admin' role in userRoles
  if (adminRole && adminUser) {
    const [existingLink] = await db
      .select()
      .from(userRoles)
      .where(
        and(
          eq(userRoles.userId, adminUser.id),
          eq(userRoles.roleId, adminRole.id)
        )
      )
      .limit(1);

    if (!existingLink) {
      await db.insert(userRoles).values({
        userId: adminUser.id,
        roleId: adminRole.id,
        assignedAt: new Date(),
      });
      console.log("🛡️ Role 'admin' assigned in userRoles table.");
    }
  }

  return adminUser;
}

seedSuperAdmin()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌ Admin seed failed:", err);
    process.exit(1);
  });