"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/server/auth-actions";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/cn";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import type { Alert } from "@/lib/services/alerts";
import { EMPLOYEE_NAV, isActive } from "./nav";

export function EmployeePortalHeader({
  employeeName,
  alerts,
}: {
  employeeName: string;
  alerts: Alert[];
}) {
  const pathname = usePathname();

  return (
    <header className="app-header border-b border-border bg-surface">
      <div className="flex h-14 items-center gap-4 px-3 sm:px-4">
        <Link href="/employee" className="tap-expand flex items-center gap-2">
          <Logo size={28} />
          <span dir="ltr" className="hidden text-sm font-semibold tracking-tight sm:block">
            404 LEGEND
          </span>
        </Link>
        <nav className="flex flex-1 items-center gap-1 overflow-x-auto max-md:invisible">
          {EMPLOYEE_NAV.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition-colors",
                  active
                    ? "bg-accent/10 text-accent"
                    : "text-foreground-muted hover:bg-surface-2 hover:text-foreground",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <NotificationBell alerts={alerts} />
        <div className="hidden text-sm text-foreground-muted sm:block">{employeeName}</div>
        <form action={signOutAction} className="max-md:hidden">
          <button
            type="submit"
            className="rounded-md px-3 py-1.5 text-sm text-foreground-muted transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            خروج
          </button>
        </form>
      </div>
    </header>
  );
}
