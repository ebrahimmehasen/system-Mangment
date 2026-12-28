import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { formatDateTime } from "@/lib/datetime";
import { Card } from "@/components/ui/Card";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { AppDownloadCard } from "@/components/layout/AppDownloadCard";
import { TelegramLinkCard } from "@/components/telegram/TelegramLinkCard";

export default async function EmployeeTelegramPage() {
  const user = await requireUser();
  const link = await prisma.telegramLink.findUnique({
    where: { userId: user.id },
    select: { chatId: true, linkedAt: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">الإعدادات</h1>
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
