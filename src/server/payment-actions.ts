"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { sum } from "@/lib/money";
import { parseAmount, parsePaymentForm } from "@/lib/services/transactions";
import { computeReversal, reversalCategory } from "@/lib/services/payment-reversals";

export interface PaymentActionState {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  /** amount exceeds the project's remaining balance — needs an explicit confirm */
  needsConfirm?: string;
}

export async function createPaymentAction(
  _prev: PaymentActionState,
  formData: FormData,
): Promise<PaymentActionState> {
  const user = await requireAdmin();
  const { values, errors, parsed, confirmed } = parsePaymentForm(formData);

  const back = () => ({
    fieldErrors: errors,
    values: values as unknown as Record<string, string>,
  });

  if (Object.keys(errors).length > 0) return back();

  const project = await prisma.project.findUnique({
    where: { id: values.projectId },
    select: {
      id: true,
      clientId: true,
      contractValue: true,
      discount: true,
      payments: { select: { amountEgp: true } },
    },
  });
  if (!project) {
    errors.projectId = "المشروع غير موجود.";
    return back();
  }
  if (project.clientId !== values.clientId) {
    errors.projectId = "المشروع لا يخص هذا العميل.";
    return back();
  }

  const remaining = new Prisma.Decimal(project.contractValue)
    .minus(project.discount)
    .minus(sum(project.payments.map((p) => p.amountEgp)));

  if (!confirmed && parsed.amountEgp.greaterThan(remaining)) {
    return {
      needsConfirm: `المبلغ (${parsed.amountEgp.toFixed(2)} ج.م) أكبر من المتبقي على المشروع (${remaining.toFixed(2)} ج.م). هل تريد المتابعة؟`,
      values: values as unknown as Record<string, string>,
    };
  }

  await prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.create({
      data: {
        type: "income",
        amountOriginal: parsed.amountOriginal,
        currency: parsed.currency,
        exchangeRateToEgp: parsed.rate,
        amountEgp: parsed.amountEgp,
        date: parsed.date!,
        description: values.notes || null,
        clientId: values.clientId,
        projectId: values.projectId,
        paymentMethod: values.method || null,
        createdBy: user.id,
      },
    });
    const payment = await tx.payment.create({
      data: {
        projectId: values.projectId,
        clientId: values.clientId,
        transactionId: transaction.id,
        amountOriginal: parsed.amountOriginal,
        currency: parsed.currency,
        exchangeRateToEgp: parsed.rate,
        amountEgp: parsed.amountEgp,
        method: values.method || null,
        date: parsed.date!,
        referenceNumber: values.referenceNumber || null,
        notes: values.notes || null,
        createdBy: user.id,
      },
    });
    await writeAuditLog(
      {
        userId: user.id,
        action: "payment_created",
        entity: "payment",
        entityId: payment.id,
        newValue: {
          projectId: values.projectId,
          clientId: values.clientId,
          amountOriginal: parsed.amountOriginal.toString(),
          currency: parsed.currency,
          exchangeRateToEgp: parsed.rate.toString(),
          amountEgp: parsed.amountEgp.toString(),
        },
      },
      tx,
    );
  });

  revalidatePath(`/projects/${values.projectId}`);
  revalidatePath(`/clients/${values.clientId}`);
  revalidatePath("/projects");
  revalidatePath("/payments");
  return { ok: true };
}

/**
 * Corrects a client payment without erasing it: adds a negative payment and a
 * negative income transaction, so every total follows on its own.
 *  - void:   entered by mistake, takes out all that is left, on the original date
 *  - refund: money really went back to the client, any amount, on its own date
 */
export async function reversePaymentAction(
  paymentId: string,
  _prev: PaymentActionState,
  formData: FormData,
): Promise<PaymentActionState> {
  const user = await requireAdmin();
  const values = {
    kind: formData.get("kind") === "refund" ? "refund" : "void",
    amountOriginal: String(formData.get("amountOriginal") ?? "").trim(),
    date: String(formData.get("date") ?? "").trim(),
    notes: String(formData.get("notes") ?? "").trim(),
  };
  const isRefund = values.kind === "refund";
  const errors: Record<string, string> = {};

  if (!values.notes) errors.notes = "اكتب السبب.";
  const amount = isRefund ? parseAmount(values.amountOriginal) : null;
  if (amount?.error) errors.amountOriginal = amount.error;
  const refundDate = isRefund ? new Date(values.date) : null;
  if (refundDate && Number.isNaN(refundDate.getTime())) errors.date = "أدخل تاريخًا صحيحًا.";
  if (Object.keys(errors).length > 0) return { fieldErrors: errors, values };

  const result = await prisma.$transaction(async (tx) => {
    // Lock the payment so two admins cannot reverse the same money twice.
    await tx.$queryRaw`SELECT id FROM payments WHERE id = ${paymentId}::uuid FOR UPDATE`;
    const payment = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!payment || payment.amountOriginal.isNegative()) return { error: "الدفعة غير موجودة." };
    if (refundDate && refundDate < payment.date) {
      return { error: "تاريخ الاسترجاع قبل تاريخ الدفعة.", values };
    }

    const previous = await tx.transaction.findMany({
      where: { category: reversalCategory(paymentId) },
      select: { amountOriginal: true, amountEgp: true },
    });
    const reversal = computeReversal(payment, previous, amount?.value);
    if ("error" in reversal) return { error: reversal.error, values };

    const shared = {
      amountOriginal: reversal.amountOriginal.neg(),
      currency: payment.currency,
      exchangeRateToEgp: payment.exchangeRateToEgp,
      amountEgp: reversal.amountEgp.neg(),
      date: refundDate ?? payment.date,
      clientId: payment.clientId,
      projectId: payment.projectId,
      createdBy: user.id,
    };
    const notes = `${isRefund ? "استرجاع للعميل" : "إلغاء دفعة مسجلة بالخطأ"}: ${values.notes}`;
    const transaction = await tx.transaction.create({
      data: {
        ...shared,
        type: "income",
        category: reversalCategory(paymentId),
        description: notes,
        paymentMethod: payment.method,
      },
    });
    await tx.payment.create({
      data: {
        ...shared,
        transactionId: transaction.id,
        method: payment.method,
        referenceNumber: payment.referenceNumber,
        notes,
      },
    });
    await writeAuditLog(
      {
        userId: user.id,
        action: "payment_reversed",
        entity: "payment",
        entityId: paymentId,
        newValue: {
          kind: values.kind,
          reason: values.notes,
          amountOriginal: reversal.amountOriginal.toString(),
          currency: payment.currency,
          amountEgp: reversal.amountEgp.toString(),
        },
      },
      tx,
    );
    return { projectId: payment.projectId, clientId: payment.clientId };
  });
  if ("error" in result) return result;

  revalidatePath(`/projects/${result.projectId}`);
  revalidatePath(`/clients/${result.clientId}`);
  revalidatePath("/projects");
  revalidatePath("/payments");
  return { ok: true };
}
