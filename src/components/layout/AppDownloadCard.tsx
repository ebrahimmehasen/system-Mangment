"use client";

import { useSyncExternalStore } from "react";
import { Card } from "@/components/ui/Card";

const APK_URL =
  "https://github.com/ebrahimmehasen/system-Mangment/releases/latest/download/404-legend.apk";

/** Android app download. Hidden inside the app itself and on iPhones, where it cannot be installed. */
export function AppDownloadCard() {
  const show = useSyncExternalStore(
    () => () => {},
    () => !/404LegendApp|iPhone|iPad/.test(navigator.userAgent),
    () => false,
  );
  if (!show) return null;

  return (
    <Card className="max-w-xl">
      <h2 className="text-base font-semibold">أبلكيشن الأندرويد</h2>
      <p className="mt-1 text-sm text-foreground-muted">السيستم كأبلكيشن على التليفون، بنفس حسابك.</p>
      <a
        href={APK_URL}
        className="mt-4 inline-flex items-center rounded-md border border-border bg-surface-2 px-4 py-2 text-sm font-medium hover:text-accent"
      >
        نزّل الأبلكيشن
      </a>
    </Card>
  );
}
