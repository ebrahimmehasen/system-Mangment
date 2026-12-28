import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { formatDateTime } from "@/lib/datetime";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { ResetPasswordModal } from "@/components/auth/ResetPasswordModal";
import { AppDownloadCard } from "@/components/layout/AppDownloadCard";
import { TelegramLinkCard } from "@/components/telegram/TelegramLinkCard";

const PAGES = [
  { href: "/team", title: "المشرفون", text: "ضيف مشرفين وتابع حساباتهم." },
  { href: "/audit-logs", title: "سجل التدقيق", text: "كل تغيير حصل على السيستم، ومين عمله وإمتى." },
];

export default async function SettingsPage() {
  const user = await requireAdmin();
  const [link, accounts] = await Promise.all([
    prisma.telegramLink.findUnique({
      where: { userId: user.id },
      select: { chatId: true, linkedAt: true },
    }),
    prisma.user.findMany({
      where: { id: { not: user.id }, isSuperAdmin: false },
      orderBy: [{ role: "asc" }, { name: "asc" }],
      select: { id: true, name: true, email: true, role: true },
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">الإعدادات</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {PAGES.map((p) => (
          <Link key={p.href} href={p.href} className="group">
            <Card className="h-full transition-colors group-hover:border-accent">
              <h2 className="text-base font-semibold text-accent">{p.title}</h2>
              <p className="mt-1 text-sm text-foreground-muted">{p.text}</p>
            </Card>
          </Link>
        ))}
      </div>
      <Card>
        <h2 className="mb-1 text-base font-semibold">باسورد مؤقت لحساب تاني</h2>
        <p className="mb-4 text-sm text-foreground-muted">
          اختار الحساب، والسيستم يعمل له كلمة مرور جديدة تبعتها لصاحبه.
        </p>
        {accounts.length === 0 && (
          <p className="text-sm text-foreground-muted">مفيش حسابات تانية.</p>
        )}
        <ul className="divide-y divide-border">
          {accounts.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  {a.name || a.email}
                  <Badge tone={a.role === "admin" ? "accent" : "neutral"}>
                    {a.role === "admin" ? "مشرف" : "موظف"}
                  </Badge>
                </p>
                <p dir="ltr" className="mt-0.5 break-all text-right text-xs text-foreground-muted">
                  {a.email}
                </p>
              </div>
              <ResetPasswordModal userId={a.id} label={a.name || a.email} />
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="mb-1 text-base font-semibold">تغيير كلمة المرور</h2>
        <p className="mb-4 text-sm text-foreground-muted">غيّر كلمة مرور حسابك ({user.email}).</p>
        <ChangePasswordForm />
      </Card>
      <TelegramLinkCard linkedAt={link?.chatId && link.linkedAt ? formatDateTime(link.linkedAt) : null} />
      <AppDownloadCard />
    </div>
  );
}
