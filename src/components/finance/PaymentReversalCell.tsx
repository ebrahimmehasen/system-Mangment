import type { Payment, Prisma } from "@prisma/client";
import { Badge } from "@/components/ui/Badge";
import { ReversePaymentModal } from "./ReversePaymentModal";

/** The actions cell of a client payment row: reverse it, or show that it was. */
export function PaymentReversalCell({
  payment,
  reversed,
}: {
  payment: Payment;
  reversed?: Prisma.Decimal;
}) {
  if (payment.amountOriginal.isNegative()) return <Badge tone="warning">حركة عكسية</Badge>;

  const left = payment.amountOriginal.minus(reversed ?? 0);
  if (left.lte(0)) return <Badge tone="danger">ملغية / مسترجعة</Badge>;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ReversePaymentModal
        paymentId={payment.id}
        left={left.toFixed(2)}
        currency={payment.currency}
      />
      {reversed && <Badge tone="warning">مسترجع جزئيًا</Badge>}
    </div>
  );
}
