import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-linear-to-b from-brand-500 to-brand-600 text-white shadow-xs shadow-brand-900/20 ring-1 ring-inset ring-white/20 hover:from-brand-600 hover:to-brand-700 hover:shadow-md hover:shadow-brand-900/30",
        navy: "bg-navy-900 text-white shadow-xs hover:bg-navy-800 dark:bg-navy-800 dark:hover:bg-navy-700",
        gold: "bg-gold-500 text-navy-950 shadow-xs hover:bg-gold-400 font-extrabold",
        destructive:
          "bg-red-600 text-white shadow-xs hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800",
        outline:
          "border border-navy-900/10 bg-white/80 text-navy-900 shadow-2xs hover:bg-white hover:border-navy-900/20 dark:border-navy-700 dark:bg-navy-900 dark:text-navy-100 dark:hover:bg-navy-800",
        secondary:
          "bg-navy-100 text-navy-900 hover:bg-navy-200 dark:bg-navy-800 dark:text-navy-100 dark:hover:bg-navy-700",
        ghost:
          "text-navy-900 hover:bg-navy-900/5 dark:text-navy-100 dark:hover:bg-white/5",
        link: "text-brand-600 underline-offset-4 hover:underline dark:text-brand-400",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-12 rounded-xl px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };