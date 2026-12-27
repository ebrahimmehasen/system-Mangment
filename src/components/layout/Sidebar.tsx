"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { Logo } from "@/components/Logo";
import { NAV, isActive } from "./nav";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-l border-border bg-surface p-4 pt-[max(1rem,env(safe-area-inset-top))] md:flex">
      <Link
        href="/dashboard"
        className="mb-6 flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-surface-2"
      >
        <Logo size={26} />
        <span dir="ltr" className="text-sm font-semibold tracking-tight">
          404 LEGEND
        </span>
      </Link>

      <nav className="flex flex-col gap-1">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-md px-3 py-2 text-sm transition-colors",
              isActive(pathname, item.href)
                ? "bg-accent/10 text-accent"
                : "text-foreground-muted hover:bg-surface-2 hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
