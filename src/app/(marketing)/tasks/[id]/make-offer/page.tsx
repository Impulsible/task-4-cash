import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { db } from '@/db';
import { tasks, users, categories, applications } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth/session';
import { MakeOfferForm } from './make-offer-form';
import {
  ArrowLeft,
  MapPin,
  Tag,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Building2,
} from 'lucide-react';

interface MakeOfferPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: MakeOfferPageProps): Promise<Metadata> {
  const { id } = await params;
  const [task] = await db
    .select({ title: tasks.title })
    .from(tasks)
    .where(eq(tasks.id, id))
    .limit(1);

  return {
    title: task ? `Send Quote: ${task.title} — Task 4 Cash` : 'Make an Offer',
    description: 'Submit your proposal and price quote for this task in Lagos.',
  };
}

function toNaira(amount: number | string | null | undefined): number {
  if (amount == null) return 0;
  if (typeof amount === 'number') {
    if (isNaN(amount) || amount <= 0) return 0;
    if (amount > 0 && amount <= 500) return Math.round(amount * 100);
    if (amount >= 500000) return Math.round(amount / 100);
    return Math.round(amount);
  }
  let str = String(amount).trim().toLowerCase();
  if (!str) return 0;
  const hasK = str.endsWith('k') || str.includes('k');
  const hasM = str.endsWith('m') || str.includes('m');
  str = str.replace(/[₦$£€,\s]/g, '');
  if (hasK) {
    const base = parseFloat(str.replace(/k/g, ''));
    return isNaN(base) ? 0 : Math.round(base * 1000);
  }
  if (hasM) {
    const base = parseFloat(str.replace(/m/g, ''));
    return isNaN(base) ? 0 : Math.round(base * 1000000);
  }
  const num = parseFloat(str);
  if (isNaN(num) || num <= 0) return 0;
  if (num > 0 && num <= 500) return Math.round(num * 100);
  if (num >= 500000) return Math.round(num / 100);
  return Math.round(num);
}

function formatNaira(amount: number | string | null | undefined): string {
  if (amount == null) return '₦0';
  const num = toNaira(amount);
  if (num <= 0) return '₦0';
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(num);
}

