import { describe, expect, it } from "vitest";
import { describeTaste, filterLogs, monthCells, normalizeName, sortLogs } from "./logs";
import type { DrinkLog } from "./types";

const log = (patch: Partial<DrinkLog>): DrinkLog => ({
  id: "1", user_id: "u", name: "獺祭", category: "sake", subtype: null, producer: null, region: null,
  country: null, vintage: null, abv: null, description: null, rating: null, comment: null,
  drank_on: "2026-12-01", place_name: null, place_lat: null, place_lng: null, origin_lat: null,
  origin_lng: null, photo_path: null, created_at: "2026-12-01T00:00:00Z", ...patch,
});

describe("sortLogs", () => {
  const a = log({ id: "a", category: "gin", rating: 3, drank_on: "2026-12-03" });
  const b = log({ id: "b", category: "sake", rating: null, drank_on: "2026-12-02" });
  const c = log({ id: "c", category: "sake", rating: 5, drank_on: "2026-11-01" });
  const ids = (sort: Parameters<typeof sortLogs>[1]) => sortLogs([c, b, a], sort).map((l) => l.id).join("");

  it("新しい順・評価順・種類順に並べる", () => {
    expect(ids("newest")).toBe("abc");
    expect(ids("rating")).toBe("cab"); // 未評価は最後
    expect(ids("category")).toBe("bca");
  });
});

describe("filterLogs", () => {
  const logs = [log({ id: "a", name: "ＳＵＮＴＯＲＹ 山崎", category: "whisky" }), log({ id: "b", comment: "刺身に合う" })];

  it("全角半角や大小文字が違っても見つかる", () => {
    expect(filterLogs(logs, "all", "suntory山崎").map((l) => l.id)).toEqual(["a"]);
  });
  it("種類とコメントで絞り込む", () => {
    expect(filterLogs(logs, "whisky", "刺身")).toEqual([]);
    expect(filterLogs(logs, "sake", "刺身").map((l) => l.id)).toEqual(["b"]);
  });
});

it("月の日数と曜日のずれが正しい", () => {
  const cells = monthCells(2028, 1); // うるう年の2月。1日は火曜
  expect(cells.indexOf("2028-02-01")).toBe(2);
  expect(cells.filter(Boolean)).toHaveLength(29);
  expect(cells.length % 7).toBe(0);
});

it("銘柄名の表記ゆれを吸収する", () => {
  expect(normalizeName("ジョニー・ウォーカー 12")).toBe(normalizeName("ジョニーウォーカー１２"));
});

it("好みのまとめに評価と感想を含める", () => {
  expect(describeTaste([log({ rating: 5, region: "山口県", comment: "華やか\n最高" })])).toBe(
    "★5 / 日本酒 / 獺祭 / 山口県 / 感想: 華やか 最高",
  );
});
