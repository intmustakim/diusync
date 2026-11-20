import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-[6px] border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none",
  {
    variants: {
      variant: {
        default: "border-[var(--border)] bg-[var(--card)] text-[var(--fg)] shadow-xs",
        secondary:
          "border-[var(--fbd)] bg-[var(--fld)] text-[var(--muted)]",
        destructive:
          "border-rose-500/20 bg-rose-500/10 text-rose-500",
        outline: "border-[var(--border)] text-[var(--fg)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
