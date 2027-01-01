"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BRANCHES_LABELS,
  COMPANY_SIZE_LEVELS,
  SIZE_SOURCE_LABELS,
  TARGET_CLIENT_STATUS_LABELS,
} from "@/lib/services/target-clients";

export function TargetClientsToolbar({ areas, industries }: { areas: string[]; industries: string[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      const next = new URLSearchParams(Array.from(params.entries()));
      if (q) next.set("q", q);
      else next.delete("q");
      next.delete("page");
      router.replace(`/target-clients?${next.toString()}`);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const same = (list: string[]): [string, string][] => list.map((x) => [x, x]);
  const filters: { key: string; all: string; options: [string, string][] }[] = [
    { key: "size", all: "كل الأحجام", options: Object.entries(COMPANY_SIZE_LEVELS) },
    { key: "source", all: "دقة الحجم", options: Object.entries(SIZE_SOURCE_LABELS) },
    { key: "area", all: "كل المناطق", options: same(areas) },
    { key: "industry", all: "كل المجالات", options: same(industries) },
    { key: "branches", all: "الفروع: الكل", options: Object.entries(BRANCHES_LABELS) },
    { key: "status", all: "كل الحالات", options: Object.entries(TARGET_CLIENT_STATUS_LABELS) },
  ];

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(Array.from(params.entries()));
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    router.replace(`/target-clients?${next.toString()}`);
  }

  const inputCls =
    "rounded-md border border-border bg-surface-2 px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted/60 focus:border-accent focus:outline-none";

  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
      <input
        className={`${inputCls} col-span-2 sm:w-64`}
        placeholder="بحث باسم الشركة أو الموقع…"
        aria-label="بحث"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {filters.map((f) => (
        <select
          key={f.key}
          className={`${inputCls} min-w-0`}
          aria-label={f.all}
          value={params.get(f.key) ?? ""}
          onChange={(e) => setFilter(f.key, e.target.value)}
        >
          <option value="">{f.all}</option>
          {f.options.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      ))}
      {filters.some((f) => params.get(f.key)) && (
        <button
          type="button"
          className="px-2 py-2 text-sm text-accent hover:underline"
          onClick={() => router.replace(q ? `/target-clients?q=${encodeURIComponent(q)}` : "/target-clients")}
        >
          امسح الفلاتر
        </button>
      )}
    </div>
  );
}
