import { cn } from "@/lib/utils";

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-xl bg-navy-900/10 dark:bg-white/10",
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };