import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-[12px] border border-[var(--fbd)] bg-[var(--fld)] px-3.5 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--muted)] transition-colors focus-visible:outline-none focus-visible:border-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
