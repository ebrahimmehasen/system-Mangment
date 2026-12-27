import { Prisma } from "@prisma/client";
import { sum } from "@/lib/money";

type Amounts = { amountOriginal: Prisma.Decimal; amountEgp: Prisma.Decimal };

const PREFIX = "payment_reversal:";

/**
 * Links a reversal's transaction to the payment it corrects.
 * shortcut: kept in Transaction.category (unused by income), move to a real
 * column when the next migration is made.
 */
export const reversalCategory = (paymentId: string) => `${PREFIX}${paymentId}`;

/**
 * How much to take out of a payment. `previous` are its earlier reversals
 * (negative amounts). Without `requested`, everything that is left.
 */
export function computeReversal(
  payment: Amounts & { exchangeRateToEgp: Prisma.Decimal },
  previous: Amounts[],
  requested?: Prisma.Decimal,
): Amounts | { error: string } {
  const left = payment.amountOriginal.plus(sum(previous.map((r) => r.amountOriginal)));
  const leftEgp = payment.amountEgp.plus(sum(previous.map((r) => r.amountEgp)));
  const amountOriginal = requested ?? left;

  if (left.lte(0)) return { error: "الدفعة دي اتلغت أو اترجعت بالكامل قبل كده." };
  if (amountOriginal.greaterThan(left)) {
    return { error: `المبلغ أكبر من المتبقي في الدفعة (${left.toFixed(2)}).` };
  }
  // Taking the whole rest uses the exact EGP left, so rounding never leaves piasters.
  const amountEgp = amountOriginal.equals(left)
    ? leftEgp
    : Prisma.Decimal.min(
        amountOriginal.mul(payment.exchangeRateToEgp).toDecimalPlaces(2),
        leftEgp,
      );
  return { amountOriginal, amountEgp };
}

/** Already reversed original amount (positive) per payment id. */
export async function getReversedAmounts(
  db: Prisma.TransactionClient,
  paymentIds: string[],
): Promise<Map<string, Prisma.Decimal>> {
  const rows = await db.transaction.groupBy({
    by: ["category"],
    where: { category: { in: paymentIds.map(reversalCategory) } },
    _sum: { amountOriginal: true },
  });
  return new Map(
    rows.map((r) => [
      r.category!.slice(PREFIX.length),
      new Prisma.Decimal(r._sum.amountOriginal ?? 0).neg(),
    ]),
  );
}
