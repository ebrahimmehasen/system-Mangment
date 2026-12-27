"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/cn";
import { signOutAction } from "@/server/auth-actions";
import { ADMIN_TABS, EMPLOYEE_NAV, EMPLOYEE_TABS, NAV, isActive, type TabIcon } from "./nav";

const ICONS: Record<TabIcon, string> = {
  home: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  tasks: "M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M4 20l1.5 1.5L8 19M12 6h8M12 13h8M12 20h8",
  projects: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  money: "M3 6h18v12H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M6.5 12h.01M17.5 12h.01",
  target: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 12h.01",
  more: "M4 6h16M4 12h16M4 18h16",
};

function Tab({ icon, label, active }: { icon: TabIcon; label: string; active: boolean }) {
  return (
    <span
      className={cn(
        "flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium",
        active ? "text-accent" : "text-foreground-muted",
      )}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d={ICONS[icon]} />
      </svg>
      {label}
    </span>
  );
}

/** Phone navigation: four main tabs, and a sheet with every page. */
export function BottomNav({ portal, userName }: { portal: "admin" | "employee"; userName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const tabs = portal === "admin" ? ADMIN_TABS : EMPLOYEE_TABS;
  const all = portal === "admin" ? NAV : EMPLOYEE_NAV;

  return (
    <>
      <nav
        aria-label="التنقل الرئيسي"
        className="bottom-nav no-print fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid grid-cols-5">
          {tabs.map((t) => {
            const active = isActive(pathname, t.href);
            return (
              <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}>
                <Tab icon={t.icon} label={t.label} active={active} />
              </Link>
            );
          })}
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <Tab icon="more" label="المزيد" active={!tabs.some((t) => isActive(pathname, t.href))} />
          </button>
        </div>
      </nav>

      <Modal open={open} onClose={() => setOpen(false)} title={userName}>
        <nav aria-label="كل الصفحات" className="grid grid-cols-2 gap-2">
          {all.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "rounded-md border border-border px-3 text-sm",
                isActive(pathname, item.href) ? "bg-accent/10 text-accent" : "bg-surface-2",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <form action={signOutAction} className="mt-4">
          <Button type="submit" variant="secondary" className="w-full">
            تسجيل الخروج
          </Button>
        </form>
      </Modal>
    </>
  );
}
