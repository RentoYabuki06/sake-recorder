"use client";

import Link from "next/link";
import { useMemo } from "react";
import { CalendarView } from "@/components/CalendarView";
import { LogCard } from "@/components/LogCard";
import { useLogs, type View } from "@/components/LogsProvider";
import { MapView } from "@/components/MapView";
import { CATEGORIES, categoryLabel } from "@/lib/categories";
import { filterLogs, groupBy, SORTS, sortLogs, type Sort } from "@/lib/logs";
import type { DrinkLog } from "@/lib/types";

const VIEWS: { id: View; label: string }[] = [
  { id: "cards", label: "カード" },
  { id: "calendar", label: "カレンダー" },
  { id: "map", label: "マップ" },
];

function CardsView({ logs, sort }: { logs: DrinkLog[]; sort: Sort }) {
  const grid = (items: DrinkLog[]) => (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
      {items.map((l) => (
        <LogCard key={l.id} log={l} />
      ))}
    </div>
  );
  if (sort !== "category") return grid(logs);
  return [...groupBy(logs, (l) => l.category)].map(([category, items]) => (
    <section key={category} className="mb-8">
      <h2 className="mb-3 font-label text-lg" style={{ color: `var(--c-${category})` }}>
        {categoryLabel(category)} {items.length}
      </h2>
      {grid(items)}
    </section>
  ));
}

export default function HomePage() {
  const { logs, status, reload, filters, setFilters } = useLogs();
  const { view, category, sort, query } = filters;
  const shown = useMemo(
    () => sortLogs(filterLogs(logs, category, query), sort),
    [logs, category, query, sort],
  );
  const used = useMemo(() => new Set(logs.map((l) => l.category)), [logs]);

  if (status === "loading") return <p className="py-20 text-center text-muted">読み込んでいます…</p>;
  if (status === "error") {
    return (
      <div className="grid justify-items-center gap-4 py-20">
        <p>記録を読み込めませんでした。</p>
        <button type="button" className="btn" onClick={() => void reload()}>
          もう一度読み込む
        </button>
      </div>
    );
  }
  if (!logs.length) {
    return (
      <div className="grid justify-items-center gap-4 py-20 text-center">
        <p className="font-label text-2xl">最初の一杯を記録しましょう</p>
        <p className="text-sm text-muted">ラベルを撮ると、銘柄をAIが読み取ります。</p>
        <Link href="/new" className="btn btn-main px-6">
          お酒を記録する
        </Link>
      </div>
    );
  }

  return (
    <>
      <div role="group" aria-label="表示の切り替え" className="grid grid-cols-3 rounded-xl border border-line bg-surface p-1">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={view === v.id}
            onClick={() => setFilters({ view: v.id })}
            className={`min-h-11 rounded-lg text-sm ${view === v.id ? "bg-ai font-bold text-on-ai" : "text-muted"}`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="-mx-4 my-3 flex gap-2 overflow-x-auto px-4 py-1" role="group" aria-label="お酒の種類で絞り込む">
        {[{ id: "all" as const, label: "すべて" }, ...CATEGORIES.filter((c) => used.has(c.id))].map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={category === c.id}
            onClick={() => setFilters({ category: c.id })}
            className={`min-h-11 shrink-0 rounded-lg px-3 text-sm ${
              category === c.id ? "bg-ink text-porcelain" : "bg-surface text-ink"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="mb-5 flex gap-2">
        <input
          type="search"
          className="field min-w-0 flex-1"
          placeholder="銘柄、産地、コメントを検索"
          aria-label="検索"
          value={query}
          onChange={(e) => setFilters({ query: e.target.value })}
        />
        {view === "cards" && (
          <select
            className="field w-auto"
            aria-label="並び順"
            value={sort}
            onChange={(e) => setFilters({ sort: e.target.value as Sort })}
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {!shown.length ? (
        <p className="py-16 text-center text-muted">条件に合う記録がありません。</p>
      ) : view === "cards" ? (
        <CardsView logs={shown} sort={sort} />
      ) : view === "calendar" ? (
        <CalendarView logs={shown} />
      ) : (
        <MapView logs={shown} />
      )}
    </>
  );
}
