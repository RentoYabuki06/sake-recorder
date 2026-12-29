import { expect, it } from "vitest";
import { cleanCandidates, dropKnown } from "./gemini";
import type { DrinkLog } from "./types";

const candidate = {
  name: "獺祭", category: "sake" as const, subtype: null, producer: null, region: null, country: null,
  vintage: null, abv: 16, description: null, origin_lat: 34, origin_lng: 132, confidence: 0.5,
};

it("お酒でない写真は候補なしにする", () => {
  expect(cleanCandidates({ is_drink: false, candidates: [candidate] })).toEqual([]);
});

it("確信度順に並べ、ありえない値はDBに入る前に落とす", () => {
  const result = cleanCandidates({
    is_drink: true,
    candidates: [
      { ...candidate, name: " " },
      { ...candidate, abv: 750, origin_lat: 0, origin_lng: 0 },
      { ...candidate, name: "久保田", confidence: 0.9, origin_lat: 340 },
    ],
  });
  expect(result.map((c) => c.name)).toEqual(["久保田", "獺祭"]);
  expect(result[0]).toMatchObject({ origin_lat: null, origin_lng: null });
  expect(result[1]).toMatchObject({ abv: null, origin_lat: null });
});

it("すでに飲んだ銘柄はすすめない", () => {
  const item = { category: "whisky" as const, producer: null, taste: "", reason: "" };
  expect(
    dropKnown([{ ...item, name: "SUNTORY 山崎" }, { ...item, name: "白州" }], [{ name: "Suntory山崎" } as DrinkLog]).map(
      (i) => i.name,
    ),
  ).toEqual(["白州"]);
});
