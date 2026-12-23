import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant =
  | "default"
  | "muted"
  | "accent"
  | "warning"
  | "error"
  | "running"
  | "waiting";

// A status is a word in its own colour. Only `waiting`, which means a person has to act, gets a fill.
const badgeVariants: Record<BadgeVariant, string> = {
  default: "text-foreground",
  muted: "text-muted",
  accent: "text-accent",
  warning: "text-warning",
  error: "text-error",
  running: "text-running",
  waiting: "whitespace-nowrap rounded-[5px] bg-waiting px-2 py-0.5 text-on-waiting",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[13px] font-semibold leading-5",
        badgeVariants[variant],
        className,
      )}
      {...props}
    />
  );
}
