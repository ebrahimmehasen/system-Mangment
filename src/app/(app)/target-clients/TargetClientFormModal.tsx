"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { TextField, TextAreaField, SelectField } from "@/components/ui/Field";
import { BRANCHES_LABELS, COMPANY_SIZE_LEVELS } from "@/lib/services/target-clients";
import type { TargetClientActionState } from "@/server/target-client-actions";

export interface TargetClientDefaults {
  companyName?: string;
  phones?: string;
  facebook?: string;
  instagram?: string;
  whatsapp?: string;
  website?: string | null;
  sizeLevel?: number | null;
  employeeCount?: number | null;
  companySize?: string | null;
  industry?: string | null;
  area?: string | null;
  branches?: string | null;
  script?: string | null;
  notes?: string | null;
}

export function TargetClientFormModal({
  mode,
  action,
  targetClient,
  triggerLabel,
  triggerVariant = "primary",
}: {
  mode: "create" | "edit";
  action: (
    prev: TargetClientActionState,
    formData: FormData,
  ) => Promise<TargetClientActionState>;
  targetClient?: TargetClientDefaults;
  triggerLabel: string;
  triggerVariant?: "primary" | "secondary";
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<
    TargetClientActionState,
    FormData
  >(action, {});

  const v = (k: keyof TargetClientDefaults) =>
    (state.values?.[k] as string | undefined) ??
    (targetClient?.[k] != null ? String(targetClient[k]) : "") ??
    "";

  const fe = state.fieldErrors ?? {};

  return (
    <>
      <Button variant={triggerVariant} onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={mode === "create" ? "عميل مستهدف جديد" : "تعديل العميل المستهدف"}
        className="max-w-2xl"
      >
        <form
          key={state.fieldErrors ? JSON.stringify(state.values) : "form"}
          action={formAction}
          className="flex flex-col gap-4"
        >
          <TextField
            id="companyName"
            name="companyName"
            label="اسم الشركة *"
            defaultValue={v("companyName")}
            error={fe.companyName}
            required
          />

          <TextAreaField
            id="phones"
            name="phones"
            label="أرقام التواصل (رقم في كل سطر أو مفصولة بفاصلة)"
            dir="ltr"
            defaultValue={v("phones")}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <TextField
              id="facebook"
              name="facebook"
              label="فيسبوك"
              dir="ltr"
              defaultValue={v("facebook")}
            />
            <TextField
              id="instagram"
              name="instagram"
              label="إنستجرام"
              dir="ltr"
              defaultValue={v("instagram")}
            />
            <TextField
              id="whatsapp"
              name="whatsapp"
              label="واتساب"
              dir="ltr"
              defaultValue={v("whatsapp")}
            />
          </div>

          <TextField
            id="website"
            name="website"
            label="الموقع الإلكتروني"
            dir="ltr"
            defaultValue={v("website")}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              id="sizeLevel"
              name="sizeLevel"
              label="حجم الشركة"
              defaultValue={v("sizeLevel")}
              error={fe.sizeLevel}
            >
              <option value="">— غير محدد —</option>
              {Object.entries(COMPANY_SIZE_LEVELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </SelectField>
            <TextField
              id="employeeCount"
              name="employeeCount"
              type="number"
              min={1}
              label="عدد الموظفين (لو معروف، وهو اللي بيحدد الحجم)"
              defaultValue={v("employeeCount")}
              error={fe.employeeCount}
            />
            <TextField
              id="industry"
              name="industry"
              label="المجال"
              defaultValue={v("industry")}
            />
            <TextField id="area" name="area" label="المنطقة" defaultValue={v("area")} />
            <SelectField
              id="branches"
              name="branches"
              label="الفروع"
              defaultValue={v("branches")}
              error={fe.branches}
            >
              <option value="">— غير محدد —</option>
              {Object.entries(BRANCHES_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </SelectField>
            <TextField
              id="companySize"
              name="companySize"
              label="عرفنا الحجم منين"
              defaultValue={v("companySize")}
            />
          </div>

          <TextAreaField
            id="script"
            name="script"
            label="نقاط التعامل مع العميل"
            defaultValue={v("script")}
          />
          <TextAreaField
            id="notes"
            name="notes"
            label="ملاحظات"
            defaultValue={v("notes")}
          />

          {state.error && (
            <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
              {state.error}
            </p>
          )}

          <div className="mt-2 flex justify-start gap-2">
            <Button type="submit" disabled={pending}>
              {pending ? "جارٍ الحفظ…" : "حفظ"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              إلغاء
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
