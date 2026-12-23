import Link from 'next/link';
import { formatMoney } from '@/lib/payments/money';

export interface TaskCardProps {
  id: string;
  title: string;
  description: string;
  categoryName?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  currency: string;
  city?: string | null;
  status: string;
  publishedAt?: Date | null;
}

const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  open: 'Open',
  reviewing_applications: 'Reviewing',
  assigned: 'Assigned',
  in_progress: 'In progress',
  submitted_for_completion: 'Submitted',
  completed: 'Completed',
  disputed: 'Disputed',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

export function TaskCard(props: TaskCardProps) {
  const budget =
    props.budgetMin != null && props.budgetMax != null
      ? `${formatMoney(props.budgetMin, props.currency)} – ${formatMoney(props.budgetMax, props.currency)}`
      : props.budgetMin != null
      ? `From ${formatMoney(props.budgetMin, props.currency)}`
      : props.budgetMax != null
      ? `Up to ${formatMoney(props.budgetMax, props.currency)}`
      : 'Budget negotiable';

  return (
    <Link
      href={`/tasks/${props.id}`}
      className="block rounded-xl border border-slate-200 bg-white p-5 transition hover:border-[#087F5B] hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="line-clamp-2 text-base font-semibold text-[#172B3A]">{props.title}</h3>
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
          {STATUS_LABEL[props.status] ?? props.status}
        </span>
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-slate-600">{props.description}</p>
      <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
        {props.categoryName && (
          <span className="rounded-full bg-[#087F5B]/10 px-2 py-1 text-[#087F5B]">
            {props.categoryName}
          </span>
        )}
        {props.city && <span className="rounded-full bg-slate-100 px-2 py-1">{props.city}</span>}
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm font-semibold text-[#172B3A] tabular-nums">{budget}</span>
        {props.publishedAt && (
          <span className="text-xs text-slate-500">
            {props.publishedAt.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}
          </span>
        )}
      </div>
    </Link>
  );
}
