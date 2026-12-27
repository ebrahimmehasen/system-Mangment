import { requireAdmin } from "@/lib/auth";
import { getActiveAlerts } from "@/lib/get-alerts";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { AppDownloadLink } from "@/components/layout/AppDownloadLink";
import { BottomNav } from "@/components/layout/BottomNav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Pages repeat this check: a layout redirect does not stop the page itself
  // from rendering and sending its data in the response.
  const user = await requireAdmin();
  const alerts = await getActiveAlerts(user.id);

  return (
    <div className="flex min-h-dvh w-full">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar user={user} alerts={alerts} />
        <main className="app-main flex-1 overflow-x-hidden p-4 md:p-6">
          {children}
          <AppDownloadLink />
        </main>
      </div>
      <BottomNav portal="admin" userName={user.name || user.email} />
    </div>
  );
}
