import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Pagination } from "@/components/ui/Pagination";
import {
  BRANCHES_LABELS,
  companySizeLabel,
  targetClientListWhere,
  TARGET_CLIENT_ORDER,
  TARGET_CLIENT_STATUS_LABELS,
  type TargetClientFilters,
} from "@/lib/services/target-clients";
import { createTargetClientAction } from "@/server/target-client-actions";
import { TargetClientFormModal } from "./TargetClientFormModal";
import { TargetClientsToolbar } from "./TargetClientsToolbar";

const PAGE_SIZE = 10;

const STATUS_TONE: Record<string, "neutral" | "success" | "warning" | "danger" | "accent"> = {
  available: "success",
  claimed: "accent",
  won: "success",
  lost: "danger",
  inactive: "neutral",
};

export default async function TargetClientsPage({
  searchParams,
}: {
  searchParams: Promise<Partial<TargetClientFilters> & { page?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;

  const { page: rawPage, ...filters } = sp;
  const page = Math.max(1, Number(rawPage) || 1);
  const filtered = Object.values(filters).some(Boolean);

  const where = targetClientListWhere({ ...filters, q: filters.q ?? "" });

  const [total, areas, industries, targetClients] = await Promise.all([
    prisma.targetClient.count({ where }),
    prisma.targetClient.groupBy({ by: ["area"], where: { area: { not: null } }, orderBy: { area: "asc" } }),
    prisma.targetClient.groupBy({ by: ["industry"], where: { industry: { not: null } }, orderBy: { industry: "asc" } }),
    prisma.targetClient.findMany({
      where,
      orderBy: TARGET_CLIENT_ORDER,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { claimedBy: { select: { name: true } } },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const makeHref = (p: number) => {
    const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v) as [string, string][]);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/target-clients?${qs}` : "/target-clients";
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">العملاء المستهدفون</h1>
          <p className="mt-1 text-sm text-foreground-muted">{total} عميل مستهدف</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/target-clients/messages"
            className="inline-flex items-center rounded-md border border-border bg-surface-2 px-4 py-2 text-sm font-medium hover:text-accent"
          >
            رسايل الواتساب
          </Link>
          <TargetClientFormModal
            mode="create"
            action={createTargetClientAction}
            triggerLabel="+ عميل مستهدف جديد"
          />
        </div>
      </div>

      <TargetClientsToolbar
        areas={areas.map((a) => a.area!)}
        industries={industries.map((i) => i.industry!)}
      />

      <Card className="p-0">
        <div className="overflow-x-auto">
          <table className="stack-table w-full text-sm">
            <thead>
              <tr className="border-b border-border text-right text-foreground-muted">
                <th className="px-4 py-3 font-medium">اسم الشركة</th>
                <th className="px-4 py-3 font-medium">حجم الشركة</th>
                <th className="px-4 py-3 font-medium">المجال</th>
                <th className="px-4 py-3 font-medium">المنطقة</th>
                <th className="px-4 py-3 font-medium">الفروع</th>
                <th className="px-4 py-3 font-medium">شغال عليه</th>
                <th className="px-4 py-3 font-medium">الحالة</th>
                <th className="px-4 py-3 font-medium">ظاهر للموظفين</th>
              </tr>
            </thead>
            <tbody>
              {targetClients.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-foreground-muted">
                    {filtered
                      ? "لا توجد نتائج مطابقة."
                      : "لا يوجد عملاء مستهدفون بعد. ابدأ بإضافة عميل جديد."}
                  </td>
                </tr>
              )}
              {targetClients.map((t) => (
                <tr
                  key={t.id}
                  className="border-b border-border last:border-0 hover:bg-surface-2/50"
                >
                  <td data-title className="px-4 py-3">
                    <Link
                      href={`/target-clients/${t.id}`}
                      className="text-accent hover:underline"
                    >
                      {t.companyName}
                    </Link>
                  </td>
                  <td data-label="حجم الشركة" className="px-4 py-3 text-foreground-muted">{companySizeLabel(t) || "—"}</td>
                  <td data-label="المجال" className="px-4 py-3 text-foreground-muted">{t.industry || "—"}</td>
                  <td data-label="المنطقة" className="px-4 py-3 text-foreground-muted">{t.area || "—"}</td>
                  <td data-label="الفروع" className="px-4 py-3 text-foreground-muted">
                    {t.branches ? BRANCHES_LABELS[t.branches] : "—"}
                  </td>
                  <td data-label="شغال عليه" className="px-4 py-3 text-foreground-muted">
                    {t.claimedBy?.name || "—"}
                  </td>
                  <td data-label="الحالة" className="px-4 py-3">
                    <Badge tone={STATUS_TONE[t.status]}>
                      {TARGET_CLIENT_STATUS_LABELS[t.status]}
                    </Badge>
                  </td>
                  <td data-label="ظاهر للموظفين" className="px-4 py-3">
                    {t.hidden ? (
                      <Badge tone="neutral">مخفي</Badge>
                    ) : (
                      <Badge tone="success">ظاهر</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Pagination page={page} totalPages={totalPages} makeHref={makeHref} />
    </div>
  );
}
