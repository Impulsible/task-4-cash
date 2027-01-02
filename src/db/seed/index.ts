// src/db/seed/index.ts
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

// Fix: change './schema' to '../schema'
import * as schema from "../schema";
import { roles, permissions } from "../schema/verification";
import { categories } from "../schema/categories";
import {
  platformSettings,
  feeRules,
  servicePolicies,
} from "../schema/platform";
import { ledgerAccounts } from "../schema/ledger";

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DIRECT_URL or DATABASE_URL is not set in .env.local");
  process.exit(1);
}

const Customer = postgres(connectionString, {
  max: 1,
  prepare: false,
  connect_timeout: 15,
});
const db = drizzle(Customer, { schema });

async function seed() {
  console.log("Seeding database...");

  const roleData = [
    {
      name: "Customer",
      description: "Can post tasks and hire taskers",
      isSystem: true,
    },
    {
      name: "tasker",
      description: "Can apply for tasks and earn",
      isSystem: true,
    },
    { name: "admin", description: "Platform administrator", isSystem: true },
    { name: "support", description: "Customer support staff", isSystem: true },
    { name: "moderator", description: "Content moderator", isSystem: true },
    { name: "finance", description: "Financial administrator", isSystem: true },
  ];
  for (const r of roleData) {
    await db.insert(roles).values(r).onConflictDoNothing();
  }
  console.log("Roles seeded");

  const permData = [
    { name: "tasks:create", resource: "tasks", action: "create" },
    { name: "tasks:read", resource: "tasks", action: "read" },
    { name: "tasks:update", resource: "tasks", action: "update" },
    { name: "tasks:delete", resource: "tasks", action: "delete" },
    { name: "applications:create", resource: "applications", action: "create" },
    { name: "bookings:manage", resource: "bookings", action: "manage" },
    { name: "users:manage", resource: "users", action: "manage" },
    { name: "payments:manage", resource: "payments", action: "manage" },
    { name: "payouts:manage", resource: "payouts", action: "manage" },
    {
      name: "reconciliation:manage",
      resource: "reconciliation",
      action: "manage",
    },
    { name: "disputes:manage", resource: "disputes", action: "manage" },
    { name: "reports:view", resource: "reports", action: "view" },
    { name: "content:moderate", resource: "content", action: "moderate" },
    { name: "settings:manage", resource: "settings", action: "manage" },
  ];
  for (const p of permData) {
    await db.insert(permissions).values(p).onConflictDoNothing();
  }
  console.log("Permissions seeded");

  const categoryData = [
    {
      name: "Cleaning",
      slug: "cleaning",
      description: "Home and office cleaning",
      sortOrder: 1,
    },
    {
      name: "Laundry and Ironing",
      slug: "laundry-ironing",
      description: "Laundry and ironing services",
      sortOrder: 2,
    },
    {
      name: "Cooking Assistance",
      slug: "cooking-assistance",
      description: "Cooking help",
      sortOrder: 3,
    },
    {
      name: "Housekeeping",
      slug: "housekeeping",
      description: "Housekeeping services",
      sortOrder: 4,
    },
    {
      name: "Gardening",
      slug: "gardening",
      description: "Gardening and lawn care",
      sortOrder: 5,
    },
    {
      name: "Moving Assistance",
      slug: "moving-assistance",
      description: "Help with moving",
      sortOrder: 6,
    },
    {
      name: "Furniture Assembly",
      slug: "furniture-assembly",
      description: "Furniture assembly",
      sortOrder: 7,
    },
    {
      name: "Grocery Shopping",
      slug: "grocery-shopping",
      description: "Grocery shopping",
      sortOrder: 10,
    },
    {
      name: "Personal Shopping",
      slug: "personal-shopping",
      description: "Personal shopping",
      sortOrder: 11,
    },
    {
      name: "Parcel Collection",
      slug: "parcel-collection",
      description: "Parcel collection",
      sortOrder: 12,
    },
    {
      name: "Document Delivery",
      slug: "document-delivery",
      description: "Document delivery",
      sortOrder: 13,
    },
    {
      name: "General Errands",
      slug: "general-errands",
      description: "General errands",
      sortOrder: 14,
    },
    {
      name: "Queue Assistance",
      slug: "queue-assistance",
      description: "Queue assistance",
      sortOrder: 15,
    },
    {
      name: "Plumbing",
      slug: "plumbing",
      description: "Plumbing repairs",
      sortOrder: 20,
      isHighRisk: true,
      requiresQualification: true,
    },
    {
      name: "Electrical Work",
      slug: "electrical-work",
      description: "Electrical repairs",
      sortOrder: 21,
      isHighRisk: true,
      requiresQualification: true,
    },
    {
      name: "Carpentry",
      slug: "carpentry",
      description: "Carpentry",
      sortOrder: 22,
    },
    {
      name: "Painting",
      slug: "painting",
      description: "Painting services",
      sortOrder: 23,
    },
    {
      name: "Appliance Repairs",
      slug: "appliance-repairs",
      description: "Appliance repair",
      sortOrder: 24,
    },
    {
      name: "Air Conditioning",
      slug: "air-conditioning",
      description: "AC installation and repair",
      sortOrder: 25,
      isHighRisk: true,
      requiresQualification: true,
    },
    {
      name: "Installation Services",
      slug: "installation-services",
      description: "Installation services",
      sortOrder: 26,
    },
    {
      name: "Local Delivery",
      slug: "local-delivery",
      description: "Local delivery",
      sortOrder: 30,
    },
    {
      name: "Package Delivery",
      slug: "package-delivery",
      description: "Package delivery",
      sortOrder: 31,
    },
    {
      name: "Pickup Services",
      slug: "pickup-services",
      description: "Pickup services",
      sortOrder: 32,
    },
    {
      name: "Moving and Transportation",
      slug: "moving-transportation",
      description: "Moving and transportation",
      sortOrder: 33,
    },
    {
      name: "Event Setup",
      slug: "event-setup",
      description: "Event setup",
      sortOrder: 40,
    },
    {
      name: "Event Cleanup",
      slug: "event-cleanup",
      description: "Event cleanup",
      sortOrder: 41,
    },
    {
      name: "Photography",
      slug: "photography",
      description: "Photography",
      sortOrder: 42,
    },
    {
      name: "Decoration",
      slug: "decoration",
      description: "Event decoration",
      sortOrder: 43,
    },
    {
      name: "Event Staffing",
      slug: "event-staffing",
      description: "Event staffing",
      sortOrder: 44,
    },
    {
      name: "Website Development",
      slug: "website-development",
      description: "Website development",
      sortOrder: 50,
    },
    {
      name: "Graphic Design",
      slug: "graphic-design",
      description: "Graphic design",
      sortOrder: 51,
    },
    {
      name: "Writing",
      slug: "writing",
      description: "Writing services",
      sortOrder: 52,
    },
    {
      name: "Data Entry",
      slug: "data-entry",
      description: "Data entry",
      sortOrder: 53,
    },
    {
      name: "Virtual Assistance",
      slug: "virtual-assistance",
      description: "Virtual assistance",
      sortOrder: 54,
    },
    {
      name: "Social Media Management",
      slug: "social-media-management",
      description: "Social media management",
      sortOrder: 55,
    },
    {
      name: "Administrative Support",
      slug: "administrative-support",
      description: "Administrative support",
      sortOrder: 56,
    },
  ];
  for (const c of categoryData) {
    await db.insert(categories).values(c).onConflictDoNothing();
  }
  console.log("Categories seeded");

  const settingsData = [
    {
      key: "platform.name",
      value: "Task 4 Cash",
      description: "Platform display name",
      isPublic: true,
    },
    {
      key: "platform.tagline",
      value: "Post a task. Get it done. Get paid.",
      description: "Platform tagline",
      isPublic: true,
    },
    {
      key: "platform.currency",
      value: "NGN",
      description: "Default currency",
      isPublic: true,
    },
    {
      key: "platform.country",
      value: "NG",
      description: "Initial market country",
      isPublic: true,
    },
    {
      key: "platform.city",
      value: "Lagos",
      description: "Initial market city",
      isPublic: true,
    },
    {
      key: "commission.default_rate",
      value: "0.10",
      description: "Default commission rate",
      isPublic: false,
    },
    {
      key: "payout.minimum_amount",
      value: 500000,
      description: "Minimum payout in kobo (5000 NGN)",
      isPublic: true,
    },
    {
      key: "task.minimum_budget",
      value: 50000,
      description: "Minimum task budget in kobo (500 NGN)",
      isPublic: true,
    },
    {
      key: "booking.auto_release_hours",
      value: 72,
      description: "Hours before auto-release of earnings",
      isPublic: false,
    },
  ];
  for (const s of settingsData) {
    await db.insert(platformSettings).values(s).onConflictDoNothing();
  }
  console.log("Platform settings seeded");

  await db
    .insert(feeRules)
    .values({
      name: "Default marketplace commission",
      scope: "global",
      commissionRate: "0.10",
      CustomerFeeRate: "0",
      fixedFee: 0,
      currency: "NGN",
      isActive: true,
    })
    .onConflictDoNothing();
  console.log("Fee rules seeded");

  const policies = [
    {
      slug: "terms-of-service",
      title: "Terms of Service",
      content: "TODO: legal-reviewed terms.",
    },
    {
      slug: "privacy-policy",
      title: "Privacy Policy",
      content: "TODO: legal-reviewed privacy policy.",
    },
    {
      slug: "refund-policy",
      title: "Refund Policy",
      content: "TODO: legal-reviewed refund policy.",
    },
    {
      slug: "cancellation-policy",
      title: "Cancellation Policy",
      content: "TODO: legal-reviewed cancellation policy.",
    },
    {
      slug: "dispute-policy",
      title: "Dispute Policy",
      content: "TODO: legal-reviewed dispute policy.",
    },
  ];
  for (const p of policies) {
    await db.insert(servicePolicies).values(p).onConflictDoNothing();
  }
  console.log("Service policies seeded");

  const ledgerAccountsData = [
    {
      code: "1000",
      name: "Cash / Provider Settlement",
      type: "asset" as const,
      category: "customer_payment" as const,
      currency: "NGN",
      isSystem: "true",
    },
    {
      code: "2000",
      name: "Tasker Pending Earnings",
      type: "liability" as const,
      category: "tasker_pending" as const,
      currency: "NGN",
      isSystem: "true",
    },
    {
      code: "2100",
      name: "Tasker Available Earnings",
      type: "liability" as const,
      category: "tasker_available" as const,
      currency: "NGN",
      isSystem: "true",
    },
    {
      code: "2200",
      name: "Tasker Reserved Earnings",
      type: "liability" as const,
      category: "tasker_reserved" as const,
      currency: "NGN",
      isSystem: "true",
    },
    {
      code: "4000",
      name: "Platform Commission Revenue",
      type: "revenue" as const,
      category: "platform_commission" as const,
      currency: "NGN",
      isSystem: "true",
    },
    {
      code: "5000",
      name: "Payment Provider Fees",
      type: "expense" as const,
      category: "provider_fee" as const,
      currency: "NGN",
      isSystem: "true",
    },
    {
      code: "3000",
      name: "Refunds Payable",
      type: "liability" as const,
      category: "refund" as const,
      currency: "NGN",
      isSystem: "true",
    },
    {
      code: "3100",
      name: "Reversals",
      type: "liability" as const,
      category: "reversal" as const,
      currency: "NGN",
      isSystem: "true",
    },
  ];
  for (const a of ledgerAccountsData) {
    await db.insert(ledgerAccounts).values(a).onConflictDoNothing();
  }
  console.log("Ledger accounts seeded");

  console.log("Seed complete.");
}

seed()
  .then(async () => {
    console.log("Done");
    await Customer.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error("Seed failed:", err);
    await Customer.end();
    process.exit(1);
  });
