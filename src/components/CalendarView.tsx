"use client";

import { useMemo, useState } from "react";
import { formatDate, groupBy, monthCells, toDateKey } from "@/lib/logs";
import type { DrinkLog } from "@/lib/types";
import { LogCard } from "./LogCard";
import { useLogs } from "./LogsProvider";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

export function CalendarView({ logs }: { logs: DrinkLog[] }) {
  const { photoUrl } = useLogs();
  const today = toDateKey(new Date());
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selected, setSelected] = useState<string | null>(null);
  const byDate = useMemo(() => groupBy(logs, (l) => l.drank_on), [logs]);

  const cells = monthCells(month.getFullYear(), month.getMonth());
  const inMonth = logs.filter((l) => cells.includes(l.drank_on));
  const shown = selected ? (byDate.get(selected) ?? []) : inMonth;

  function move(diff: number) {
    setMonth(new Date(month.getFullYear(), month.getMonth() + diff, 1));
    setSelected(null);
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" className="btn" onClick={() => move(-1)} aria-label="前の月">
          ‹
        </button>
        <h2 className="font-label text-xl">
          {month.getFullYear()}年{month.getMonth() + 1}月
        </h2>
        <button type="button" className="btn" onClick={() => move(1)} aria-label="次の月">
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-1 text-center text-xs text-muted">
            {d}
          </div>
        ))}
        {cells.map((key, i) => {
          if (!key) return <div key={`blank-${i}`} />;
          const items = byDate.get(key) ?? [];
          const url = items.map((l) => photoUrl(l.photo_path)).find(Boolean);
          const day = Number(key.slice(8));
          return (
            <button
              key={key}
              type="button"
              disabled={!items.length}
              aria-pressed={selected === key}
              aria-label={`${formatDate(key)} ${items.length}件`}
              onClick={() => setSelected(selected === key ? null : key)}
              style={items.length ? { backgroundColor: `var(--c-${items[0].category})` } : undefined}
              className={`relative aspect-square overflow-hidden rounded-lg text-left disabled:cursor-default ${
                items.length ? "" : "bg-surface"
              } ${selected === key ? "ring-3 ring-ai ring-offset-2 ring-offset-porcelain" : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- 期限つき署名URLなので最適化しない */}
              {url && <img src={url} alt="" className="absolute inset-0 size-full object-cover" />}
              <span
                className={`absolute top-1 left-1 rounded px-1 text-xs tabular-nums ${
                  items.length ? "bg-surface text-ink" : "text-muted"
                } ${key === today ? "font-bold underline underline-offset-2" : ""}`}
              >
                {day}
              </span>
              {items.length > 1 && (
                <span className="absolute right-1 bottom-1 rounded bg-surface px-1 text-xs font-bold text-ink">
                  {items.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <h3 className="mt-6 mb-3 text-sm text-muted">
        {selected ? formatDate(selected) : `${month.getMonth() + 1}月の記録`} {shown.length}件
      </h3>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {shown.map((l) => (
          <LogCard key={l.id} log={l} />
        ))}
      </div>
    </div>
  );
}
