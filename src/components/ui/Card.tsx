import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "card rounded-lg border border-border bg-surface shadow-sm",
        className,
      )}
      {...props}
    />
  );
}
