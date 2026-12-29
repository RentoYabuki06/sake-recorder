"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DrinkForm } from "@/components/DrinkForm";
import { useLogs } from "@/components/LogsProvider";
import { PhotoButton } from "@/components/PhotoButton";
import { Stars } from "@/components/Stars";
import { categoryLabel } from "@/lib/categories";
import { formatDate } from "@/lib/logs";
import { preparePhoto, type PreparedPhoto } from "@/lib/photo";
import type { DrinkInput, DrinkLog } from "@/lib/types";

function editable(log: DrinkLog): DrinkInput {
  const { id: _id, user_id: _user, created_at: _created, ...input } = log;
  return input;
}

export default function LogPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { logs, status, photoUrl, update, remove } = useLogs();
  const [mode, setModeState] = useState<"view" | "edit" | "confirm-delete">("view");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const log = logs.find((l) => l.id === id);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function pickPhoto(file: File) {
    setError("");
    try {
      const prepared = await preparePhoto(file);
      setPhoto(prepared);
      setPreview(URL.createObjectURL(prepared.full));
    } catch {
      setError("この写真は開けませんでした。別の写真を選んでください。");
    }
  }

  function setMode(next: typeof mode) {
    setModeState(next);
    setPhoto(null);
    setPreview(null);
    setError("");
    if (next === "edit" || mode === "edit") window.scrollTo(0, 0);
  }

  if (status === "loading" || deleting) {
    return <p className="py-20 text-center text-muted">{deleting ? "削除しています…" : "読み込んでいます…"}</p>;
  }
  if (!log) {
    return (
      <div className="grid justify-items-center gap-4 py-20">
        <p>この記録は見つかりませんでした。</p>
        <Link href="/" className="btn">
          一覧へ戻る
        </Link>
      </div>
    );
  }

  const url = photoUrl(log.photo_path, "full");

  if (mode === "edit") {
    const shown = preview ?? url;
    return (
      <>
        <button type="button" className="btn mb-5" onClick={() => setMode("view")}>
          編集をやめる
        </button>
        <div className="mb-6 flex items-end gap-4">
          {shown && (
            // eslint-disable-next-line @next/next/no-img-element -- 端末内か期限つき署名URLの画像
            <img src={shown} alt="記録の写真" className="aspect-[4/5] w-28 rounded-xl object-cover" />
          )}
          <PhotoButton label={shown ? "写真を変える" : "写真を付ける"} onPick={pickPhoto} />
        </div>
        {error && (
          <p role="alert" className="mb-4 text-sm text-danger">
            {error}
          </p>
        )}
        <DrinkForm
          initial={editable(log)}
          nameOptional={!!shown}
          submitLabel="変更を保存"
          onSubmit={async (input) => {
            await update(log, input, photo);
            setMode("view");
          }}
        />
      </>
    );
  }

  const facts = [
    ["造り手", log.producer],
    ["産地", [log.region, log.country].filter(Boolean).join("、")],
    ["年・熟成年数", log.vintage],
    ["アルコール度数", log.abv !== null ? `${log.abv}%` : null],
    ["飲んだ日", formatDate(log.drank_on)],
    ["飲んだ場所", log.place_name],
  ].filter(([, v]) => v);

  return (
    <article className="grid gap-6 sm:grid-cols-2">
      {url && (
        // eslint-disable-next-line @next/next/no-img-element -- 期限つき署名URLなので最適化しない
        <img src={url} alt={`${log.name}の写真`} className="max-h-[70dvh] w-full rounded-xl object-contain" />
      )}
      <div className="grid content-start gap-5">
        <div>
          <p className="text-sm" style={{ color: `var(--c-${log.category})` }}>
            {[categoryLabel(log.category), log.subtype].filter(Boolean).join(" / ")}
          </p>
          <h1 className="mt-1 font-label text-3xl leading-snug">{log.name}</h1>
          <Stars value={log.rating} className="mt-2 block text-2xl" />
        </div>
        {log.comment && <p className="leading-relaxed whitespace-pre-wrap">{log.comment}</p>}
        {log.description && (
          <p className="text-sm leading-relaxed text-muted">味わいの特徴: {log.description}</p>
        )}
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-line pt-4 text-sm">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        {mode === "confirm-delete" ? (
          <div className="grid gap-3 rounded-lg border border-line bg-surface p-4">
            <p className="text-sm">この記録と写真を削除します。元には戻せません。</p>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn text-danger"
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await remove(log);
                    router.replace("/");
                  } catch (e) {
                    console.error(e);
                    setDeleting(false);
                    setMode("view");
                    setError("削除できませんでした。通信状態を確認して、もう一度試してください。");
                  }
                }}
              >
                削除する
              </button>
              <button type="button" className="btn" onClick={() => setMode("view")}>
                やめる
              </button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <button type="button" className="btn" onClick={() => setMode("edit")}>
              編集
            </button>
            <button type="button" className="btn" onClick={() => setMode("confirm-delete")}>
              削除
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
