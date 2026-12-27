"use client";

import { useSyncExternalStore } from "react";

const APK_URL =
  "https://github.com/ebrahimmehasen/system-Mangment/releases/latest/download/404-legend.apk";

/** Android app download. Hidden inside the app itself and on iPhones, where it cannot be installed. */
export function AppDownloadLink() {
  const show = useSyncExternalStore(
    () => () => {},
    () => !/404LegendApp|iPhone|iPad/.test(navigator.userAgent),
    () => false,
  );
  if (!show) return null;

  return (
    <p className="no-print mt-8 text-center">
      <a href={APK_URL} className="rounded-md px-3 text-sm text-accent hover:underline">
        نزّل أبلكيشن الأندرويد
      </a>
    </p>
  );
}
