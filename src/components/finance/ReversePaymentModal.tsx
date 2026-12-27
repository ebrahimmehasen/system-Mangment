"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { SelectField, TextAreaField, TextField } from "@/components/ui/Field";
import { reversePaymentAction, type PaymentActionState } from "@/server/payment-actions";
import { ymdInTz } from "@/lib/datetime";

export function ReversePaymentModal({
  paymentId,
  left,
  currency,
}: {
  paymentId: string;
  left: string;
  currency: string;
}) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState("void");
  const [state, setState] = useState<PaymentActionState>({});
  const [pending, startTransition] = useTransition();
  const fe = state.fieldErrors ?? {};

  function close() {
    setOpen(false);
    setState({});
  }

  function runAction(formData: FormData) {
    startTransition(async () => {
      const result = await reversePaymentAction(paymentId, state, formData);
      if (result.ok) close();
      else setState(result);
    });
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-danger hover:underline">
        إلغاء / استرجاع
      </button>

      <Modal open={open} onClose={close} title="إلغاء أو استرجاع دفعة">
        <form
          key={state.values ? JSON.stringify(state) : "form"}
          action={runAction}
          className="flex flex-col gap-4"
        >
          <SelectField
            id={`rev-kind-${paymentId}`}
            name="kind"
            label="إيه اللي حصل؟"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="void">الدفعة اتسجلت غلط</option>
            <option value="refund">رجّعنا فلوس للعميل</option>
          </SelectField>

          {kind === "void" ? (
            <p className="text-sm text-foreground-muted">
              هيتلغي المبلغ كله ({left} {currency}) بتاريخ الدفعة نفسها. لو المبلغ كان غلط، سجّل دفعة
              جديدة بالرقم الصح بعد الإلغاء.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id={`rev-amount-${paymentId}`}
                name="amountOriginal"
                label={`المبلغ (${currency}) *`}
                inputMode="decimal"
                dir="ltr"
                defaultValue={state.values?.amountOriginal || left}
                error={fe.amountOriginal}
                required
              />
              <TextField
                id={`rev-date-${paymentId}`}
                name="date"
                type="date"
                label="تاريخ الاسترجاع *"
                dir="ltr"
                defaultValue={state.values?.date || ymdInTz(new Date())}
                error={fe.date}
                required
              />
            </div>
          )}

          <TextAreaField
            id={`rev-notes-${paymentId}`}
            name="notes"
            label="السبب *"
            defaultValue={state.values?.notes ?? ""}
            error={fe.notes}
            required
          />
          <p className="text-xs text-foreground-muted">
            الدفعة الأصلية هتفضل ظاهرة، وهتتضاف حركة بالسالب تعدّل الإجماليات.
          </p>

          {state.error && (
            <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{state.error}</p>
          )}

          <div className="flex gap-2">
            <Button type="submit" variant="danger" disabled={pending}>
              {pending ? "جارٍ الحفظ…" : "تأكيد"}
            </Button>
            <Button type="button" variant="ghost" onClick={close}>
              رجوع
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