async function MakeOfferContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id: taskId } = await params;

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    redirect(`/login?redirect=/tasks/${taskId}/make-offer`);
  }

  // 1. Fetch Task Details
  const [taskData] = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      description: tasks.description,
      budgetMin: tasks.budgetMin,
      budgetMax: tasks.budgetMax,
      city: tasks.city,
      state: tasks.state,
      locationType: tasks.locationType,
      urgency: tasks.urgency,
      status: tasks.status,
      customerId: tasks.customerId,
      createdAt: tasks.createdAt,
      categoryName: categories.name,
      customerName: users.name,
    })
    .from(tasks)
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .leftJoin(users, eq(tasks.customerId, users.id))
    .where(eq(tasks.id, taskId))
    .limit(1);

  if (!taskData) {
    notFound();
  }

  // 2. Prevent Owner from Bidding on their Own Task
  if (taskData.customerId === currentUser.id) {
    return (
      <div className="space-y-6">
        <div>
          <Link
            href={`/tasks/${taskId}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Task Details
          </Link>
        </div>
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-8 text-center text-white">
          <AlertTriangle className="mx-auto h-12 w-12 text-amber-400" />
          <h2 className="mt-4 text-xl font-bold">This is Your Task</h2>
          <p className="mt-2 text-sm text-slate-300">
            You cannot submit a quote on a task you posted. You can manage applicant quotes from your dashboard.
          </p>
          <Link
            href={`/my-tasks/${taskId}/applicants`}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            View Applicant Quotes
          </Link>
        </div>
      </div>
    );
  }

  // 3. Check if Tasker has Already Submitted a Quote
  const [existingApplication] = await db
    .select()
    .from(applications)
    .where(
      and(
        eq(applications.taskId, taskId),
        eq(applications.taskerId, currentUser.id)
      )
    )
    .limit(1);

  if (existingApplication) {
    return (
      <div className="space-y-6">
        <div>
          <Link
            href={`/tasks/${taskId}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Task Details
          </Link>
        </div>
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center text-white">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
          <h2 className="mt-4 text-xl font-bold">Quote Already Submitted</h2>
          <p className="mt-2 text-sm text-slate-300">
            You submitted a quote of{' '}
            <strong className="text-emerald-400">
              {formatNaira(existingApplication.proposedPrice)}
            </strong>{' '}
            for this task (Status:{' '}
            <span className="capitalize font-semibold">{existingApplication.status}</span>).
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/my-applications"
              className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              View My Quotes
            </Link>
            <Link
              href={`/tasks/${taskId}`}
              className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              Back to Task Details
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 4. Check if Task is still Open
  if (taskData.status !== 'open') {
    return (
      <div className="space-y-6">
        <div>
          <Link
            href={`/tasks/${taskId}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Task Details
          </Link>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-white">
          <Clock className="mx-auto h-12 w-12 text-slate-500" />
          <h2 className="mt-4 text-xl font-bold">Task Closed</h2>
          <p className="mt-2 text-sm text-slate-400">
            This task is no longer accepting new quotes (Status: {taskData.status}).
          </p>
          <Link
            href="/tasks"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
          >
            Browse Open Tasks
          </Link>
        </div>
      </div>
    );
  }

  const minNaira = taskData.budgetMin ? toNaira(taskData.budgetMin) : 0;
  const maxNaira = taskData.budgetMax ? toNaira(taskData.budgetMax) : 0;

  // Normalized budget text: avoids "₦12,000 - ₦12,000" duplication
  const budgetText =
    minNaira > 0 && maxNaira > 0
      ? minNaira === maxNaira
        ? formatNaira(minNaira)
        : `${formatNaira(minNaira)} – ${formatNaira(maxNaira)}`
      : minNaira > 0
        ? `From ${formatNaira(minNaira)}`
        : maxNaira > 0
          ? `Up to ${formatNaira(maxNaira)}`
          : 'Open to Offers';

  const defaultQuotePrice = maxNaira > 0 ? maxNaira : minNaira > 0 ? minNaira : 10000;

  // Location display: shows neighborhood/LGA + state
  const locationDisplay = taskData.city
    ? `${taskData.city}, ${taskData.state || 'Lagos'}`
    : `${taskData.state || 'Lagos'}, NG`;

  const customerInitial = (taskData.customerName || 'U').charAt(0).toUpperCase();

  return (
    <div className="space-y-6">
      {/* Navigation Breadcrumb */}
      <div>
        <Link
          href={`/tasks/${taskId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Task Details
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: Offer Submission Form */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8 shadow-xl">
            <div className="mb-6">
              <h2 className="text-xl font-extrabold text-white sm:text-2xl">
                Send Your Proposal & Quote
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Submit your price and tell the customer why you are the best artisan for the job.
              </p>
            </div>

            <MakeOfferForm
              taskId={taskData.id}
              taskTitle={taskData.title}
              defaultPrice={defaultQuotePrice}
            />
          </div>
        </div>

        {/* Right Column: Task Summary & Reference */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="rounded-full bg-slate-800 px-2.5 py-1 text-slate-300 font-semibold flex items-center gap-1">
                <Tag className="h-3 w-3 text-emerald-400" />
                {taskData.categoryName || 'General Trade'}
              </span>
              <span className="rounded-full bg-slate-800/80 px-2.5 py-1 text-slate-400 capitalize">
                {taskData.urgency || 'Normal'} Urgency
              </span>
            </div>

            <h3 className="text-lg font-bold text-white">{taskData.title}</h3>

            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line line-clamp-4">
              {taskData.description}
            </p>

            <div className="border-t border-slate-800 pt-3 space-y-3 text-xs">
              {/* Budget Display */}
              <div className="flex items-center justify-between text-slate-400">
                <span>Customer Budget:</span>
                <span className="font-bold text-emerald-400 text-sm">{budgetText}</span>
              </div>

              {/* Location Display */}
              <div className="flex items-center justify-between text-slate-400">
                <span>Location:</span>
                <span className="font-semibold text-slate-200 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  {locationDisplay}
                </span>
              </div>

              {/* On-Site / Remote Badge */}
              <div className="flex items-center justify-between text-slate-400">
                <span>Work Type:</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-400 border border-emerald-500/20 capitalize">
                  <Building2 className="h-3 w-3" />
                  {taskData.locationType === 'remote' ? 'Remote Task' : 'On-Site / In-Person'}
                </span>
              </div>

              {/* Customer Poster Card */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
                <span className="text-slate-400">Posted By:</span>
                <div className="flex items-center gap-2">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-slate-950">
                    {customerInitial}
                  </div>
                  <span className="font-semibold text-slate-200">
                    {taskData.customerName || 'Verified Customer'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Pro Artisan Tips Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Artisan Safety & Escrow Policy
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">•</span>
                Never travel or start work until the customer completes payment into escrow.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">•</span>
                Ensure your proposed price covers all equipment, transport, and labor costs.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">•</span>
                Payouts transfer straight to your bank account as soon as the customer approves your completion.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function MakeOfferSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-4 w-32 rounded bg-slate-800" />
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="h-96 rounded-2xl bg-slate-900/60 border border-slate-800 lg:col-span-7" />
        <div className="h-64 rounded-2xl bg-slate-900/60 border border-slate-800 lg:col-span-5" />
      </div>
    </div>
  );
}

export default function MakeOfferPage({ params }: MakeOfferPageProps) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 antialiased py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <Suspense fallback={<MakeOfferSkeleton />}>
          <MakeOfferContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}