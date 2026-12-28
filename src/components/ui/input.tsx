import * as React from "react";

import { InputWaktu } from "@/components/ui/input-waktu";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    // Tanggal dan jam memakai pemilih sendiri, bukan popup bawaan HP.
    if (type === "date" || type === "time" || type === "datetime-local") {
      return <InputWaktu ref={ref} type={type} className={className} {...props} />;
    }
    return (
      <input
        type={type}
        className={cn(
          "flex h-12 w-full min-w-0 rounded-xl border border-input bg-card px-4 py-1 text-base shadow-soft transition-[box-shadow,border-color] file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground/80 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:opacity-50",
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
