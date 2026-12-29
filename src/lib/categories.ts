export const CATEGORIES = [
  { id: "sake", label: "日本酒" },
  { id: "wine", label: "ワイン" },
  { id: "whisky", label: "ウイスキー" },
  { id: "gin", label: "ジン" },
  { id: "shochu", label: "焼酎・泡盛" },
  { id: "beer", label: "ビール" },
  { id: "liqueur", label: "リキュール" },
  { id: "other", label: "その他" },
] as const;

export type Category = (typeof CATEGORIES)[number]["id"];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [Category, ...Category[]];

export function categoryLabel(id: Category): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? "その他";
}
