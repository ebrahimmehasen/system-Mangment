"use client";

import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { TextAreaField } from "@/components/ui/Field";
import { WHATSAPP_MESSAGE_MAX } from "@/lib/services/target-clients";
import { saveWhatsappMessageAction } from "@/server/target-client-actions";

/** Edit a lead's WhatsApp message, then open it in WhatsApp ready to send. */
export function WhatsappMessageForm({
  targetClientId,
  message,
  number,
  sentAt,
  sentBy,
}: {
  targetClientId: string;
  message: string | null;
  /** Digits for wa.me; null when the lead has no mobile number. */
  number: string | null;
  sentAt: string | null;
  sentBy?: string;
}) {
  const [text, setText] = useState(message ?? "");
  const [saved, setSaved] = useState(message ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(sent?: boolean) {
    setError(null);
    startTransition(async () => {
      const res = await saveWhatsappMessageAction(targetClientId, text, sent);
      if (res.error) setError(res.error);
      else setSaved(text);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <TextAreaField
        id={`wa-${targetClientId}`}
        aria-label="نص رسالة الواتساب"
        dir="auto"
        rows={16}
        maxLength={WHATSAPP_MESSAGE_MAX}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="flex flex-wrap items-center gap-2">
        {number && text.trim() && (
          <a
            href={`https://wa.me/${number}?text=${encodeURIComponent(text.trim())}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => save(true)}
            className="inline-flex items-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
          >
            {sentAt ? "افتح في واتساب تاني" : "إرسال على واتساب"}
          </a>
        )}
        <Button variant="secondary" onClick={() => save()} disabled={pending || text === saved}>
          {pending ? "جارٍ الحفظ…" : text === saved ? "محفوظة" : "حفظ التعديل"}
        </Button>
        {sentAt && (
          <>
            <Badge tone="success">
              اتفتحت للإرسال {sentAt}
              {sentBy && ` — ${sentBy}`}
            </Badge>
            <Button variant="ghost" onClick={() => save(false)} disabled={pending}>
              مابعتهاش
            </Button>
          </>
        )}
      </div>
      {!number && (
        <p className="text-xs text-warning">
          مفيش رقم موبايل في خانة &quot;واتساب&quot;. اتصل بالأرضي واسأل عن رقم واتساب، وضيفه من زرار تعديل.
        </p>
      )}
      {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
