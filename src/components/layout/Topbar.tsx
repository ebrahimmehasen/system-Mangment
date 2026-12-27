import { signOutAction } from "@/server/auth-actions";
import type { CurrentUser } from "@/lib/auth";
import type { Alert } from "@/lib/services/alerts";
import { SearchBox } from "./SearchBox";
import { NotificationBell } from "@/components/notifications/NotificationBell";

export function Topbar({ user, alerts }: { user: CurrentUser; alerts: Alert[] }) {
  return (
    <header className="app-header flex min-h-14 shrink-0 items-center gap-2 border-b border-border bg-surface px-3 sm:px-4">
      <div className="flex-1">
        <SearchBox />
      </div>
      <NotificationBell alerts={alerts} />
      <div className="hidden text-sm text-foreground-muted sm:block">
        {user.name || user.email}
      </div>
      <form action={signOutAction} className="max-md:hidden">
        <button
          type="submit"
          className="rounded-md px-3 py-1.5 text-sm text-foreground-muted transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          خروج
        </button>
      </form>
    </header>
  );
}
