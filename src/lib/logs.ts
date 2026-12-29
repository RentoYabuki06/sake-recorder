import { CATEGORIES, categoryLabel, type Category } from "./categories";
import type { DrinkLog } from "./types";

export const SORTS = [
  { id: "newest", label: "新しい順" },
  { id: "rating", label: "評価が高い順" },
  { id: "category", label: "お酒の種類順" },
  { id: "name", label: "名前順" },
] as const;
export type Sort = (typeof SORTS)[number]["id"];

const order = new Map(CATEGORIES.map((c, i) => [c.id, i]));

const newestFirst = (a: DrinkLog, b: DrinkLog) =>
  b.drank_on.localeCompare(a.drank_on) || b.created_at.localeCompare(a.created_at);

const comparers: Record<Sort, (a: DrinkLog, b: DrinkLog) => number> = {
  newest: newestFirst,
  rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || newestFirst(a, b),
  category: (a, b) => order.get(a.category)! - order.get(b.category)! || newestFirst(a, b),
  name: (a, b) => a.name.localeCompare(b.name, "ja") || newestFirst(a, b),
};

export function sortLogs(logs: DrinkLog[], sort: Sort): DrinkLog[] {
  return [...logs].sort(comparers[sort]);
}

/** 全角/半角・大文字小文字・空白の違いを無視して比べるためのキー */
export function normalizeName(s: string): string {
  return s.normalize("NFKC").toLowerCase().replace(/[\s・･\-'’]/g, "");
}

export function filterLogs(logs: DrinkLog[], category: Category | "all", query: string): DrinkLog[] {
  const q = normalizeName(query);
  return logs.filter(
    (l) =>
      (category === "all" || l.category === category) &&
      (!q ||
        [l.name, l.producer, l.subtype, l.region, l.country, l.place_name, l.comment, categoryLabel(l.category)].some(
          (v) => v && normalizeName(v).includes(q),
        )),
  );
}

export function groupBy<K>(logs: DrinkLog[], key: (l: DrinkLog) => K): Map<K, DrinkLog[]> {
  const groups = new Map<K, DrinkLog[]>();
  for (const l of logs) {
    const k = key(l);
    const g = groups.get(k);
    if (g) g.push(l);
    else groups.set(k, [l]);
  }
  return groups;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** 端末のタイムゾーンでの YYYY-MM-DD */
export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 日曜始まりのカレンダー。月外のマスは null */
export function monthCells(year: number, month: number): (string | null)[] {
  const lead = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= days; d++) cells.push(`${year}-${pad(month + 1)}-${pad(d)}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function formatDate(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}

/** Geminiに渡す好みのまとめ。長くなりすぎないよう最大80件 */
export function describeTaste(logs: DrinkLog[]): string {
  return sortLogs(logs, "newest")
    .slice(0, 80)
    .map((l) =>
      [
        `★${l.rating ?? "未評価"}`,
        categoryLabel(l.category),
        l.name,
        l.subtype,
        l.region ?? l.country,
        l.comment && `感想: ${l.comment.replace(/\s+/g, " ").slice(0, 150)}`,
      ]
        .filter(Boolean)
        .join(" / "),
    )
    .join("\n");
}
