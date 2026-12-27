import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ResetPasswordModal } from "@/components/auth/ResetPasswordModal";
import { DeleteAdminButton } from "@/components/auth/DeleteAdminButton";
import { AddAdminForm } from "./AddAdminForm";
import { ChangePasswordForm } from "./ChangePasswordForm";

export default async function TeamPage() {
  const me = await requireAdmin();
  const users = await prisma.user.findMany({
    where: { role: "admin" },
    orderBy: { createdAt: "asc" },
  });

  const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/settings" className="tap-expand text-sm text-accent hover:underline">
            الإعدادات
          </Link>
          <span className="text-foreground-muted">/</span>
          <h1 className="text-xl font-semibold">المشرفون</h1>
        </div>
        <p className="mt-1 text-sm text-foreground-muted">
          كل المشرفين لهم نفس الصلاحيات الكاملة.
        </p>
      </div>

      <Card className="p-0">
        <div className="overflow-x-auto">
          <table className="stack-table w-full text-sm">
            <thead>
              <tr className="border-b border-border text-right text-foreground-muted">
                <th className="px-4 py-3 font-medium">الاسم</th>
                <th className="px-4 py-3 font-medium">البريد الإلكتروني</th>
                <th className="px-4 py-3 font-medium">الدور</th>
                <th className="px-4 py-3 font-medium">أُضيف في</th>
                <th className="px-4 py-3 font-medium">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-border last:border-0">
                  <td data-title className="px-4 py-3">
                    {u.name || "—"}
                    {u.id === me.id && (
                      <span className="mr-2 text-xs text-foreground-muted">
                        (أنت)
                      </span>
                    )}
                    {u.isSuperAdmin && (
                      <Badge tone="accent" className="mr-2">
                        سوبر أدمن
                      </Badge>
                    )}
                  </td>
                  <td data-label="البريد الإلكتروني" dir="ltr" className="px-4 py-3 text-right">
                    {u.email}
                  </td>
                  <td data-label="الدور" className="px-4 py-3">{u.role}</td>
                  <td data-label="أُضيف في" className="px-4 py-3">{dateFmt.format(u.createdAt)}</td>
                  <td data-actions className="px-4 py-3">
                    {me.isSuperAdmin && u.id !== me.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <ResetPasswordModal userId={u.id} label={u.name || u.email} />
                        <DeleteAdminButton userId={u.id} label={u.name || u.email} />
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-semibold">إضافة مشرف جديد</h2>
        <AddAdminForm />
      </Card>

      <Card>
        <h2 className="mb-1 text-base font-semibold">تغيير كلمة المرور</h2>
        <p className="mb-4 text-sm text-foreground-muted">
          غيّر كلمة مرور حسابك ({me.email}).
        </p>
        <ChangePasswordForm />
      </Card>
    </div>
  );
}
