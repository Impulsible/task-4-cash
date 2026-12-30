import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/modules/admin/guard";
import { db } from "@/db";
import {
  tasks,
  users,
  categories,
  applications,
  taskerProfiles,
  bookings,
  disputes,
} from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { formatMoney } from "@/lib/payments/money";
import {
  ArrowLeft,
  ArrowUpRight,
  MapPin,
  Clock,
  ShieldCheck,
  User,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
} from "lucide-react";

export const metadata = {
  title: "Task Inspection | TASK 4 CASH Admin",
};

interface AdminTaskDetailsPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminTaskDetailsPage({
  params,
}: AdminTaskDetailsPageProps) {
  await requireAdminSession();
  const { id: taskId } = await params;

  // 1. Fetch Task Details with Customer and Category
  const [taskData] = await db
    .select({
      task: tasks,
      customer: {
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        image: users.image,
        createdAt: users.createdAt,
      },
      category: {
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
      },
    })
    .from(tasks)
    .leftJoin(users, eq(tasks.customerId, users.id))
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .where(eq(tasks.id, taskId))
    .limit(1)
    .catch(() => []);

  if (!taskData || !taskData.task) {
    notFound();
  }

  const { task, customer, category } = taskData;

  // 2. Fetch All Proposals / Applications submitted for this task
  const taskApplicationsList = await db
    .select({
      application: applications,
      tasker: {
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        image: users.image,
      },
      profile: {
        isVerified: taskerProfiles.isVerified,
      },
    })
    .from(applications)
    .leftJoin(users, eq(applications.taskerId, users.id))
    .leftJoin(taskerProfiles, eq(taskerProfiles.userId, users.id))
    .where(eq(applications.taskId, taskId))
    .orderBy(desc(applications.createdAt))
    .catch(() => []);

  // 3. Fetch Associated Booking (if task was assigned / in progress / completed)
  const [bookingData] = await db
    .select({
      booking: bookings,
      tasker: {
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
      },
    })
    .from(bookings)
    .leftJoin(users, eq(bookings.taskerId, users.id))
    .where(eq(bookings.taskId, taskId))
    .limit(1)
    .catch(() => []);

  // 4. Fetch Any Associated Dispute
  let activeDispute = null;
  if (bookingData?.booking?.id) {
    const [disputeRecord] = await db
      .select()
      .from(disputes)
      .where(eq(disputes.bookingId, bookingData.booking.id))
      .limit(1)
      .catch(() => []);
    activeDispute = disputeRecord || null;
  }

  // Helper formatting for budget
  const min = Number(task.budgetMin || 0);
  const max = Number(task.budgetMax || 0);
  let budgetDisplay = "Negotiable";
  if (min > 0 && max > 0 && min !== max) {
    budgetDisplay = `${formatMoney(min)} - ${formatMoney(max)}`;
  } else if (min > 0) {
    budgetDisplay = formatMoney(min);
  } else if (max > 0) {
    budgetDisplay = formatMoney(max);
  }

  // Location string
  const locationDisplay =
    task.locationType === "remote"
      ? "Remote / Online Task"
      : [task.address, task.city || task.lga, task.state || "Lagos"]
          .filter(Boolean)
          .join(", ") || "Lagos, Nigeria";

  // Financial calculations for booking (using agreedPrice)
  const agreedPrice = Number(bookingData?.booking?.agreedPrice || min || 0);
  const platformFee = Math.round(agreedPrice * 0.1);
  const taskerNet = agreedPrice - platformFee;

  // Status Badge configurations
  const statusStyles: Record<string, { bg: string; label: string }> = {
    open: {
      bg: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800",
      label: "Open Bidding",
    },
    assigned: {
      bg: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800",
      label: "Assigned",
    },
    in_progress: {
      bg: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/30 dark:text-indigo-400 dark:border-indigo-800",
      label: "In Progress",
    },
    completed: {
      bg: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-800",
      label: "Completed",
    },
    cancelled: {
      bg: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-800",
      label: "Cancelled",
    },
  };

  const currentStatus = statusStyles[task.status] || {
    bg: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300",
    label: task.status,
  };

  // Determine booking confirmation stages
  const booking = bookingData?.booking;
  const isEscrowFunded = Boolean(
    booking && booking.status !== "awaiting_payment",
  );
  const isTaskerDone = Boolean(
    booking &&
    (booking.status === "submitted" || booking.status === "completed"),
  );
  const isClientConfirmed = Boolean(
    booking && (booking.completedAt || booking.status === "completed"),
  );

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/admin/tasks"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#087F5B] dark:text-slate-400 dark:hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Tasks Directory</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              {task.title}
            </h1>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider ${currentStatus.bg}`}
            >
              {currentStatus.label}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Task ID:{" "}
            <code className="font-mono text-slate-600 dark:text-slate-300">
              {task.id}
            </code>
          </p>
        </div>

        {/* Quick Action Links */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/tasks/${task.id}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-all"
          >
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
            <span>Public Task Page</span>
          </Link>
          {booking && (
            <Link
              href={`/bookings/${booking.id}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F5B] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#066c4d] transition-all"
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Open Booking Workspace</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-80" />
            </Link>
          )}
        </div>
      </div>

      {/* Dispute Alert Banner (if any) */}
      {activeDispute && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 p-4 dark:border-rose-900/50 dark:bg-rose-950/30">
          <ShieldAlert className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
          <div className="flex-1 text-xs">
            <p className="font-black text-rose-900 dark:text-rose-300">
              Active Dispute Tribunal Case:{" "}
              {activeDispute.category || "Task Discrepancy"}
            </p>
            <p className="mt-1 text-rose-700 dark:text-rose-400">
              {activeDispute.description ||
                "A dispute has been raised on this booking workspace."}
            </p>
          </div>
          <Link
            href="/admin/disputes"
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-rose-700 transition-colors"
          >
            Open Tribunal
          </Link>
        </div>
      )}

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2-Columns: Task Details & Applications */}
        <div className="space-y-6 lg:col-span-2">
          {/* Card 1: Task Overview & Scope */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-400">
              Task Specification & Scope
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Category
                </span>
                <p className="mt-1 text-xs font-bold text-slate-900 dark:text-white">
                  {category?.name || "General Service"}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Budget Range
                </span>
                <p className="mt-1 text-xs font-black text-[#087F5B] dark:text-emerald-400">
                  {budgetDisplay}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Urgency
                </span>
                <p className="mt-1 text-xs font-bold capitalize text-slate-900 dark:text-white">
                  {task.urgency || "Standard"}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Location Type
                </span>
                <p className="mt-1 text-xs font-bold capitalize text-slate-900 dark:text-white">
                  {task.locationType || "Onsite"}
                </p>
              </div>
            </div>

            {/* Description */}
            <div className="mt-4">
              <span className="text-[10px] font-bold uppercase text-slate-400">
                Full Description
              </span>
              <div className="mt-2 rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:bg-slate-800/50 dark:text-slate-300 whitespace-pre-wrap">
                {task.description || "No description provided."}
              </div>
            </div>

            {/* Location Details */}
            <div className="mt-4 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="font-semibold">{locationDisplay}</span>
            </div>
          </div>

          {/* Card 2: Active Booking & Escrow Workspace */}
          {booking && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
                    <Briefcase className="h-3.5 w-3.5" />
                  </span>
                  <h2 className="text-sm font-black text-slate-900 dark:text-white">
                    Assigned Escrow Booking
                  </h2>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300 capitalize">
                  {booking.status.replace("_", " ")}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/40">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Assigned Tasker
                  </span>
                  <p className="mt-1 text-xs font-bold text-slate-900 dark:text-white">
                    {bookingData.tasker?.name || "Tasker"}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {bookingData.tasker?.email}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/40">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Escrow Status
                  </span>
                  <p className="mt-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 capitalize">
                    {isEscrowFunded
                      ? "Funded in Escrow Vault"
                      : "Awaiting Client Payment"}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {booking.createdAt
                      ? new Date(booking.createdAt).toLocaleDateString("en-NG")
                      : "Pending"}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/40">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Agreed Price
                  </span>
                  <p className="mt-1 text-xs font-black text-[#087F5B] dark:text-emerald-400">
                    {formatMoney(agreedPrice)}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Net: {formatMoney(taskerNet)} • Fee:{" "}
                    {formatMoney(platformFee)}
                  </p>
                </div>
              </div>

              {/* Dual Confirmation Tracker */}
              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/20">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Dual-Confirmation Settlement Status
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    {isTaskerDone ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Clock className="h-4 w-4 text-slate-400" />
                    )}
                    <span className="text-slate-700 dark:text-slate-300">
                      Tasker Done:{" "}
                      <strong className="font-bold">
                        {isTaskerDone ? "Submitted" : "In Progress"}
                      </strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isClientConfirmed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Clock className="h-4 w-4 text-slate-400" />
                    )}
                    <span className="text-slate-700 dark:text-slate-300">
                      Client Approved:{" "}
                      <strong className="font-bold">
                        {isClientConfirmed ? "Confirmed & Released" : "Pending"}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Card 3: Tasker Applications & Bids */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                  <User className="h-3.5 w-3.5" />
                </span>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">
                  Received Proposals & Bids ({taskApplicationsList.length})
                </h2>
              </div>
            </div>

            {taskApplicationsList.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No taskers have submitted bids for this task yet.
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {taskApplicationsList.map(
                  ({ application, tasker, profile }) => (
                    <div
                      key={application.id}
                      className="py-3.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 dark:text-white text-xs">
                              {tasker?.name || "Tasker"}
                            </span>
                            {profile?.isVerified && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                                <ShieldCheck className="h-2.5 w-2.5" />
                                <span>Verified</span>
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {tasker?.email || tasker?.phone}
                          </p>
                          {application.proposal && (
                            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 italic bg-slate-50 dark:bg-slate-800/40 p-2 rounded-lg">
                              &ldquo;{application.proposal}&rdquo;
                            </p>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-xs font-black text-[#087F5B] dark:text-emerald-400">
                            {formatMoney(
                              Number(application.proposedPrice || 0),
                            )}
                          </div>
                          <span className="inline-block mt-1 rounded px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {application.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  ),
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right 1-Column: Client Card & Financial Ledger Breakdown */}
        <div className="space-y-6">
          {/* Client Profile Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Client Information
            </h3>

            <div className="mt-4 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#087F5B]/10 font-black text-[#087F5B] dark:bg-[#087F5B]/20">
                {customer?.name?.charAt(0).toUpperCase() || "C"}
              </div>
              <div className="overflow-hidden">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {customer?.name || "Anonymous Client"}
                </p>
                <p className="truncate text-[10px] text-slate-400">
                  {customer?.email}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
              <div className="flex justify-between">
                <span>Phone:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {customer?.phone || "Not provided"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Customer ID:</span>
                <span className="font-mono text-[10px] text-slate-500">
                  {customer?.id ? `${customer.id.substring(0, 12)}...` : "N/A"}
                </span>
              </div>
            </div>

            {customer?.id && (
              <Link
                href={`/admin/users?q=${encodeURIComponent(customer.email || "")}`}
                className="mt-4 flex w-full items-center justify-center gap-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
              >
                <span>View User in Directory</span>
                <ArrowUpRight className="h-3 w-3 text-slate-400" />
              </Link>
            )}
          </div>

          {/* Financial Escrow Summary */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Escrow & Fee Breakdown
            </h3>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Agreed / Gross Escrow</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {formatMoney(agreedPrice)}
                </span>
              </div>

              <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                <span>Tasker Net Payout (90%)</span>
                <span className="font-bold">{formatMoney(taskerNet)}</span>
              </div>

              <div className="flex items-center justify-between text-indigo-600 dark:text-indigo-400">
                <span>Platform Commission (10%)</span>
                <span className="font-bold">{formatMoney(platformFee)}</span>
              </div>

              <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="flex items-center justify-between text-slate-500 text-[11px]">
                  <span>Escrow Ledger Account</span>
                  <span className="font-mono font-semibold">
                    ESCROW_VAULT_LIABILITY
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* System Audit Timestamps */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
              System Audit Metadata
            </h3>

            <div className="mt-3 space-y-2 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex justify-between">
                <span>Created At:</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {new Date(task.createdAt).toLocaleString("en-NG")}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Last Updated:</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {new Date(task.updatedAt).toLocaleString("en-NG")}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Budget Type:</span>
                <span className="font-semibold capitalize text-slate-700 dark:text-slate-300">
                  {task.budgetType || "Escrow Fixed"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
