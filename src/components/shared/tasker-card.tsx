import Link from 'next/link';

export interface TaskerCardProps {
  userId: string;
  name: string | null;
  headline?: string | null;
  averageRating: string;
  totalReviews: number;
  completedTasksCount: number;
  skills: string[];
  isVerified: boolean;
}

export function TaskerCard(props: TaskerCardProps) {
  return (
    <Link
      href={`/taskers/${props.userId}`}
      className="block rounded-xl border border-slate-200 bg-white p-5 transition hover:border-[#087F5B] hover:shadow-sm"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#172B3A] text-lg font-semibold text-white">
          {(props.name ?? '?').charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold text-[#172B3A]">
              {props.name ?? 'Tasker'}
            </p>
            {props.isVerified && (
              <span className="rounded-full bg-[#087F5B]/10 px-2 py-0.5 text-[10px] font-semibold text-[#087F5B]">
                Verified
              </span>
            )}
          </div>
          {props.headline && (
            <p className="truncate text-xs text-slate-500">{props.headline}</p>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-4 text-xs text-slate-600">
        <span>⭐ {Number(props.averageRating).toFixed(1)} ({props.totalReviews})</span>
        <span>{props.completedTasksCount} tasks</span>
      </div>

      {props.skills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {props.skills.slice(0, 4).map((skill) => (
            <span
              key={skill}
              className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
            >
              {skill}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}
