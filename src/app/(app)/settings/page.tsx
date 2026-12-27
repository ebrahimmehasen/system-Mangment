import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { formatDateTime } from "@/lib/datetime";
import { Card } from "@/components/ui/Card";
import { AppDownloadCard } from "@/components/layout/AppDownloadCard";
import { TelegramLinkCard } from "@/components/telegram/TelegramLinkCard";

const PAGES = [
  { href: "/team", title: "المشرفون", text: "ضيف مشرفين وتابع حساباتهم." },
  { href: "/audit-logs", title: "سجل التدقيق", text: "كل تغيير حصل على السيستم، ومين عمله وإمتى." },
];

export default async function SettingsPage() {
  const user = await requireAdmin();
  const link = await prisma.telegramLink.findUnique({
    where: { userId: user.id },
    select: { chatId: true, linkedAt: true },
  });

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
      <TelegramLinkCard linkedAt={link?.chatId && link.linkedAt ? formatDateTime(link.linkedAt) : null} />
      <AppDownloadCard />
    </div>
  );
}
