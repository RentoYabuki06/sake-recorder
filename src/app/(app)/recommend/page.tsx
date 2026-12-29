"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Janome } from "@/components/Janome";
import { categoryLabel } from "@/lib/categories";
import { createClient } from "@/lib/supabase/client";
import type { Recommendation } from "@/lib/types";

export default function RecommendPage() {
  const [list, setList] = useState<Recommendation[] | null>(null);
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    void createClient()
      .from("sake_recommendations")
      .select("id, summary, items, created_at")
      .order("created_at", { ascending: false })
      .limit(10)
      .then(({ data, error }) => {
        if (error) setError("おすすめを読み込めませんでした。画面を開き直してください。");
        else setList(data as Recommendation[]);
      });
  }, []);

  async function generate() {
    setGenerating(true);
    setError("");
    try {
      const res = await fetch("/api/recommend", { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setList((prev) => [body.recommendation, ...(prev ?? [])]);
    } catch (e) {
      setError((e instanceof Error && e.message) || "おすすめを作れませんでした。もう一度試してください。");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <>
      <h1 className="font-label text-2xl">次に飲むなら</h1>
      <p className="mt-2 text-sm text-muted">
        評価とコメントをもとに、毎週金曜の夕方に届きます。
        <Link href="/settings" className="underline">
          通知の設定
        </Link>
      </p>
      <button type="button" className="btn btn-main mt-4" onClick={generate} disabled={generating}>
        {generating ? (
          <>
            <Janome scanning className="mr-2 size-5" />
            選んでいます…
          </>
        ) : (
          "今すぐ選んでもらう"
        )}
      </button>
      {error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}

      {list?.length === 0 && !generating && (
        <p className="py-16 text-center text-muted">まだおすすめはありません。3件記録すると作れます。</p>
      )}
      {list?.map((r) => (
        <section key={r.id} className="mt-10">
          <h2 className="text-sm text-muted">
            {new Date(r.created_at).toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" })}
          </h2>
          <p className="mt-1 mb-4 leading-relaxed">{r.summary}</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {r.items.map((item) => (
              <li key={item.name} className="grid content-start gap-1 rounded-xl border border-line bg-surface p-4">
                <p className="text-xs" style={{ color: `var(--c-${item.category})` }}>
                  {categoryLabel(item.category)}
                </p>
                <p className="font-label text-xl leading-snug">{item.name}</p>
                {item.producer && <p className="text-xs text-muted">{item.producer}</p>}
                <p className="mt-2 text-sm">{item.taste}</p>
                <p className="text-sm text-muted">{item.reason}</p>
                <a
                  className="mt-1 inline-flex min-h-11 items-center text-sm text-ai underline"
                  href={`https://www.google.com/search?q=${encodeURIComponent(`${item.name} ${item.producer ?? ""}`)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  このお酒を調べる
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!!list?.length && (
        <p className="mt-6 text-xs text-muted">AIが選んでいるため、情報が正しくないことがあります。買う前に確かめてください。</p>
      )}
    </>
  );
}
