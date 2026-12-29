"use client";

import { useState } from "react";
import { CATEGORIES } from "@/lib/categories";
import type { Candidate, DrinkInput } from "@/lib/types";
import { PlacePicker } from "./PlacePicker";
import { StarInput } from "./Stars";

/** 銘柄が空のまま登録された記録の名前 */
const UNNAMED = "銘柄未入力";

const DETAILS = [
  ["subtype", "細かい種類", "純米吟醸、シャルドネ など"],
  ["producer", "造り手", "酒蔵、ワイナリー、蒸留所"],
  ["region", "産地", "山口県、ボルドー など"],
  ["country", "国", ""],
  ["vintage", "年・熟成年数", "2021、12年 など"],
] as const;

export function DrinkForm({
  initial,
  candidate,
  nameOptional,
  submitLabel,
  onSubmit,
}: {
  initial: DrinkInput;
  candidate?: Candidate;
  /** 写真があれば銘柄は後回しにできる */
  nameOptional?: boolean;
  submitLabel: string;
  onSubmit: (input: DrinkInput) => Promise<void>;
}) {
  const [input, setInput] = useState({ ...initial, name: initial.name === UNNAMED ? "" : initial.name });
  const [abv, setAbv] = useState(initial.abv?.toString() ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // 候補を選び直したら銘柄の情報だけ差し替え、書きかけの評価やコメントは残す
  const [applied, setApplied] = useState(candidate);
  if (candidate && candidate !== applied) {
    const { confidence: _, ...fields } = candidate;
    setApplied(candidate);
    setInput((prev) => ({ ...prev, ...fields }));
    setAbv(candidate.abv?.toString() ?? "");
  }

  const set = (patch: Partial<DrinkInput>) => setInput((prev) => ({ ...prev, ...patch }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const blankToNull = Object.fromEntries(
      Object.entries(input).map(([k, v]) => [k, typeof v === "string" ? v.trim() || null : v]),
    );
    try {
      await onSubmit({ ...(blankToNull as DrinkInput), name: input.name.trim() || UNNAMED, abv: abv === "" ? null : Number(abv) });
    } catch (err) {
      console.error(err);
      setError("保存できませんでした。通信状態を確認して、もう一度押してください。入力内容は残っています。");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-6">
      <label className="grid gap-1.5">
        <span className="text-sm text-muted">銘柄{nameOptional && "(あとからでも入れられます)"}</span>
        <input
          className="field font-label text-xl"
          value={input.name}
          onChange={(e) => set({ name: e.target.value })}
          maxLength={200}
          required={!nameOptional}
        />
      </label>

      <fieldset>
        <legend className="mb-1.5 text-sm text-muted">お酒の種類</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={input.category === c.id}
              onClick={() => set({ category: c.id })}
              style={{ "--cat": `var(--c-${c.id})` } as React.CSSProperties}
              className={`min-h-11 rounded-lg border px-3 text-sm ${
                input.category === c.id
                  ? "border-(--cat) bg-(--cat) text-surface"
                  : "border-line bg-surface text-ink"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <p className="text-sm text-muted">評価</p>
        <StarInput value={input.rating} onChange={(rating) => set({ rating })} />
      </div>

      <label className="grid gap-1.5">
        <span className="text-sm text-muted">コメント</span>
        <textarea
          className="field min-h-28"
          value={input.comment ?? ""}
          onChange={(e) => set({ comment: e.target.value })}
          maxLength={4000}
          placeholder="香り、味、合わせた料理、誰と飲んだか"
        />
      </label>

      <label className="grid gap-1.5">
        <span className="text-sm text-muted">飲んだ日</span>
        <input
          type="date"
          className="field"
          value={input.drank_on}
          onChange={(e) => set({ drank_on: e.target.value })}
          required
        />
      </label>

      <div className="grid gap-2">
        <label className="grid gap-1.5">
          <span className="text-sm text-muted">飲んだ場所</span>
          <input
            className="field"
            value={input.place_name ?? ""}
            onChange={(e) => set({ place_name: e.target.value })}
            placeholder="お店の名前、自宅 など"
          />
        </label>
        <PlacePicker
          value={
            input.place_lat !== null && input.place_lng !== null
              ? { lat: input.place_lat, lng: input.place_lng }
              : null
          }
          onChange={(p) => set({ place_lat: p?.lat ?? null, place_lng: p?.lng ?? null })}
        />
      </div>

      <details className="rounded-lg border border-line bg-surface px-4">
        <summary className="py-3 text-sm">お酒の詳しい情報</summary>
        <div className="grid gap-4 pb-4 sm:grid-cols-2">
          {DETAILS.map(([key, label, placeholder]) => (
            <label key={key} className="grid gap-1.5">
              <span className="text-sm text-muted">{label}</span>
              <input
                className="field"
                value={input[key] ?? ""}
                onChange={(e) => set({ [key]: e.target.value })}
                placeholder={placeholder}
              />
            </label>
          ))}
          <label className="grid gap-1.5">
            <span className="text-sm text-muted">アルコール度数(%)</span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step={0.1}
              className="field"
              value={abv}
              onChange={(e) => setAbv(e.target.value)}
            />
          </label>
          <label className="grid gap-1.5 sm:col-span-2">
            <span className="text-sm text-muted">味わいの特徴</span>
            <textarea
              className="field"
              value={input.description ?? ""}
              onChange={(e) => set({ description: e.target.value })}
            />
          </label>
        </div>
      </details>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-main min-h-13 text-base" disabled={saving}>
        {saving ? "保存しています…" : submitLabel}
      </button>
    </form>
  );
}
