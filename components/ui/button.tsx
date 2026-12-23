import * as React from "react";
import { cn } from "@/lib/utils";

type Variant =
  | "default"
  | "accent"
  | "outline"
  | "ghost"
  | "warning"
  | "destructive";
type Size = "default" | "sm" | "lg" | "icon";

const variants: Record<Variant, string> = {
  default: "border border-field bg-card text-foreground hover:bg-card-hover",
  accent: "bg-accent text-on-accent hover:bg-accent-strong",
  outline:
    "border border-field bg-transparent text-foreground hover:bg-card-hover",
  ghost: "bg-transparent text-foreground hover:bg-card-hover",
  warning:
    "border border-warning bg-transparent text-warning hover:bg-card-hover",
  destructive:
    "border border-error bg-transparent text-error hover:bg-error hover:text-background",
};

const sizes: Record<Size, string> = {
  default: "min-h-11 px-4 py-2",
  sm: "min-h-9 px-3 text-sm",
  lg: "min-h-12 px-6",
  icon: "h-11 w-11",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

/** The same look for a link, so navigation stays an <a> and never wraps a <button>. */
export function buttonStyles({
  variant = "default",
  size = "default",
  className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-md text-[15px] font-semibold transition-colors disabled:pointer-events-none disabled:border-transparent disabled:bg-border disabled:text-muted",
    variants[variant],
    sizes[size],
    className,
  );
}

export function Button({
  className,
  variant = "default",
  size = "default",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      {...props}
    />
  );
}
