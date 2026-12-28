import "server-only";

import { prisma } from "@/lib/db/prisma";

/** Who did what on these leads, read from the audit log (activities only store employees, not admins). */
export async function getLeadActors(leadIds: string[]) {
  const logs = await prisma.auditLog.findMany({
    where: {
      entity: { in: ["target_client", "target_client_activity"] },
      entityId: { in: leadIds },
    },
    orderBy: { createdAt: "asc" },
    select: { entityId: true, newValue: true, user: { select: { name: true, email: true } } },
  });

  const activityBy = new Map<string, string>();
  const sentBy = new Map<string, string>();
  for (const { entityId, newValue, user } of logs) {
    const v = newValue as { activityId?: string; whatsappSent?: boolean } | null;
    const name = user && (user.name || user.email);
    if (!v || !entityId) continue;
    if (v.activityId && name) activityBy.set(v.activityId, name);
    // The latest press wins, like whatsappSentAt itself.
    if (v.whatsappSent !== undefined) sentBy.delete(entityId);
    if (v.whatsappSent && name) sentBy.set(entityId, name);
  }
  return { activityBy, sentBy };
}
