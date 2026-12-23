import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "bg-brand-500/15 text-brand-700 ring-1 ring-inset ring-brand-500/25 dark:bg-brand-400/20 dark:text-brand-300",
        navy: "bg-navy-900 text-white dark:bg-navy-800",
        gold: "bg-gold-500/20 text-gold-800 ring-1 ring-inset ring-gold-500/30 dark:bg-gold-400/20 dark:text-gold-300",
        secondary:
          "bg-navy-100 text-navy-800 dark:bg-navy-800 dark:text-navy-200",
        destructive:
          "bg-red-500/15 text-red-700 ring-1 ring-inset ring-red-500/25 dark:bg-red-400/20 dark:text-red-300",
        outline: "border border-navy-200 text-navy-800 dark:border-navy-700 dark:text-navy-200",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };