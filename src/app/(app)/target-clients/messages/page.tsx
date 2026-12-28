import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { APP_TZ } from "@/lib/datetime";
import { getLeadActors } from "@/lib/lead-actors";
import { prisma } from "@/lib/db/prisma";
import { Card } from "@/components/ui/Card";
import { Pagination } from "@/components/ui/Pagination";
import { WhatsappMessageForm } from "@/components/target-clients/WhatsappMessageForm";
import { toWhatsappNumber } from "@/lib/services/target-clients";

const PAGE_SIZE = 10;

const TABS = { ready: "جاهزة للإرسال", sent: "اتبعتت", "no-mobile": "من غير موبايل" } as const;
type Tab = keyof typeof TABS;

export default async function WhatsappMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const tab: Tab = sp.tab && Object.hasOwn(TABS, sp.tab) ? (sp.tab as Tab) : "ready";

  // shortcut: reads every lead that has a message to sort them into tabs, fine for hundreds; filter in SQL past a few thousand.
  const leads = (
    await prisma.targetClient.findMany({
      where: { whatsappMessage: { not: null }, status: { not: "inactive" } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        companyName: true,
        contactPhones: true,
        socialLinks: true,
        whatsappMessage: true,
        whatsappSentAt: true,
      },
    })
  ).map((l) => {
    const number = toWhatsappNumber((l.socialLinks as Record<string, string> | null)?.whatsapp);
    const state: Tab = l.whatsappSentAt ? "sent" : number ? "ready" : "no-mobile";
    return { ...l, number, state };
  });

  const inTab = leads.filter((l) => l.state === tab);
  const totalPages = Math.max(1, Math.ceil(inTab.length / PAGE_SIZE));
  const page = Math.min(totalPages, Math.max(1, Number(sp.page) || 1));
  const shown = inTab.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const { sentBy } = await getLeadActors(shown.map((l) => l.id));

  const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short", timeZone: APP_TZ });
  const makeHref = (t: Tab, p = 1) => `/target-clients/messages?tab=${t}${p > 1 ? `&page=${p}` : ""}`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/target-clients" className="tap-expand text-sm text-accent hover:underline">
            العملاء المستهدفون
          </Link>
          <span className="text-foreground-muted">/</span>
          <h1 className="text-xl font-semibold">رسايل الواتساب</h1>
        </div>
        <p className="mt-1 text-sm text-foreground-muted">
          راجع الرسالة وعدّلها، وزرار الإرسال بيفتح واتساب والرسالة جاهزة.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <Link
            key={t}
            href={makeHref(t)}
            aria-current={tab === t ? "page" : undefined}
            className={`inline-flex items-center rounded-md border border-border px-3 py-1.5 text-sm ${
              tab === t ? "bg-accent/10 text-accent" : "text-foreground-muted hover:bg-surface-2"
            }`}
          >
            {TABS[t]} ({leads.filter((l) => l.state === t).length})
          </Link>
        ))}
      </div>

      {shown.length === 0 && (
        <Card>
          <p className="text-sm text-foreground-muted">مفيش رسايل هنا.</p>
        </Card>
      )}
      {shown.map((l) => (
        <Card key={l.id}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <Link
              href={`/target-clients/${l.id}`}
              className="tap-expand text-sm font-semibold text-accent hover:underline"
            >
              {l.companyName}
            </Link>
            <span dir="ltr" className="text-sm text-foreground-muted">
              {l.number ? `+${l.number}` : l.contactPhones.join(" — ")}
            </span>
          </div>
          <WhatsappMessageForm
            targetClientId={l.id}
            message={l.whatsappMessage}
            number={l.number}
            sentAt={l.whatsappSentAt && dateFmt.format(l.whatsappSentAt)}
            sentBy={sentBy.get(l.id)}
          />
        </Card>
      ))}

      <Pagination page={page} totalPages={totalPages} makeHref={(p) => makeHref(tab, p)} />
    </div>
  );
}
