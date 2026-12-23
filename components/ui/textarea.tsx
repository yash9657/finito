import * as React from "react";
import { cn } from "@/lib/utils";

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "flex min-h-20 w-full rounded-md border border-field bg-background px-3 py-2 text-base sm:text-sm text-foreground placeholder:text-muted disabled:cursor-not-allowed disabled:bg-card-hover disabled:text-muted",
        className,
      )}
      {...props}
    />
  );
}
