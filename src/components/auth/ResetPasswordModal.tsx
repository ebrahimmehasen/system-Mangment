"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { issueTempPasswordAction, type TempPasswordState } from "@/server/auth-actions";

/** Admin gives someone else's account a generated password, shown once. */
export function ResetPasswordModal({
  userId,
  label,
}: {
  userId: string;
  /** Display name/email shown in the modal title, e.g. the employee's or admin's name. */
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<TempPasswordState>({});
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  function issue() {
    startTransition(async () => setState(await issueTempPasswordAction(userId)));
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(
        `اسم المستخدم: ${state.login}\nكلمة المرور: ${state.password}`,
      );
      setCopied(true);
    } catch {
      setState({ ...state, error: "النسخ مش متاح هنا. حدد كلمة المرور وانسخها بنفسك." });
    }
  }

  function close() {
    setOpen(false);
    setState({});
    setCopied(false);
  }

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        باسورد مؤقت
      </Button>

      <Modal open={open} onClose={close} title={`باسورد مؤقت لحساب ${label}`}>
        <div className="flex flex-col gap-4">
          {state.password ? (
            <>
              <dl className="flex flex-col gap-3 rounded-md border border-border bg-surface-2 p-3">
                <div>
                  <dt className="text-xs text-foreground-muted">اسم المستخدم</dt>
                  <dd dir="ltr" className="mt-0.5 select-all break-all text-right text-sm">
                    {state.login}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-foreground-muted">كلمة المرور</dt>
                  <dd dir="ltr" className="mt-0.5 select-all text-right font-mono text-lg">
                    {state.password}
                  </dd>
                </div>
              </dl>
              <p className="text-sm text-warning">
                انسخها دلوقتي، مش هتظهر تاني بعد ما تقفل. صاحب الحساب يقدر يغيّرها من الإعدادات.
              </p>
            </>
          ) : (
            <p className="text-sm text-foreground-muted">
              السيستم هيعمل كلمة مرور جديدة، والقديمة هتقف على طول.
            </p>
          )}

          {state.error && (
            <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{state.error}</p>
          )}

          <div className="flex justify-start gap-2">
            {state.password ? (
              <Button type="button" onClick={copy}>
                {copied ? "اتنسخت" : "نسخ"}
              </Button>
            ) : (
              <Button type="button" onClick={issue} disabled={pending}>
                {pending ? "جارٍ الإنشاء…" : "اعمل باسورد جديد"}
              </Button>
            )}
            <Button type="button" variant="ghost" onClick={close}>
              {state.password ? "تم" : "إلغاء"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
